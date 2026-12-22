import { Router } from 'express';
import { db, nowIso, logActivity } from '../db/index.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { asyncHandler, cleanString } from '../middleware/validate.js';
import { createPaymentOrder, generateUpiQrDataUrl, verifyRazorpaySignature } from '../services/razorpay.js';
import { notifyUser } from '../services/notifications.js';
import { config, integrations } from '../config.js';

const router = Router();

// List payment transactions (scoped by role)
router.get('/', requireAuth, asyncHandler(async (req, res) => {
  const payments = ['owner', 'admin'].includes(req.user.role)
    ? await db.list('payments', { order: { column: 'created_at', ascending: false } })
    : await db.list('payments', { eq: { user_id: req.user.id }, order: { column: 'created_at', ascending: false } });
  const orders = await db.list('orders');
  const oMap = Object.fromEntries(orders.map((o) => [o.id, o.order_number]));
  res.json({
    payments: payments.map((p) => ({ ...p, order_number: oMap[p.order_id] || null })),
    integrations: { razorpay: integrations.razorpay, upiId: config.bakery.upiId },
  });
}));

// Initiate payment (Razorpay / UPI / QR / COD)
router.post('/initiate', requireAuth, asyncHandler(async (req, res) => {
  const order = await db.findOne('orders', { id: req.body.order_id });
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (order.user_id !== req.user.id && !['admin', 'owner'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Unauthorized.' });
  }
  const method = ['upi', 'qr', 'razorpay', 'cod'].includes(req.body.method) ? req.body.method : order.payment_method;
  const paymentRec = await db.findOne('payments', { order_id: order.id });

  if (method === 'qr' || method === 'upi') {
    const qr = await generateUpiQrDataUrl({ amountInr: order.total_amount, orderNumber: order.order_number });
    return res.json({
      method,
      amount: order.total_amount,
      orderNumber: order.order_number,
      upiId: qr.upiId,
      upiUri: qr.upiUri,
      qrDataUrl: qr.qrDataUrl,
      mode: 'upi_direct',
    });
  }

  if (method === 'razorpay') {
    const rzpOrder = await createPaymentOrder({
      amountInr: order.total_amount,
      receipt: order.order_number,
      notes: { orderId: order.id, userId: req.user.id },
    });
    if (paymentRec) {
      await db.update('payments', { id: paymentRec.id }, { provider_order_id: rzpOrder.razorpayOrderId, method: 'razorpay' });
    }
    return res.json({
      method: 'razorpay',
      orderNumber: order.order_number,
      ...rzpOrder,
    });
  }

  res.json({
    method: 'cod',
    orderNumber: order.order_number,
    amount: order.total_amount,
    message: 'Cash on Delivery confirmed! Pay at your doorstep upon delivery.',
  });
}));

// Verify Payment & Issue Digital Receipt
router.post('/verify', requireAuth, asyncHandler(async (req, res) => {
  const order = await db.findOne('orders', { id: req.body.order_id });
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (order.user_id !== req.user.id && !['admin', 'owner'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Unauthorized.' });
  }

  const paymentRec = await db.findOne('payments', { order_id: order.id });
  const method = req.body.method || paymentRec?.method || order.payment_method;
  const now = nowIso();

  if (method === 'razorpay') {
    const ok = verifyRazorpaySignature({
      razorpayOrderId: req.body.razorpay_order_id,
      razorpayPaymentId: req.body.razorpay_payment_id,
      razorpaySignature: req.body.razorpay_signature,
    });
    if (!ok) {
      if (paymentRec) await db.update('payments', { id: paymentRec.id }, { status: 'failed' });
      await db.update('orders', { id: order.id }, { payment_status: 'failed', updated_at: now });
      return res.status(400).json({ error: 'Payment signature verification failed.' });
    }
  }

  const upiRef = cleanString(req.body.upi_ref || '', 80) || (method === 'upi' || method === 'qr' ? `UPI${Date.now().toString().slice(-8)}` : null);
  const providerPaymentId = cleanString(req.body.razorpay_payment_id || `pay_sb_${Date.now()}`, 80);

  const updatedPayment = paymentRec
    ? await db.update('payments', { id: paymentRec.id }, {
        method,
        status: 'paid',
        provider_payment_id: providerPaymentId,
        provider_signature: cleanString(req.body.razorpay_signature || 'sandbox_verified', 160),
        upi_ref: upiRef,
        verified_at: now,
      })
    : await db.insert('payments', {
        order_id: order.id,
        user_id: order.user_id,
        method,
        amount: order.total_amount,
        currency: 'INR',
        status: 'paid',
        provider_payment_id: providerPaymentId,
        upi_ref: upiRef,
        receipt_number: `RCPT-${order.order_number}`,
        verified_at: now,
        created_at: now,
      });

  await db.update('orders', { id: order.id }, { payment_status: 'paid', payment_method: method, updated_at: now });

  await notifyUser({
    user: req.user,
    title: `Payment Confirmed for ${order.order_number}`,
    message: `We received ₹${order.total_amount} via ${method.toUpperCase()}. Receipt: ${updatedPayment.receipt_number}.`,
    type: 'payment',
    email: true,
    whatsapp: true,
    meta: { orderId: order.id, receiptNumber: updatedPayment.receipt_number },
  });

  await logActivity({ user: req.user, action: 'PAYMENT_VERIFIED', entityType: 'payment', entityId: updatedPayment.id, details: { method, amount: order.total_amount } });
  res.json({ payment: updatedPayment, message: 'Payment verified successfully! Digital receipt generated.' });
}));

// Digital Receipt by orderId
router.get('/receipt/:orderId', requireAuth, asyncHandler(async (req, res) => {
  const order = await db.findOne('orders', { id: req.params.orderId });
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (req.user.role === 'customer' && order.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Unauthorized.' });
  }
  const [items, payment, customer] = await Promise.all([
    db.list('order_items', { eq: { order_id: order.id } }),
    db.findOne('payments', { order_id: order.id }),
    db.findOne('users', { id: order.user_id }),
  ]);
  res.json({
    receipt: {
      receiptNumber: payment?.receipt_number || `RCPT-${order.order_number}`,
      bakery: config.bakery,
      order,
      items,
      payment,
      customer: customer ? { name: customer.full_name, email: customer.email, phone: customer.phone } : null,
      issuedAt: payment?.verified_at || order.created_at,
    },
  });
}));

// Admin refund update
router.patch('/:id/status', requireAuth, requireRoles('admin', 'owner'), asyncHandler(async (req, res) => {
  const allowed = ['pending', 'paid', 'failed', 'refunded'];
  const status = cleanString(req.body.status, 20);
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid payment status.' });
  const payment = await db.findOne('payments', { id: req.params.id });
  if (!payment) return res.status(404).json({ error: 'Payment not found.' });
  const updated = await db.update('payments', { id: payment.id }, { status });
  await db.update('orders', { id: payment.order_id }, { payment_status: status, updated_at: nowIso() });
  res.json({ payment: updated });
}));

export default router;
