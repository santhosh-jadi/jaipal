import { Router } from 'express';
import { db, nowIso, logActivity } from '../db/index.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { asyncHandler, cleanString, makeOrderNumber, toNumber } from '../middleware/validate.js';
import { notifyUser } from '../services/notifications.js';

const router = Router();

const FLAVOUR_RATE = {
  'Belgian Chocolate Truffle': 950,
  'Red Velvet Cream Cheese': 1050,
  'Butterscotch Crunch': 800,
  'Black Forest Classic': 780,
  'Pineapple Fresh Cream': 720,
  'Blueberry Cheesecake': 1250,
  'Mango Delight': 850,
  'Rasmalai Royal Fusion': 1150,
};

const DESIGN_ADDON = {
  'Classic Cream & Sprinkles': 0,
  'Photo Print Edible Sheet': 250,
  'Golden Drip & Macarons': 350,
  'Fondant Theme Sculpture': 650,
  'Floral Buttercream Wreath': 300,
  'Multi-Tier Grand Celebration': 900,
};

export function estimateCakePrice({ flavour, weightKg, designStyle, isEggless, fulfillmentType }) {
  const perKg = FLAVOUR_RATE[flavour] || 850;
  const weight = Math.max(0.5, Number(weightKg || 1));
  const designAdd = DESIGN_ADDON[designStyle] || 0;
  const egglessAdd = isEggless ? 50 * weight : 0;
  const deliveryAdd = fulfillmentType === 'delivery' ? 60 : 0;
  return Math.round(perKg * weight + designAdd + egglessAdd + deliveryAdd);
}

router.get('/options', (_req, res) => {
  res.json({
    occasions: ['Birthday', 'Anniversary', 'Wedding', 'Baby Shower', 'Graduation', 'Festival / Corporate'],
    flavours: Object.entries(FLAVOUR_RATE).map(([name, ratePerKg]) => ({ name, ratePerKg })),
    weights: [0.5, 1, 1.5, 2, 3, 5],
    designs: Object.entries(DESIGN_ADDON).map(([name, addon]) => ({ name, addon })),
    timeSlots: [
      '10:00 AM – 12:00 PM',
      '12:00 PM – 2:00 PM',
      '3:00 PM – 5:00 PM',
      '5:00 PM – 7:00 PM',
      '7:00 PM – 9:00 PM',
    ],
  });
});

router.post('/estimate', (req, res) => {
  const price = estimateCakePrice({
    flavour: req.body.flavour,
    weightKg: req.body.weight_kg,
    designStyle: req.body.design_style,
    isEggless: req.body.is_eggless !== false,
    fulfillmentType: req.body.fulfillment_type || 'delivery',
  });
  res.json({ estimatedPrice: price });
});

router.get('/', requireAuth, asyncHandler(async (req, res) => {
  let bookings;
  if (['owner', 'admin'].includes(req.user.role)) {
    bookings = await db.list('cake_bookings', { order: { column: 'created_at', ascending: false } });
  } else {
    bookings = await db.list('cake_bookings', { eq: { user_id: req.user.id }, order: { column: 'created_at', ascending: false } });
  }
  const users = await db.list('users');
  const uMap = Object.fromEntries(users.map((u) => [u.id, { name: u.full_name, email: u.email, phone: u.phone }]));
  res.json({ bookings: bookings.map((b) => ({ ...b, customer: uMap[b.user_id] || null })) });
}));

router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const flavour = cleanString(req.body.flavour, 80);
  const weightKg = toNumber(req.body.weight_kg, 1);
  const designStyle = cleanString(req.body.design_style, 80);
  const deliveryDate = cleanString(req.body.delivery_date, 20);
  const deliveryTime = cleanString(req.body.delivery_time, 40);
  const fulfillmentType = req.body.fulfillment_type === 'takeaway' ? 'takeaway' : 'delivery';
  const isEggless = req.body.is_eggless !== false;

  if (!flavour || !designStyle || !deliveryDate || !deliveryTime) {
    return res.status(400).json({ error: 'Flavour, design, delivery date and time slot are required.' });
  }

  const estimatedPrice = estimateCakePrice({ flavour, weightKg, designStyle, isEggless, fulfillmentType });
  const now = nowIso();
  const booking = await db.insert('cake_bookings', {
    booking_number: makeOrderNumber('CK'),
    user_id: req.user.id,
    occasion: cleanString(req.body.occasion || 'Birthday', 60),
    flavour,
    weight_kg: weightKg,
    design_style: designStyle,
    is_eggless: isEggless,
    custom_message: cleanString(req.body.custom_message || '', 120),
    reference_image_url: cleanString(req.body.reference_image_url || '', 300) || null,
    delivery_date: deliveryDate,
    delivery_time: deliveryTime,
    fulfillment_type: fulfillmentType,
    address_text: cleanString(req.body.address_text || '', 300),
    contact_phone: cleanString(req.body.contact_phone || req.user.phone || '', 20),
    estimated_price: estimatedPrice,
    status: 'pending',
    notes: cleanString(req.body.notes || '', 300),
    created_at: now,
    updated_at: now,
  });

  await notifyUser({
    user: req.user,
    title: `Custom Cake Booking Received (${booking.booking_number})`,
    message: `Your ${weightKg}kg ${flavour} ${booking.occasion} cake (${isEggless ? 'Eggless' : 'Regular'}) is booked for ${deliveryDate}, ${deliveryTime}. Estimated ₹${estimatedPrice}.`,
    type: 'order',
    email: true,
    whatsapp: true,
    meta: { bookingId: booking.id, bookingNumber: booking.booking_number },
  });

  await logActivity({ user: req.user, action: 'CAKE_BOOKING_CREATED', entityType: 'cake_booking', entityId: booking.id });
  res.status(201).json({ booking });
}));

router.patch('/:id/status', requireAuth, requireRoles('owner', 'admin'), asyncHandler(async (req, res) => {
  const allowed = ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'];
  const status = cleanString(req.body.status, 30);
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid booking status.' });
  const booking = await db.findOne('cake_bookings', { id: req.params.id });
  if (!booking) return res.status(404).json({ error: 'Cake booking not found.' });
  const updated = await db.update('cake_bookings', { id: booking.id }, { status, updated_at: nowIso() });
  const customer = await db.findOne('users', { id: booking.user_id });
  if (customer) {
    await notifyUser({
      user: customer,
      title: `Cake Booking ${booking.booking_number}: ${status.toUpperCase()}`,
      message: `Your custom ${booking.flavour} cake status is now "${status}".`,
      type: 'order',
    });
  }
  res.json({ booking: updated });
}));

export default router;
