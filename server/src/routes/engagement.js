import { Router } from 'express';
import { db, nowIso, logActivity } from '../db/index.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { asyncHandler, cleanString, toNumber } from '../middleware/validate.js';
import { buildWhatsAppLink } from '../services/notifications.js';

const router = Router();

// ---------- REVIEWS ----------
router.get('/reviews', asyncHandler(async (req, res) => {
  const { productId, includeHidden } = req.query;
  let reviews = await db.list('reviews', {
    eq: productId ? { product_id: productId } : undefined,
    order: { column: 'created_at', ascending: false },
  });
  if (!includeHidden) reviews = reviews.filter((r) => !r.is_hidden);
  const [users, products] = await Promise.all([db.list('users'), db.list('products')]);
  const uMap = Object.fromEntries(users.map((u) => [u.id, u.full_name]));
  const pMap = Object.fromEntries(products.map((p) => [p.id, p.name]));
  res.json({
    reviews: reviews.map((r) => ({ ...r, user_name: uMap[r.user_id] || 'Customer', product_name: pMap[r.product_id] || 'Product' })),
  });
}));

router.post('/reviews', requireAuth, asyncHandler(async (req, res) => {
  const productId = cleanString(req.body.product_id, 80);
  const rating = Math.min(5, Math.max(1, Math.round(toNumber(req.body.rating, 5))));
  const comment = cleanString(req.body.comment || '', 600);
  if (!productId) return res.status(400).json({ error: 'Product ID is required.' });
  const product = await db.findOne('products', { id: productId });
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  const review = await db.insert('reviews', {
    product_id: productId,
    user_id: req.user.id,
    order_id: req.body.order_id || null,
    rating,
    comment,
    is_hidden: false,
    created_at: nowIso(),
  });

  // Recalculate product rating
  const allReviews = (await db.list('reviews', { eq: { product_id: productId } })).filter((r) => !r.is_hidden);
  const avg = allReviews.reduce((s, r) => s + Number(r.rating), 0) / Math.max(1, allReviews.length);
  await db.update('products', { id: productId }, { rating_avg: Number(avg.toFixed(1)), rating_count: allReviews.length });

  res.status(201).json({ review, message: 'Thank you for your review!' });
}));

router.patch('/reviews/:id/moderate', requireAuth, requireRoles('admin', 'owner'), asyncHandler(async (req, res) => {
  const updated = await db.update('reviews', { id: req.params.id }, { is_hidden: Boolean(req.body.is_hidden) });
  res.json({ review: updated });
}));

router.delete('/reviews/:id', requireAuth, requireRoles('admin'), asyncHandler(async (req, res) => {
  await db.remove('reviews', { id: req.params.id });
  res.json({ message: 'Review deleted.' });
}));

// ---------- DELIVERY / ORDER FEEDBACK ----------
router.get('/feedback', requireAuth, requireRoles('admin', 'owner'), asyncHandler(async (_req, res) => {
  const list = await db.list('feedback', { order: { column: 'created_at', ascending: false } });
  res.json({ feedback: list });
}));

router.post('/feedback', requireAuth, asyncHandler(async (req, res) => {
  const rating = Math.min(5, Math.max(1, Math.round(toNumber(req.body.rating, 5))));
  const fb = await db.insert('feedback', {
    order_id: req.body.order_id || null,
    user_id: req.user.id,
    delivery_person_id: req.body.delivery_person_id || null,
    rating,
    category: cleanString(req.body.category || 'delivery', 30),
    message: cleanString(req.body.message || '', 500),
    created_at: nowIso(),
  });
  res.status(201).json({ feedback: fb, message: 'Feedback submitted — thank you!' });
}));

// ---------- COMPLAINTS ----------
router.get('/complaints', requireAuth, asyncHandler(async (req, res) => {
  const list = ['admin', 'owner'].includes(req.user.role)
    ? await db.list('complaints', { order: { column: 'created_at', ascending: false } })
    : await db.list('complaints', { eq: { user_id: req.user.id }, order: { column: 'created_at', ascending: false } });
  const users = await db.list('users');
  const uMap = Object.fromEntries(users.map((u) => [u.id, { name: u.full_name, email: u.email }]));
  res.json({ complaints: list.map((c) => ({ ...c, customer: uMap[c.user_id] || null })) });
}));

router.post('/complaints', requireAuth, asyncHandler(async (req, res) => {
  const subject = cleanString(req.body.subject, 140);
  const description = cleanString(req.body.description, 800);
  if (!subject || !description) return res.status(400).json({ error: 'Subject and description are required.' });
  const now = nowIso();
  const c = await db.insert('complaints', {
    user_id: req.user.id,
    order_id: req.body.order_id || null,
    subject,
    description,
    status: 'open',
    created_at: now,
    updated_at: now,
  });
  res.status(201).json({ complaint: c, message: 'Complaint registered. Our support team will respond shortly.' });
}));

router.patch('/complaints/:id', requireAuth, requireRoles('admin', 'owner'), asyncHandler(async (req, res) => {
  const updated = await db.update('complaints', { id: req.params.id }, {
    status: cleanString(req.body.status || 'resolved', 30),
    admin_response: cleanString(req.body.admin_response || '', 500),
    updated_at: nowIso(),
  });
  res.json({ complaint: updated });
}));

// ---------- OFFERS & COUPONS ----------
router.get('/offers', asyncHandler(async (_req, res) => {
  const offers = await db.list('offers', { order: { column: 'created_at', ascending: false } });
  const coupons = await db.list('coupons', { eq: { is_active: true }, order: { column: 'created_at', ascending: false } });
  res.json({ offers, coupons });
}));

router.post('/offers', requireAuth, requireRoles('admin', 'owner'), asyncHandler(async (req, res) => {
  const offer = await db.insert('offers', {
    title: cleanString(req.body.title, 120),
    subtitle: cleanString(req.body.subtitle || '', 260),
    offer_type: cleanString(req.body.offer_type || 'daily', 30),
    badge_text: cleanString(req.body.badge_text || 'OFFER', 30),
    coupon_code: req.body.coupon_code ? cleanString(req.body.coupon_code, 30).toUpperCase() : null,
    discount_text: cleanString(req.body.discount_text || '', 30),
    image_url: cleanString(req.body.image_url || '/images/hero-bakery.jpg', 300),
    time_slot: cleanString(req.body.time_slot || 'all_day', 20),
    is_active: req.body.is_active !== false,
    valid_until: req.body.valid_until || null,
    created_at: nowIso(),
  });
  res.status(201).json({ offer });
}));

router.delete('/offers/:id', requireAuth, requireRoles('admin', 'owner'), asyncHandler(async (req, res) => {
  await db.remove('offers', { id: req.params.id });
  res.json({ message: 'Offer deleted.' });
}));

router.get('/coupons', requireAuth, requireRoles('admin', 'owner'), asyncHandler(async (_req, res) => {
  const coupons = await db.list('coupons', { order: { column: 'created_at', ascending: false } });
  res.json({ coupons });
}));

router.post('/coupons', requireAuth, requireRoles('admin', 'owner'), asyncHandler(async (req, res) => {
  const code = cleanString(req.body.code, 30).toUpperCase();
  if (!code) return res.status(400).json({ error: 'Coupon code is required.' });
  const coupon = await db.insert('coupons', {
    code,
    title: cleanString(req.body.title || code, 100),
    description: cleanString(req.body.description || '', 240),
    discount_type: ['percent', 'flat', 'bogo'].includes(req.body.discount_type) ? req.body.discount_type : 'flat',
    discount_value: toNumber(req.body.discount_value, 50),
    min_order_amount: toNumber(req.body.min_order_amount, 0),
    max_discount: req.body.max_discount ? toNumber(req.body.max_discount, null) : null,
    usage_limit: req.body.usage_limit ? toNumber(req.body.usage_limit, null) : null,
    used_count: 0,
    first_order_only: Boolean(req.body.first_order_only),
    is_active: req.body.is_active !== false,
    valid_from: nowIso(),
    valid_until: req.body.valid_until || null,
    created_at: nowIso(),
  });
  await logActivity({ user: req.user, action: 'COUPON_CREATED', entityType: 'coupon', entityId: coupon.id, details: { code } });
  res.status(201).json({ coupon });
}));

router.patch('/coupons/:id', requireAuth, requireRoles('admin', 'owner'), asyncHandler(async (req, res) => {
  const existing = await db.findOne('coupons', { id: req.params.id });
  if (!existing) return res.status(404).json({ error: 'Coupon not found.' });
  const updated = await db.update('coupons', { id: req.params.id }, {
    is_active: req.body.is_active !== undefined ? Boolean(req.body.is_active) : existing.is_active,
    title: req.body.title !== undefined ? cleanString(req.body.title, 100) : existing.title,
    discount_value: req.body.discount_value !== undefined ? toNumber(req.body.discount_value, existing.discount_value) : existing.discount_value,
  });
  res.json({ coupon: updated });
}));

router.delete('/coupons/:id', requireAuth, requireRoles('admin', 'owner'), asyncHandler(async (req, res) => {
  await db.remove('coupons', { id: req.params.id });
  res.json({ message: 'Coupon deleted.' });
}));

// ---------- LOYALTY ----------
router.get('/loyalty', requireAuth, asyncHandler(async (req, res) => {
  const history = await db.list('loyalty_points', { eq: { user_id: req.user.id }, order: { column: 'created_at', ascending: false } });
  res.json({ balance: req.user.loyalty_points || 0, referralCode: req.user.referral_code, history });
}));

// ---------- NOTIFICATIONS ----------
router.get('/notifications', requireAuth, asyncHandler(async (req, res) => {
  const list = await db.list('notifications', { eq: { user_id: req.user.id }, order: { column: 'created_at', ascending: false }, limit: 40 });
  const unread = list.filter((n) => n.channel === 'in_app' && !n.is_read).length;
  res.json({ notifications: list, unreadCount: unread });
}));

router.post('/notifications/mark-read', requireAuth, asyncHandler(async (req, res) => {
  await db.updateMany('notifications', { user_id: req.user.id, channel: 'in_app' }, { is_read: true });
  res.json({ message: 'All notifications marked as read.' });
}));

// WhatsApp quick support link
router.get('/whatsapp-link', (req, res) => {
  const msg = cleanString(req.query.message || 'Hi SHIVAM BAKERY! I would like help with my order.', 300);
  res.json({ url: buildWhatsAppLink(msg) });
});

export default router;
