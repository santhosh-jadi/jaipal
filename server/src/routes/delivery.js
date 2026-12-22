import { Router } from 'express';
import { db, nowIso, logActivity } from '../db/index.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { asyncHandler, cleanString } from '../middleware/validate.js';
import { autoAssignDeliveryPartner } from '../services/delivery.js';
import { awardLoyaltyPoints } from '../services/loyalty.js';
import { notifyUser } from '../services/notifications.js';
import { config } from '../config.js';

const router = Router();

// List delivery personnel (Owner/Admin)
router.get('/personnel', requireAuth, requireRoles('owner', 'admin'), asyncHandler(async (_req, res) => {
  const [riders, users, assignments] = await Promise.all([
    db.list('delivery_personnel'),
    db.list('users'),
    db.list('delivery_assignments'),
  ]);
  const uMap = Object.fromEntries(users.map((u) => [u.id, { id: u.id, full_name: u.full_name, email: u.email, phone: u.phone, is_active: u.is_active }]));
  const enriched = riders.map((r) => ({
    ...r,
    user: uMap[r.user_id] || null,
    active_assignments: assignments.filter((a) => a.delivery_person_id === r.id && !['delivered', 'rejected'].includes(a.status)).length,
  }));
  res.json({ personnel: enriched });
}));

// Delivery rider's own dashboard & assignments
router.get('/my-assignments', requireAuth, requireRoles('delivery', 'admin', 'owner'), asyncHandler(async (req, res) => {
  const rider = await db.findOne('delivery_personnel', { user_id: req.user.id });
  const assignments = rider
    ? await db.list('delivery_assignments', { eq: { delivery_person_id: rider.id }, order: { column: 'assigned_at', ascending: false } })
    : await db.list('delivery_assignments', { order: { column: 'assigned_at', ascending: false } });

  const [orders, items, users] = await Promise.all([
    db.list('orders'),
    db.list('order_items'),
    db.list('users'),
  ]);
  const oMap = Object.fromEntries(orders.map((o) => [o.id, o]));
  const uMap = Object.fromEntries(users.map((u) => [u.id, { full_name: u.full_name, phone: u.phone }]));

  const list = assignments.map((a) => {
    const order = oMap[a.order_id];
    if (!order) return null;
    return {
      ...a,
      order: {
        ...order,
        // Never leak delivery OTP to rider before customer shares it!
        delivery_otp: undefined,
        items: items.filter((it) => it.order_id === order.id),
        customer: uMap[order.user_id] || null,
      },
      bakery: config.bakery,
    };
  }).filter(Boolean);

  res.json({ rider, assignments: list, bakery: config.bakery });
}));

// Toggle availability / online / live GPS coordinates
router.patch('/me/status', requireAuth, requireRoles('delivery'), asyncHandler(async (req, res) => {
  const rider = await db.findOne('delivery_personnel', { user_id: req.user.id });
  if (!rider) return res.status(404).json({ error: 'Delivery profile not found.' });
  const patch = {
    is_available: req.body.is_available !== undefined ? Boolean(req.body.is_available) : rider.is_available,
    is_online: req.body.is_online !== undefined ? Boolean(req.body.is_online) : rider.is_online,
    current_lat: req.body.lat !== undefined ? Number(req.body.lat) : rider.current_lat,
    current_lng: req.body.lng !== undefined ? Number(req.body.lng) : rider.current_lng,
    updated_at: nowIso(),
  };
  const updated = await db.update('delivery_personnel', { id: rider.id }, patch);
  res.json({ rider: updated });
}));

// Manual / Auto Assign Rider to Order (Owner/Admin)
router.post('/assign/:orderId', requireAuth, requireRoles('owner', 'admin'), asyncHandler(async (req, res) => {
  const order = await db.findOne('orders', { id: req.params.orderId });
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  if (req.body.delivery_person_id) {
    const rider = await db.findOne('delivery_personnel', { id: req.body.delivery_person_id });
    if (!rider) return res.status(404).json({ error: 'Rider not found.' });
    const existing = await db.findOne('delivery_assignments', { order_id: order.id });
    const payload = {
      order_id: order.id,
      delivery_person_id: rider.id,
      status: 'assigned',
      assigned_at: nowIso(),
    };
    const assignment = existing
      ? await db.update('delivery_assignments', { id: existing.id }, payload)
      : await db.insert('delivery_assignments', payload);
    return res.json({ assignment, rider });
  }

  const result = await autoAssignDeliveryPartner(order);
  if (!result) return res.status(400).json({ error: 'No available delivery personnel online right now.' });
  res.json(result);
}));

// Rider Accept Assignment
router.post('/assignments/:id/accept', requireAuth, requireRoles('delivery', 'admin'), asyncHandler(async (req, res) => {
  const assign = await db.findOne('delivery_assignments', { id: req.params.id });
  if (!assign) return res.status(404).json({ error: 'Assignment not found.' });
  const now = nowIso();
  const updated = await db.update('delivery_assignments', { id: assign.id }, { status: 'accepted', accepted_at: now });
  const order = await db.findOne('orders', { id: assign.order_id });
  if (order && ['order_placed', 'order_accepted', 'preparing', 'ready_for_pickup'].includes(order.status)) {
    const history = Array.isArray(order.status_history) ? [...order.status_history] : [];
    history.push({ status: 'order_accepted', timestamp: now, note: 'Delivery partner accepted assignment' });
    await db.update('orders', { id: order.id }, { status_history: history, updated_at: now });
  }
  res.json({ assignment: updated, message: 'Delivery assignment accepted!' });
}));

// Rider Reject Assignment -> Reassign to next closest available rider
router.post('/assignments/:id/reject', requireAuth, requireRoles('delivery', 'admin'), asyncHandler(async (req, res) => {
  const assign = await db.findOne('delivery_assignments', { id: req.params.id });
  if (!assign) return res.status(404).json({ error: 'Assignment not found.' });
  const reason = cleanString(req.body.reason || 'Unavailable', 200);
  await db.update('delivery_assignments', { id: assign.id }, { status: 'rejected', rejection_reason: reason });
  const order = await db.findOne('orders', { id: assign.order_id });
  const reassigned = order ? await autoAssignDeliveryPartner(order, { excludeIds: [assign.delivery_person_id] }) : null;
  res.json({
    reassigned: Boolean(reassigned),
    message: reassigned ? 'Reassigned to next nearest delivery partner.' : 'Assignment rejected. Pending manual reassignment.',
  });
}));

// Rider Update Delivery Status (picked_up / out_for_delivery)
router.patch('/assignments/:id/status', requireAuth, requireRoles('delivery', 'admin'), asyncHandler(async (req, res) => {
  const status = cleanString(req.body.status, 30);
  const assign = await db.findOne('delivery_assignments', { id: req.params.id });
  if (!assign) return res.status(404).json({ error: 'Assignment not found.' });
  const order = await db.findOne('orders', { id: assign.order_id });
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  const now = nowIso();
  const patch = { status };
  if (status === 'picked_up') patch.picked_up_at = now;
  const updated = await db.update('delivery_assignments', { id: assign.id }, patch);

  const mappedOrderStatus = status === 'picked_up' || status === 'out_for_delivery' ? 'out_for_delivery' : null;
  if (mappedOrderStatus) {
    const history = Array.isArray(order.status_history) ? [...order.status_history] : [];
    history.push({ status: mappedOrderStatus, timestamp: now, note: 'Picked up — rider is on the way!' });
    await db.update('orders', { id: order.id }, { status: mappedOrderStatus, status_history: history, updated_at: now });
    const customer = await db.findOne('users', { id: order.user_id });
    if (customer) {
      await notifyUser({
        user: customer,
        title: `Out for Delivery: ${order.order_number}`,
        message: `Your SHIVAM BAKERY order is on its way! Share OTP when your rider arrives.`,
        type: 'delivery',
        whatsapp: true,
        meta: { orderId: order.id },
      });
    }
  }
  res.json({ assignment: updated });
}));

// OTP-based Delivery Verification
router.post('/assignments/:id/verify-otp', requireAuth, requireRoles('delivery', 'admin'), asyncHandler(async (req, res) => {
  const otp = cleanString(req.body.otp, 10);
  const assign = await db.findOne('delivery_assignments', { id: req.params.id });
  if (!assign) return res.status(404).json({ error: 'Assignment not found.' });
  const order = await db.findOne('orders', { id: assign.order_id });
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  if (String(order.delivery_otp) !== otp) {
    return res.status(400).json({ error: 'Invalid delivery OTP. Please ask the customer for the 4-digit code.' });
  }

  const now = nowIso();
  const updatedAssign = await db.update('delivery_assignments', { id: assign.id }, {
    status: 'delivered',
    otp_verified: true,
    delivered_at: now,
  });

  const history = Array.isArray(order.status_history) ? [...order.status_history] : [];
  history.push({ status: 'delivered', timestamp: now, note: 'Delivered & verified with customer OTP' });
  await db.update('orders', { id: order.id }, {
    status: 'delivered',
    delivered_at: now,
    payment_status: order.payment_method === 'cod' ? 'paid' : order.payment_status,
    status_history: history,
    updated_at: now,
  });

  const rider = await db.findOne('delivery_personnel', { id: assign.delivery_person_id });
  if (rider) {
    await db.update('delivery_personnel', { id: rider.id }, { total_deliveries: Number(rider.total_deliveries || 0) + 1, updated_at: now });
  }

  if (order.loyalty_points_earned > 0) {
    await awardLoyaltyPoints({
      userId: order.user_id,
      orderId: order.id,
      points: order.loyalty_points_earned,
      type: 'earned',
      description: `Points earned from delivered order ${order.order_number}`,
    });
  }

  const customer = await db.findOne('users', { id: order.user_id });
  if (customer) {
    await notifyUser({
      user: customer,
      title: `Delivered: ${order.order_number}`,
      message: `Your SHIVAM BAKERY order was delivered and OTP verified. Enjoy every bite!`,
      type: 'delivery',
      email: true,
      whatsapp: true,
      meta: { orderId: order.id },
    });
  }

  await logActivity({ user: req.user, action: 'DELIVERY_OTP_VERIFIED', entityType: 'order', entityId: order.id });
  res.json({ assignment: updatedAssign, message: 'OTP verified! Order marked as Delivered.' });
}));

export default router;
