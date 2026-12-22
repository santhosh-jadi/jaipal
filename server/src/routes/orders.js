import { Router } from 'express';
import { db, nowIso, logActivity } from '../db/index.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { asyncHandler, cleanString, makeOrderNumber, toNumber } from '../middleware/validate.js';
import { autoAssignDeliveryPartner, generateOtp } from '../services/delivery.js';
import { awardLoyaltyPoints, pointsToDiscount } from '../services/loyalty.js';
import { notifyUser } from '../services/notifications.js';
import { config } from '../config.js';

const router = Router();

export const ORDER_STATUSES = [
  'order_placed',
  'order_accepted',
  'preparing',
  'ready_for_pickup',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

async function calculateBill({ userId, items, couponCode, loyaltyPointsToRedeem, fulfillmentType }) {
  const products = await db.list('products');
  const pMap = Object.fromEntries(products.map((p) => [p.id, p]));
  const lineItems = [];
  let subtotal = 0;

  for (const reqItem of items || []) {
    const product = pMap[reqItem.product_id || reqItem.id];
    if (!product) continue;
    const qty = Math.max(1, Math.min(50, Math.floor(toNumber(reqItem.quantity, 1))));
    const unitPrice = product.discount_price && product.discount_price < product.price
      ? Number(product.discount_price)
      : Number(product.price);
    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;
    lineItems.push({ product, unitPrice, quantity: qty, lineTotal });
  }

  let discountAmount = 0;
  let appliedCoupon = null;
  if (couponCode) {
    const code = cleanString(couponCode, 30).toUpperCase();
    const coupon = await db.findOne('coupons', { code });
    if (coupon && coupon.is_active) {
      const notExpired = !coupon.valid_until || new Date(coupon.valid_until) >= new Date();
      const underLimit = !coupon.usage_limit || coupon.used_count < coupon.usage_limit;
      let firstOrderOk = true;
      if (coupon.first_order_only && userId) {
        const priorOrders = await db.count('orders', { user_id: userId });
        firstOrderOk = priorOrders === 0;
      }
      if (notExpired && underLimit && firstOrderOk && subtotal >= Number(coupon.min_order_amount || 0)) {
        if (coupon.discount_type === 'percent') {
          discountAmount = (subtotal * Number(coupon.discount_value)) / 100;
          if (coupon.max_discount) discountAmount = Math.min(discountAmount, Number(coupon.max_discount));
        } else {
          discountAmount = Number(coupon.discount_value);
        }
        discountAmount = Math.min(subtotal, Math.round(discountAmount));
        appliedCoupon = coupon;
      }
    }
  }

  let loyaltyPointsUsed = 0;
  let loyaltyDiscount = 0;
  if (loyaltyPointsToRedeem && userId) {
    const user = await db.findOne('users', { id: userId });
    const maxUsable = Math.min(Number(user?.loyalty_points || 0), Math.floor(toNumber(loyaltyPointsToRedeem, 0)));
    const rawDiscount = pointsToDiscount(maxUsable);
    loyaltyDiscount = Math.min(Math.max(0, subtotal - discountAmount), rawDiscount);
    loyaltyPointsUsed = loyaltyDiscount * 2;
  }

  const deliveryFee = fulfillmentType === 'takeaway' ? 0 : subtotal >= 399 || subtotal === 0 ? 0 : 35;
  const taxable = Math.max(0, subtotal - discountAmount - loyaltyDiscount);
  const taxAmount = Math.round(taxable * 0.05);
  const totalAmount = Math.max(0, taxable + deliveryFee + taxAmount);

  return {
    lineItems,
    subtotal,
    discountAmount,
    appliedCoupon,
    loyaltyPointsUsed,
    loyaltyDiscount,
    deliveryFee,
    taxAmount,
    totalAmount,
  };
}

// Quote / Preview bill
router.post('/quote', requireAuth, asyncHandler(async (req, res) => {
  const bill = await calculateBill({
    userId: req.user.id,
    items: req.body.items,
    couponCode: req.body.coupon_code,
    loyaltyPointsToRedeem: req.body.loyalty_points_to_redeem,
    fulfillmentType: req.body.fulfillment_type || 'delivery',
  });
  res.json({
    subtotal: bill.subtotal,
    discount_amount: bill.discountAmount,
    coupon_applied: bill.appliedCoupon ? { code: bill.appliedCoupon.code, title: bill.appliedCoupon.title } : null,
    loyalty_points_used: bill.loyaltyPointsUsed,
    loyalty_discount: bill.loyaltyDiscount,
    delivery_fee: bill.deliveryFee,
    tax_amount: bill.taxAmount,
    total_amount: bill.totalAmount,
  });
}));

// Helper to hydrate orders with items, payment, assignment, customer
async function hydrateOrders(orders) {
  if (!orders.length) return [];
  const [items, payments, assignments, riders, users] = await Promise.all([
    db.list('order_items'),
    db.list('payments'),
    db.list('delivery_assignments'),
    db.list('delivery_personnel'),
    db.list('users'),
  ]);
  const uMap = Object.fromEntries(users.map((u) => [u.id, { id: u.id, full_name: u.full_name, email: u.email, phone: u.phone }]));
  const rMap = Object.fromEntries(riders.map((r) => [r.id, { ...r, user: uMap[r.user_id] || null }]));

  return orders.map((o) => {
    const orderItems = items.filter((it) => it.order_id === o.id);
    const payment = payments.find((p) => p.order_id === o.id) || null;
    const assign = assignments.find((a) => a.order_id === o.id) || null;
    return {
      ...o,
      items: orderItems,
      payment,
      customer: uMap[o.user_id] || null,
      assignment: assign ? { ...assign, rider: rMap[assign.delivery_person_id] || null } : null,
      bakery: config.bakery,
    };
  });
}

// List orders (scoped by role)
router.get('/', requireAuth, asyncHandler(async (req, res) => {
  let orders;
  if (['owner', 'admin'].includes(req.user.role)) {
    orders = await db.list('orders', { order: { column: 'created_at', ascending: false } });
  } else {
    orders = await db.list('orders', { eq: { user_id: req.user.id }, order: { column: 'created_at', ascending: false } });
  }
  const hydrated = await hydrateOrders(orders);
  res.json({ orders: hydrated });
}));

// Single order detail + receipt
router.get('/:id', requireAuth, asyncHandler(async (req, res) => {
  const order = (await db.findOne('orders', { id: req.params.id })) || (await db.findOne('orders', { order_number: req.params.id }));
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (req.user.role === 'customer' && order.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You do not have permission to view this order.' });
  }
  const [hydrated] = await hydrateOrders([order]);
  res.json({ order: hydrated });
}));

// Place Order
router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const items = req.body.items || [];
  if (!Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }
  const fulfillmentType = req.body.fulfillment_type === 'takeaway' ? 'takeaway' : 'delivery';
  const paymentMethod = ['upi', 'qr', 'razorpay', 'cod'].includes(req.body.payment_method) ? req.body.payment_method : 'cod';

  let addressSnapshot = null;
  let addressId = null;
  if (fulfillmentType === 'delivery') {
    if (req.body.address_id) {
      const addr = await db.findOne('addresses', { id: req.body.address_id, user_id: req.user.id });
      if (addr) {
        addressId = addr.id;
        addressSnapshot = addr;
      }
    }
    if (!addressSnapshot && req.body.address_text) {
      addressSnapshot = {
        label: 'Custom',
        recipient_name: req.user.full_name,
        phone: req.body.phone || req.user.phone,
        line1: cleanString(req.body.address_text, 220),
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: cleanString(req.body.pincode || '500033', 10),
        lat: config.bakery.lat + (Math.random() - 0.5) * 0.025,
        lng: config.bakery.lng + (Math.random() - 0.5) * 0.025,
      };
    }
    if (!addressSnapshot) {
      return res.status(400).json({ error: 'Please select or enter a delivery address.' });
    }
  }

  const bill = await calculateBill({
    userId: req.user.id,
    items,
    couponCode: req.body.coupon_code,
    loyaltyPointsToRedeem: req.body.loyalty_points_to_redeem,
    fulfillmentType,
  });

  if (!bill.lineItems.length) {
    return res.status(400).json({ error: 'None of the selected products are valid.' });
  }

  // Validate stock
  for (const li of bill.lineItems) {
    if (!li.product.is_available || li.product.stock_qty < li.quantity) {
      return res.status(400).json({
        error: `"${li.product.name}" only has ${li.product.stock_qty} left in stock.`,
      });
    }
  }

  const now = nowIso();
  const orderNumber = makeOrderNumber('SB');
  const deliveryOtp = generateOtp();
  const estMins = fulfillmentType === 'takeaway' ? 20 : 32;

  const order = await db.insert('orders', {
    order_number: orderNumber,
    user_id: req.user.id,
    address_id: addressId,
    address_snapshot: addressSnapshot,
    fulfillment_type: fulfillmentType,
    scheduled_time: cleanString(req.body.scheduled_time || 'ASAP (30-40 mins)', 60),
    status: 'order_placed',
    subtotal: bill.subtotal,
    discount_amount: bill.discountAmount,
    loyalty_discount: bill.loyaltyDiscount,
    loyalty_points_used: bill.loyaltyPointsUsed,
    loyalty_points_earned: Math.floor(bill.totalAmount / 10),
    delivery_fee: bill.deliveryFee,
    tax_amount: bill.taxAmount,
    total_amount: bill.totalAmount,
    coupon_code: bill.appliedCoupon?.code || null,
    payment_method: paymentMethod,
    payment_status: 'pending',
    delivery_otp: deliveryOtp,
    special_instructions: cleanString(req.body.special_instructions || '', 300) || null,
    estimated_delivery_at: new Date(Date.now() + estMins * 60000).toISOString(),
    status_history: [{ status: 'order_placed', timestamp: now, note: 'Order placed successfully' }],
    created_at: now,
    updated_at: now,
  });

  // Insert order items & deduct stock + log inventory + low-stock alert
  const owners = await db.list('users', { eq: { role: 'owner' } });
  for (const li of bill.lineItems) {
    await db.insert('order_items', {
      order_id: order.id,
      product_id: li.product.id,
      product_name: li.product.name,
      product_image: li.product.image_url,
      unit_price: li.unitPrice,
      quantity: li.quantity,
      line_total: li.lineTotal,
    });
    const newStock = Math.max(0, Number(li.product.stock_qty) - li.quantity);
    await db.update('products', { id: li.product.id }, {
      stock_qty: newStock,
      is_available: newStock > 0,
      updated_at: now,
    });
    await db.insert('inventory', {
      product_id: li.product.id,
      change_qty: -li.quantity,
      stock_after: newStock,
      reason: `Order ${orderNumber}`,
      updated_by: req.user.id,
      created_at: now,
    });
    if (newStock <= li.product.low_stock_threshold) {
      for (const owner of owners) {
        await notifyUser({
          user: owner,
          title: `Low Stock Alert: ${li.product.name}`,
          message: `Only ${newStock} remaining after order ${orderNumber}. Please restock soon.`,
          type: 'inventory',
        });
      }
    }
  }

  // Coupon usage count
  if (bill.appliedCoupon) {
    await db.update('coupons', { id: bill.appliedCoupon.id }, { used_count: Number(bill.appliedCoupon.used_count || 0) + 1 });
  }

  // Redeem loyalty points
  if (bill.loyaltyPointsUsed > 0) {
    await awardLoyaltyPoints({
      userId: req.user.id,
      orderId: order.id,
      points: -bill.loyaltyPointsUsed,
      type: 'redeemed',
      description: `Redeemed on order ${orderNumber}`,
    });
  }

  // Payment record
  const payment = await db.insert('payments', {
    order_id: order.id,
    user_id: req.user.id,
    method: paymentMethod,
    amount: bill.totalAmount,
    currency: 'INR',
    status: 'pending',
    receipt_number: `RCPT-${orderNumber}`,
    meta: { fulfillmentType },
    created_at: now,
  });

  // Auto-assign nearest available delivery partner
  let assignmentInfo = null;
  if (fulfillmentType === 'delivery') {
    assignmentInfo = await autoAssignDeliveryPartner(order);
  }

  // Notifications (In-app + Email + WhatsApp)
  await notifyUser({
    user: req.user,
    title: `Order Confirmed: ${orderNumber}`,
    message: `Thank you for ordering from SHIVAM BAKERY! Total: ₹${bill.totalAmount}. ${
      fulfillmentType === 'delivery' ? `Your delivery OTP is ${deliveryOtp}.` : 'We will notify you when ready for pickup!'
    }`,
    type: 'order',
    email: true,
    whatsapp: true,
    meta: { orderId: order.id, orderNumber },
  });

  await logActivity({
    user: req.user,
    action: 'ORDER_PLACED',
    entityType: 'order',
    entityId: order.id,
    details: { orderNumber, totalAmount: bill.totalAmount, paymentMethod },
  });

  const [hydrated] = await hydrateOrders([order]);
  res.status(201).json({ order: hydrated, payment, assignedRider: assignmentInfo?.rider || null });
}));

// Update Order Status (Owner/Admin/Delivery)
router.patch('/:id/status', requireAuth, requireRoles('owner', 'admin', 'delivery'), asyncHandler(async (req, res) => {
  const status = cleanString(req.body.status, 30);
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }
  const order = await db.findOne('orders', { id: req.params.id });
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  const now = nowIso();
  const history = Array.isArray(order.status_history) ? [...order.status_history] : [];
  history.push({ status, timestamp: now, note: cleanString(req.body.note || `Status updated to ${status.replace(/_/g, ' ')}`, 140), by: req.user.role });

  const patch = {
    status,
    status_history: history,
    updated_at: now,
  };
  if (status === 'cancelled') {
    patch.cancellation_reason = cleanString(req.body.reason || 'Cancelled by bakery', 200);
  }
  if (status === 'delivered') {
    patch.delivered_at = now;
    if (order.payment_method === 'cod') patch.payment_status = 'paid';
  }

  const updated = await db.update('orders', { id: order.id }, patch);

  // If ready for pickup and delivery order has no assignment yet, auto-assign
  if (['order_accepted', 'ready_for_pickup'].includes(status) && order.fulfillment_type === 'delivery') {
    const existingAssign = await db.findOne('delivery_assignments', { order_id: order.id });
    if (!existingAssign) await autoAssignDeliveryPartner(updated);
  }

  // Award loyalty points once delivered
  if (status === 'delivered' && order.loyalty_points_earned > 0 && order.status !== 'delivered') {
    await awardLoyaltyPoints({
      userId: order.user_id,
      orderId: order.id,
      points: order.loyalty_points_earned,
      type: 'earned',
      description: `Points earned from order ${order.order_number}`,
    });
  }

  const customer = await db.findOne('users', { id: order.user_id });
  if (customer) {
    await notifyUser({
      user: customer,
      title: `Order ${order.order_number}: ${status.replace(/_/g, ' ').toUpperCase()}`,
      message: status === 'delivered'
        ? 'Enjoy your fresh SHIVAM BAKERY treats! Please leave us a quick rating.'
        : `Your order status is now "${status.replace(/_/g, ' ')}".`,
      type: status === 'out_for_delivery' || status === 'delivered' ? 'delivery' : 'order',
      whatsapp: ['order_accepted', 'out_for_delivery', 'delivered'].includes(status),
      meta: { orderId: order.id, orderNumber: order.order_number },
    });
  }

  await logActivity({ user: req.user, action: 'ORDER_STATUS_UPDATED', entityType: 'order', entityId: order.id, details: { status } });
  const [hydrated] = await hydrateOrders([updated]);
  res.json({ order: hydrated });
}));

// Customer Cancel (only while placed)
router.post('/:id/cancel', requireAuth, asyncHandler(async (req, res) => {
  const order = await db.findOne('orders', { id: req.params.id });
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (req.user.role === 'customer' && order.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Not authorized to cancel this order.' });
  }
  if (!['order_placed', 'order_accepted'].includes(order.status) && req.user.role === 'customer') {
    return res.status(400).json({ error: 'Orders already being prepared cannot be cancelled.' });
  }
  const now = nowIso();
  const history = Array.isArray(order.status_history) ? [...order.status_history] : [];
  history.push({ status: 'cancelled', timestamp: now, note: cleanString(req.body.reason || 'Cancelled by customer', 140) });
  const updated = await db.update('orders', { id: order.id }, {
    status: 'cancelled',
    cancellation_reason: cleanString(req.body.reason || 'Cancelled by customer', 200),
    payment_status: order.payment_status === 'paid' ? 'refunded' : order.payment_status,
    status_history: history,
    updated_at: now,
  });
  res.json({ order: updated, message: 'Order cancelled.' });
}));

// Reorder items from a previous order
router.post('/:id/reorder', requireAuth, asyncHandler(async (req, res) => {
  const order = await db.findOne('orders', { id: req.params.id, user_id: req.user.id });
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const items = await db.list('order_items', { eq: { order_id: order.id } });
  const products = await db.list('products');
  const pMap = Object.fromEntries(products.map((p) => [p.id, p]));
  const cartItems = items
    .map((it) => {
      const p = pMap[it.product_id];
      if (!p || !p.is_available) return null;
      return {
        id: p.id,
        name: p.name,
        image_url: p.image_url,
        price: p.discount_price ?? p.price,
        original_price: p.price,
        unit: p.unit,
        quantity: it.quantity,
      };
    })
    .filter(Boolean);
  res.json({ cartItems, message: `${cartItems.length} items ready to reorder!` });
}));

export default router;
