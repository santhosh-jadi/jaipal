import { Router } from 'express';
import QRCode from 'qrcode';
import { db, nowIso, logActivity } from '../db/index.js';
import { requireAuth, requireRoles, optionalAuth } from '../middleware/auth.js';
import { asyncHandler, cleanString, slugify, toNumber } from '../middleware/validate.js';
import { config } from '../config.js';

const router = Router();

function detectCurrentSlot() {
  const hour = new Date().getHours() + new Date().getMinutes() / 60;
  if (hour >= 5 && hour < 11.5) return 'morning';
  if (hour >= 11.5 && hour < 16.5) return 'afternoon';
  return 'evening';
}

// Public bakery meta & time slots
router.get('/meta', asyncHandler(async (_req, res) => {
  const categories = await db.list('categories', { order: { column: 'sort_order', ascending: true } });
  const offers = await db.list('offers', { eq: { is_active: true } });
  res.json({
    bakery: config.bakery,
    currentSlot: detectCurrentSlot(),
    categories: categories.filter((c) => c.is_active),
    offers,
    timeSlots: [
      { id: 'morning', label: 'Morning – Breakfast', range: '6:00 AM – 11:30 AM', subtitle: 'Idly, Dosa, Poori, Vada, Tea & Coffee' },
      { id: 'afternoon', label: 'Afternoon – Fast Food', range: '11:30 AM – 4:30 PM', subtitle: 'Pizza, Burgers, Sandwiches, Noodles & Puffs' },
      { id: 'evening', label: 'Evening – Snacks', range: '4:30 PM – 10:30 PM', subtitle: 'Cakes, Pastries, Samosa, Mirchi Bajji & Rolls' },
    ],
  });
}));

// Unique SHIVAM BAKERY QR Code Menu
router.get('/qr-menu', asyncHandler(async (req, res) => {
  const baseUrl = cleanString(req.query.baseUrl || config.publicUrl, 200).replace(/\/$/, '');
  const menuUrl = `${baseUrl}/qr-menu`;
  const qrDataUrl = await QRCode.toDataURL(menuUrl, {
    width: 320,
    margin: 2,
    color: { dark: '#4A2511', light: '#FFF8EE' },
  });
  const products = await db.list('products', { eq: { is_available: true }, order: { column: 'time_slot', ascending: true } });
  const categories = await db.list('categories', { eq: { is_active: true }, order: { column: 'sort_order', ascending: true } });
  res.json({ menuUrl, qrDataUrl, bakery: config.bakery, categories, products });
}));

// Categories CRUD
router.get('/categories', asyncHandler(async (_req, res) => {
  const categories = await db.list('categories', { order: { column: 'sort_order', ascending: true } });
  res.json({ categories });
}));

router.post('/categories', requireAuth, requireRoles('owner', 'admin'), asyncHandler(async (req, res) => {
  const name = cleanString(req.body.name, 80);
  if (!name) return res.status(400).json({ error: 'Category name is required.' });
  const now = nowIso();
  const cat = await db.insert('categories', {
    name,
    slug: `${slugify(name)}-${Date.now().toString().slice(-4)}`,
    time_slot: cleanString(req.body.time_slot || 'evening', 20),
    start_time: cleanString(req.body.start_time || '06:00', 10),
    end_time: cleanString(req.body.end_time || '22:30', 10),
    description: cleanString(req.body.description || '', 300),
    image_url: cleanString(req.body.image_url || '/images/hero-bakery.jpg', 300),
    sort_order: toNumber(req.body.sort_order, 10),
    is_active: req.body.is_active !== false,
    created_at: now,
    updated_at: now,
  });
  await logActivity({ user: req.user, action: 'CATEGORY_CREATED', entityType: 'category', entityId: cat.id, details: { name } });
  res.status(201).json({ category: cat });
}));

router.put('/categories/:id', requireAuth, requireRoles('owner', 'admin'), asyncHandler(async (req, res) => {
  const existing = await db.findOne('categories', { id: req.params.id });
  if (!existing) return res.status(404).json({ error: 'Category not found.' });
  const patch = {
    name: req.body.name !== undefined ? cleanString(req.body.name, 80) : existing.name,
    time_slot: req.body.time_slot !== undefined ? cleanString(req.body.time_slot, 20) : existing.time_slot,
    start_time: req.body.start_time !== undefined ? cleanString(req.body.start_time, 10) : existing.start_time,
    end_time: req.body.end_time !== undefined ? cleanString(req.body.end_time, 10) : existing.end_time,
    description: req.body.description !== undefined ? cleanString(req.body.description, 300) : existing.description,
    image_url: req.body.image_url !== undefined ? cleanString(req.body.image_url, 300) : existing.image_url,
    sort_order: req.body.sort_order !== undefined ? toNumber(req.body.sort_order, existing.sort_order) : existing.sort_order,
    is_active: req.body.is_active !== undefined ? Boolean(req.body.is_active) : existing.is_active,
    updated_at: nowIso(),
  };
  const updated = await db.update('categories', { id: req.params.id }, patch);
  res.json({ category: updated });
}));

router.delete('/categories/:id', requireAuth, requireRoles('owner', 'admin'), asyncHandler(async (req, res) => {
  await db.remove('categories', { id: req.params.id });
  res.json({ message: 'Category deleted.' });
}));

// Products List & Search
router.get('/products', asyncHandler(async (req, res) => {
  const { search, category, slot, filter, sort, includeUnavailable } = req.query;
  let products = await db.list('products', { order: { column: 'created_at', ascending: false } });
  const categories = await db.list('categories');
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));

  if (!includeUnavailable) {
    // still return all if user explicitly filters, otherwise keep all visible so out-of-stock badges show
  }

  if (slot && slot !== 'all') {
    products = products.filter((p) => p.time_slot === slot || p.time_slot === 'all_day');
  }
  if (category && category !== 'all') {
    products = products.filter((p) => p.category_id === category || catMap[p.category_id]?.slug === category);
  }
  if (search) {
    const q = String(search).toLowerCase();
    products = products.filter((p) => {
      const catName = (catMap[p.category_id]?.name || '').toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        catName.includes(q) ||
        (Array.isArray(p.tags) && p.tags.some((t) => String(t).toLowerCase().includes(q)))
      );
    });
  }
  if (filter === 'special') products = products.filter((p) => p.is_today_special);
  if (filter === 'bestseller') products = products.filter((p) => p.is_bestseller);
  if (filter === 'trending') products = products.filter((p) => p.is_trending);
  if (filter === 'combo') products = products.filter((p) => p.is_combo);
  if (filter === 'discount') products = products.filter((p) => p.discount_price && p.discount_price < p.price);
  if (filter === 'low_stock') products = products.filter((p) => p.stock_qty <= p.low_stock_threshold);

  if (sort === 'price_asc') products.sort((a, b) => (a.discount_price ?? a.price) - (b.discount_price ?? b.price));
  else if (sort === 'price_desc') products.sort((a, b) => (b.discount_price ?? b.price) - (a.discount_price ?? a.price));
  else if (sort === 'rating') products.sort((a, b) => b.rating_avg - a.rating_avg);

  const enriched = products.map((p) => ({
    ...p,
    category_name: catMap[p.category_id]?.name || 'Bakery',
    effective_price: p.discount_price && p.discount_price < p.price ? p.discount_price : p.price,
  }));
  res.json({ products: enriched, currentSlot: detectCurrentSlot() });
}));

// Single Product + Reviews + Record Recently Viewed
router.get('/products/:id', optionalAuth, asyncHandler(async (req, res) => {
  const product = await db.findOne('products', { id: req.params.id });
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  const cat = product.category_id ? await db.findOne('categories', { id: product.category_id }) : null;
  const rawReviews = await db.list('reviews', { eq: { product_id: product.id }, order: { column: 'created_at', ascending: false } });
  const users = await db.list('users');
  const userMap = Object.fromEntries(users.map((u) => [u.id, u.full_name]));
  const reviews = rawReviews
    .filter((r) => !r.is_hidden)
    .map((r) => ({ ...r, user_name: userMap[r.user_id] || 'Customer' }));

  if (req.user) {
    const existing = await db.findOne('recently_viewed', { user_id: req.user.id, product_id: product.id });
    if (existing) {
      await db.update('recently_viewed', { id: existing.id }, { viewed_at: nowIso() });
    } else {
      await db.insert('recently_viewed', { user_id: req.user.id, product_id: product.id, viewed_at: nowIso() });
    }
  }
  res.json({
    product: {
      ...product,
      category_name: cat?.name || 'Bakery',
      effective_price: product.discount_price && product.discount_price < product.price ? product.discount_price : product.price,
    },
    reviews,
  });
}));

// Create Product (Owner/Admin)
router.post('/products', requireAuth, requireRoles('owner', 'admin'), asyncHandler(async (req, res) => {
  const name = cleanString(req.body.name, 120);
  const price = toNumber(req.body.price, -1);
  if (!name || price < 0) return res.status(400).json({ error: 'Valid product name and price are required.' });
  const now = nowIso();
  const stockQty = Math.max(0, toNumber(req.body.stock_qty, 25));
  const product = await db.insert('products', {
    category_id: req.body.category_id || null,
    name,
    slug: `${slugify(name)}-${Date.now().toString().slice(-4)}`,
    description: cleanString(req.body.description || '', 600),
    price,
    discount_price: req.body.discount_price !== '' && req.body.discount_price !== null && req.body.discount_price !== undefined
      ? toNumber(req.body.discount_price, null)
      : null,
    image_url: cleanString(req.body.image_url || '/images/celebration-cake.jpg', 300),
    time_slot: cleanString(req.body.time_slot || 'evening', 20),
    is_veg: req.body.is_veg !== false,
    is_eggless: req.body.is_eggless !== false,
    is_available: req.body.is_available !== false && stockQty > 0,
    is_featured: Boolean(req.body.is_featured),
    is_today_special: Boolean(req.body.is_today_special),
    is_bestseller: Boolean(req.body.is_bestseller),
    is_trending: Boolean(req.body.is_trending),
    is_combo: Boolean(req.body.is_combo),
    stock_qty: stockQty,
    low_stock_threshold: Math.max(1, toNumber(req.body.low_stock_threshold, 10)),
    unit: cleanString(req.body.unit || 'piece', 30),
    prep_time_mins: Math.max(1, toNumber(req.body.prep_time_mins, 15)),
    rating_avg: 4.5,
    rating_count: 0,
    expiry_date: req.body.expiry_date || null,
    tags: Array.isArray(req.body.tags) ? req.body.tags : String(req.body.tags || '').split(',').map((s) => s.trim()).filter(Boolean),
    created_at: now,
    updated_at: now,
  });

  await db.insert('inventory', {
    product_id: product.id,
    change_qty: stockQty,
    stock_after: stockQty,
    reason: 'Initial product stock added',
    batch_code: `INIT-${Date.now().toString().slice(-5)}`,
    expiry_date: product.expiry_date,
    updated_by: req.user.id,
    created_at: now,
  });

  await logActivity({ user: req.user, action: 'PRODUCT_CREATED', entityType: 'product', entityId: product.id, details: { name, price } });
  res.status(201).json({ product });
}));

// Update Product (Owner/Admin)
router.put('/products/:id', requireAuth, requireRoles('owner', 'admin'), asyncHandler(async (req, res) => {
  const existing = await db.findOne('products', { id: req.params.id });
  if (!existing) return res.status(404).json({ error: 'Product not found.' });

  const newStock = req.body.stock_qty !== undefined ? Math.max(0, toNumber(req.body.stock_qty, existing.stock_qty)) : existing.stock_qty;
  const patch = {
    category_id: req.body.category_id !== undefined ? req.body.category_id : existing.category_id,
    name: req.body.name !== undefined ? cleanString(req.body.name, 120) : existing.name,
    description: req.body.description !== undefined ? cleanString(req.body.description, 600) : existing.description,
    price: req.body.price !== undefined ? toNumber(req.body.price, existing.price) : existing.price,
    discount_price: req.body.discount_price !== undefined
      ? (req.body.discount_price === '' || req.body.discount_price === null ? null : toNumber(req.body.discount_price, null))
      : existing.discount_price,
    image_url: req.body.image_url !== undefined ? cleanString(req.body.image_url, 300) : existing.image_url,
    time_slot: req.body.time_slot !== undefined ? cleanString(req.body.time_slot, 20) : existing.time_slot,
    is_available: req.body.is_available !== undefined ? Boolean(req.body.is_available) : existing.is_available,
    is_eggless: req.body.is_eggless !== undefined ? Boolean(req.body.is_eggless) : existing.is_eggless,
    is_today_special: req.body.is_today_special !== undefined ? Boolean(req.body.is_today_special) : existing.is_today_special,
    is_bestseller: req.body.is_bestseller !== undefined ? Boolean(req.body.is_bestseller) : existing.is_bestseller,
    is_trending: req.body.is_trending !== undefined ? Boolean(req.body.is_trending) : existing.is_trending,
    is_combo: req.body.is_combo !== undefined ? Boolean(req.body.is_combo) : existing.is_combo,
    stock_qty: newStock,
    low_stock_threshold: req.body.low_stock_threshold !== undefined ? toNumber(req.body.low_stock_threshold, existing.low_stock_threshold) : existing.low_stock_threshold,
    unit: req.body.unit !== undefined ? cleanString(req.body.unit, 30) : existing.unit,
    expiry_date: req.body.expiry_date !== undefined ? req.body.expiry_date || null : existing.expiry_date,
    updated_at: nowIso(),
  };

  const updated = await db.update('products', { id: req.params.id }, patch);
  if (newStock !== existing.stock_qty) {
    await db.insert('inventory', {
      product_id: existing.id,
      change_qty: newStock - existing.stock_qty,
      stock_after: newStock,
      reason: cleanString(req.body.stock_reason || 'Manual stock adjustment', 200),
      batch_code: cleanString(req.body.batch_code || '', 40) || null,
      expiry_date: patch.expiry_date,
      updated_by: req.user.id,
      created_at: nowIso(),
    });
  }
  await logActivity({ user: req.user, action: 'PRODUCT_UPDATED', entityType: 'product', entityId: existing.id, details: { name: updated.name } });
  res.json({ product: updated });
}));

// Delete Product (Owner/Admin)
router.delete('/products/:id', requireAuth, requireRoles('owner', 'admin'), asyncHandler(async (req, res) => {
  await db.remove('products', { id: req.params.id });
  await logActivity({ user: req.user, action: 'PRODUCT_DELETED', entityType: 'product', entityId: req.params.id });
  res.json({ message: 'Product deleted.' });
}));

// Wishlist
router.get('/wishlist', requireAuth, asyncHandler(async (req, res) => {
  const rows = await db.list('wishlists', { eq: { user_id: req.user.id }, order: { column: 'created_at', ascending: false } });
  const products = await db.list('products');
  const pMap = Object.fromEntries(products.map((p) => [p.id, p]));
  res.json({ items: rows.map((r) => pMap[r.product_id]).filter(Boolean) });
}));

router.post('/wishlist/:productId', requireAuth, asyncHandler(async (req, res) => {
  const existing = await db.findOne('wishlists', { user_id: req.user.id, product_id: req.params.productId });
  if (existing) {
    await db.remove('wishlists', { id: existing.id });
    return res.json({ saved: false, message: 'Removed from favourites.' });
  }
  await db.insert('wishlists', { user_id: req.user.id, product_id: req.params.productId, created_at: nowIso() });
  res.json({ saved: true, message: 'Added to favourites & wishlist!' });
}));

// Recently Viewed
router.get('/recently-viewed', requireAuth, asyncHandler(async (req, res) => {
  const rows = await db.list('recently_viewed', { eq: { user_id: req.user.id }, order: { column: 'viewed_at', ascending: false }, limit: 8 });
  const products = await db.list('products');
  const pMap = Object.fromEntries(products.map((p) => [p.id, p]));
  res.json({ products: rows.map((r) => pMap[r.product_id]).filter(Boolean) });
}));

export default router;
