import Razorpay from 'razorpay';
import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { config, integrations } from '../config.js';

let rzp = null;
function getRazorpay() {
  if (!integrations.razorpay) return null;
  if (!rzp) {
    rzp = new Razorpay({
      key_id: config.razorpayKeyId,
      key_secret: config.razorpayKeySecret,
    });
  }
  return rzp;
}

export async function createPaymentOrder({ amountInr, receipt, notes = {} }) {
  const amountPaise = Math.round(Number(amountInr) * 100);
  const client = getRazorpay();
  if (client) {
    const order = await client.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes,
    });
    return {
      mode: 'live',
      keyId: config.razorpayKeyId,
      razorpayOrderId: order.id,
      amountPaise: order.amount,
      currency: order.currency,
    };
  }
  return {
    mode: 'sandbox',
    keyId: 'rzp_test_shivam_sandbox',
    razorpayOrderId: `order_sb_${Date.now()}`,
    amountPaise,
    currency: 'INR',
  };
}

export function verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  if (!integrations.razorpay) {
    // Sandbox verification requires matching test token or non-empty payment id
    return Boolean(razorpayPaymentId && razorpayOrderId);
  }
  const expected = crypto
    .createHmac('sha256', config.razorpayKeySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
  return expected === razorpaySignature;
}

export async function generateUpiQrDataUrl({ amountInr, orderNumber }) {
  const upiUri = `upi://pay?pa=${encodeURIComponent(config.bakery.upiId)}&pn=${encodeURIComponent(
    config.bakery.upiName
  )}&am=${Number(amountInr).toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Order ${orderNumber}`)}`;
  const qrDataUrl = await QRCode.toDataURL(upiUri, { width: 260, margin: 2 });
  return { upiUri, qrDataUrl, upiId: config.bakery.upiId };
}
