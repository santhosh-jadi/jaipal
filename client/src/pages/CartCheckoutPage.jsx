import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Tag,
  MapPin,
  Clock,
  CreditCard,
  Smartphone,
  QrCode,
  Banknote,
  Award,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../utils/format';
import { EmptyState } from '../components/UI';
import { ReceiptModal } from '../components/ReceiptModal';

export function CartCheckoutPage() {
  const { user, addresses, refreshProfile } = useAuth();
  const { items, updateQty, removeItem, clearCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [fulfillmentType, setFulfillmentType] = useState('delivery');
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [customAddress, setCustomAddress] = useState('');
  const [pincode, setPincode] = useState('500033');
  const [scheduledTime, setScheduledTime] = useState('ASAP (30-40 mins)');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [bill, setBill] = useState(null);
  const [placing, setPlacing] = useState(false);

  // Payment Modal State
  const [paymentSession, setPaymentSession] = useState(null);
  const [upiRef, setUpiRef] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (addresses.length && !selectedAddressId) {
      const def = addresses.find((a) => a.is_default) || addresses[0];
      setSelectedAddressId(def.id);
    }
  }, [addresses, selectedAddressId]);

  // Live backend quote
  useEffect(() => {
    if (!items.length) return setBill(null);
    const localSubtotal = items.reduce((s, it) => s + it.price * it.quantity, 0);
    if (!user) {
      const deliveryFee = fulfillmentType === 'takeaway' ? 0 : localSubtotal >= 399 ? 0 : 35;
      const tax = Math.round(localSubtotal * 0.05);
      setBill({
        subtotal: localSubtotal,
        discount_amount: 0,
        loyalty_discount: 0,
        delivery_fee: deliveryFee,
        tax_amount: tax,
        total_amount: localSubtotal + deliveryFee + tax,
      });
      return;
    }

    api
      .post('/orders/quote', {
        items: items.map((it) => ({ product_id: it.id, quantity: it.quantity })),
        coupon_code: appliedCoupon,
        loyalty_points_to_redeem: redeemPoints,
        fulfillment_type: fulfillmentType,
      })
      .then(setBill)
      .catch(() => {});
  }, [items, user, appliedCoupon, redeemPoints, fulfillmentType]);

  const applyCoupon = () => {
    if (!couponInput.trim()) return;
    setAppliedCoupon(couponInput.trim().toUpperCase());
    toast.info(`Checking coupon "${couponInput.trim().toUpperCase()}"...`);
  };

  const placeOrder = async () => {
    if (!user) {
      toast.info('Please log in to complete your order.');
      return navigate('/login?role=customer');
    }
    if (!items.length) return;
    if (fulfillmentType === 'delivery' && !selectedAddressId && !customAddress.trim()) {
      return toast.error('Please select or enter a delivery address.');
    }

    setPlacing(true);
    try {
      const res = await api.post('/orders', {
        items: items.map((it) => ({ product_id: it.id, quantity: it.quantity })),
        fulfillment_type: fulfillmentType,
        address_id: selectedAddressId || undefined,
        address_text: !selectedAddressId ? customAddress : undefined,
        pincode,
        scheduled_time: scheduledTime,
        special_instructions: specialInstructions,
        coupon_code: appliedCoupon || undefined,
        loyalty_points_to_redeem: redeemPoints,
        payment_method: paymentMethod,
      });

      const order = res.order;
      if (paymentMethod === 'cod') {
        clearCart();
        await refreshProfile();
        toast.success(`Order ${order.order_number} placed! Pay cash on delivery.`);
        navigate(`/orders/${order.id}`);
        return;
      }

      // Initiate online / UPI / QR payment
      const payInit = await api.post('/payments/initiate', { order_id: order.id, method: paymentMethod });
      setPaymentSession({ order, ...payInit });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPlacing(false);
    }
  };

  const confirmPayment = async () => {
    if (!paymentSession) return;
    setVerifying(true);
    try {
      await api.post('/payments/verify', {
        order_id: paymentSession.order.id,
        method: paymentSession.method,
        razorpay_order_id: paymentSession.razorpayOrderId,
        razorpay_payment_id: paymentSession.razorpayOrderId ? `pay_sb_${Date.now()}` : undefined,
        razorpay_signature: 'sandbox_verified',
        upi_ref: upiRef || `UPI${Date.now().toString().slice(-8)}`,
      });
      const rec = await api.get(`/payments/receipt/${paymentSession.order.id}`);
      clearCart();
      await refreshProfile();
      setPaymentSession(null);
      setReceipt(rec.receipt);
      toast.success(`Payment verified! Order ${paymentSession.order.order_number} confirmed.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setVerifying(false);
    }
  };

  if (!items.length && !receipt && !paymentSession) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          icon={ShoppingBag}
          title="Your bakery cart is empty"
          description="Add fresh dosas, oven-baked pizzas, puffs, samosas or celebration cakes to checkout."
          action={<Link to="/menu" className="btn-primary">Browse Menu</Link>}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-display text-3xl font-extrabold text-[#31180B] sm:text-4xl">Cart & Secure Checkout</h1>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-7">
          {/* Cart Items */}
          <div className="card-bakery p-5">
            <h2 className="font-display text-xl font-bold text-[#31180B]">Order Items ({items.length})</h2>
            <div className="mt-4 divide-y divide-[#E9B949]/25">
              {items.map((it) => (
                <div key={it.id} className="flex items-center gap-3 py-3">
                  <img src={it.image_url || '/images/hero-bakery.jpg'} alt={it.name} className="h-16 w-16 rounded-xl object-cover" />
                  <div className="flex-1">
                    <div className="font-bold text-[#31180B]">{it.name}</div>
                    <div className="text-xs text-[#7C4321]">{formatINR(it.price)} / {it.unit}</div>
                  </div>
                  <div className="inline-flex items-center rounded-xl border border-[#F37021]/40 bg-[#FFF3E1]">
                    <button onClick={() => updateQty(it.id, it.quantity - 1)} className="px-2 py-1 text-[#D9580E]"><Minus className="h-3.5 w-3.5" /></button>
                    <span className="min-w-[24px] text-center text-xs font-extrabold">{it.quantity}</span>
                    <button onClick={() => updateQty(it.id, it.quantity + 1)} className="px-2 py-1 text-[#D9580E]"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                  <div className="w-16 text-right text-sm font-extrabold text-[#31180B]">{formatINR(it.price * it.quantity)}</div>
                  <button onClick={() => removeItem(it.id)} className="text-[#7C4321]/50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          </div>

          {/* Fulfillment & Address */}
          <div className="card-bakery space-y-4 p-5">
            <h2 className="font-display text-xl font-bold text-[#31180B]">Delivery or Takeaway</h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setFulfillmentType('delivery')}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  fulfillmentType === 'delivery' ? 'border-[#F37021] bg-[#FFF3E1]' : 'border-[#452310]/15 bg-white'
                }`}
              >
                <div className="text-sm font-extrabold text-[#31180B]">Home Delivery</div>
                <div className="text-xs text-[#7C4321]">Hot to your door (30–40 mins)</div>
              </button>
              <button
                onClick={() => setFulfillmentType('takeaway')}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  fulfillmentType === 'takeaway' ? 'border-[#F37021] bg-[#FFF3E1]' : 'border-[#452310]/15 bg-white'
                }`}
              >
                <div className="text-sm font-extrabold text-[#31180B]">Bakery Takeaway</div>
                <div className="text-xs text-[#7C4321]">Pick up fresh • Free (20 mins)</div>
              </button>
            </div>

            {fulfillmentType === 'delivery' && (
              <div className="space-y-3">
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#7C4321]">
                  <MapPin className="h-3.5 w-3.5 text-[#F37021]" /> Select Delivery Address
                </label>
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${
                      selectedAddressId === addr.id ? 'border-[#F37021] bg-[#FFF3E1]' : 'border-[#452310]/15 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={selectedAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                      className="mt-1 accent-[#F37021]"
                    />
                    <div>
                      <div className="font-bold text-[#31180B]">{addr.label} — {addr.recipient_name}</div>
                      <div className="text-xs text-[#5C3016]">{addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}, {addr.city} - {addr.pincode}</div>
                    </div>
                  </label>
                ))}
                <div className="rounded-xl border border-dashed border-[#D49A24]/50 bg-[#FFF8EE] p-3">
                  <div className="mb-2 text-xs font-bold text-[#7C4321]">Or enter a new delivery address:</div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      value={customAddress}
                      onChange={(e) => {
                        setCustomAddress(e.target.value);
                        if (e.target.value) setSelectedAddressId('');
                      }}
                      placeholder="Flat, Street, Area, Landmark"
                      className="input-bakery sm:col-span-2"
                    />
                    <input value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="Pincode" className="input-bakery" />
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 inline-flex items-center gap-1 text-xs font-bold uppercase text-[#7C4321]">
                  <Clock className="h-3.5 w-3.5" /> Preferred Time
                </label>
                <select value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} className="input-bakery">
                  <option>ASAP (30-40 mins)</option>
                  <option>In 1 hour</option>
                  <option>Morning (8:00 AM – 9:30 AM)</option>
                  <option>Afternoon (1:00 PM – 2:30 PM)</option>
                  <option>Evening (6:00 PM – 7:30 PM)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Special Instructions</label>
                <input
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Extra chutney, less spicy, ring bell..."
                  className="input-bakery"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="card-bakery p-5">
            <h2 className="font-display text-xl font-bold text-[#31180B]">Payment Method</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                { id: 'upi', label: 'UPI Payment', sub: 'GPay, PhonePe, Paytm', icon: Smartphone },
                { id: 'qr', label: 'QR Code Payment', sub: 'Scan & pay instantly', icon: QrCode },
                { id: 'razorpay', label: 'Razorpay Gateway', sub: 'Cards, NetBanking & UPI', icon: CreditCard },
                { id: 'cod', label: 'Cash on Delivery', sub: 'Pay at your doorstep', icon: Banknote },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                      paymentMethod === m.id ? 'border-[#F37021] bg-[#FFF3E1] shadow-card' : 'border-[#452310]/15 bg-white hover:border-[#F37021]/50'
                    }`}
                  >
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${paymentMethod === m.id ? 'bg-[#F37021] text-white' : 'bg-[#FCEFD9] text-[#452310]'}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-[#31180B]">{m.label}</div>
                      <div className="text-[11px] text-[#7C4321]">{m.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Bill Summary */}
        <div className="lg:col-span-5">
          <div className="card-bakery sticky top-28 space-y-5 p-6">
            <h2 className="font-display text-2xl font-extrabold text-[#31180B]">Bill Summary</h2>

            {/* Coupon */}
            <div>
              <label className="mb-1.5 inline-flex items-center gap-1 text-xs font-bold uppercase text-[#7C4321]">
                <Tag className="h-3.5 w-3.5 text-[#F37021]" /> Apply Coupon Code
              </label>
              <div className="flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Try SHIVAM100, GOLDEN20, FIRST50"
                  className="input-bakery flex-1 font-mono uppercase"
                />
                <button onClick={applyCoupon} className="btn-secondary px-4">Apply</button>
              </div>
              {bill?.coupon_applied && (
                <p className="mt-1.5 text-xs font-bold text-emerald-700">
                  ✓ {bill.coupon_applied.code} applied: {bill.coupon_applied.title}
                </p>
              )}
            </div>

            {/* Loyalty Points */}
            {user && user.loyalty_points > 0 && (
              <div className="rounded-xl border border-[#E9B949]/40 bg-[#FFF8EE] p-3">
                <div className="flex items-center justify-between text-xs font-bold text-[#31180B]">
                  <span className="inline-flex items-center gap-1"><Award className="h-4 w-4 text-[#D49A24]" /> Redeem Loyalty Points ({user.loyalty_points} avail)</span>
                  <button
                    type="button"
                    onClick={() => setRedeemPoints(redeemPoints ? 0 : user.loyalty_points)}
                    className="text-[#D9580E] hover:underline"
                  >
                    {redeemPoints ? 'Remove' : 'Redeem All'}
                  </button>
                </div>
                <p className="mt-0.5 text-[11px] text-[#7C4321]">2 points = ₹1 instant discount</p>
              </div>
            )}

            {/* Totals */}
            <div className="space-y-2 border-t border-[#E9B949]/30 pt-4 text-sm">
              <div className="flex justify-between text-[#5C3016]"><span>Item Total</span><span className="font-semibold">{formatINR(bill?.subtotal)}</span></div>
              {bill?.discount_amount > 0 && (
                <div className="flex justify-between font-semibold text-emerald-700"><span>Coupon Discount</span><span>−{formatINR(bill.discount_amount)}</span></div>
              )}
              {bill?.loyalty_discount > 0 && (
                <div className="flex justify-between font-semibold text-emerald-700"><span>Loyalty Discount</span><span>−{formatINR(bill.loyalty_discount)}</span></div>
              )}
              <div className="flex justify-between text-[#5C3016]">
                <span>Delivery Charges</span>
                <span className="font-semibold text-emerald-700">{bill?.delivery_fee ? formatINR(bill.delivery_fee) : 'FREE'}</span>
              </div>
              <div className="flex justify-between text-[#5C3016]"><span>GST & Packaging (5%)</span><span className="font-semibold">{formatINR(bill?.tax_amount)}</span></div>
              <div className="flex justify-between border-t border-[#452310]/15 pt-3 text-xl font-extrabold text-[#31180B]">
                <span>Final Payable</span>
                <span>{formatINR(bill?.total_amount)}</span>
              </div>
            </div>

            <button onClick={placeOrder} disabled={placing || !items.length} className="btn-primary w-full py-3.5 text-base">
              <ShieldCheck className="h-5 w-5" /> {placing ? 'Processing Order...' : `Confirm Order • ${formatINR(bill?.total_amount)}`}
            </button>
            <p className="text-center text-[11px] text-[#7C4321]">100% secure encrypted checkout • Instant digital receipt</p>
          </div>
        </div>
      </div>

      {/* UPI / QR / Razorpay Payment Modal */}
      {paymentSession && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-[#31180B]/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl">
            <span className="badge-pill bg-[#FCEFD9] text-[#D9580E]">SECURE PAYMENT</span>
            <h3 className="mt-2 font-display text-2xl font-extrabold text-[#31180B]">
              Pay {formatINR(paymentSession.order.total_amount)}
            </h3>
            <p className="text-xs text-[#7C4321]">Order {paymentSession.order.order_number} • Method: {paymentSession.method.toUpperCase()}</p>

            {(paymentSession.method === 'qr' || paymentSession.method === 'upi') && paymentSession.qrDataUrl && (
              <div className="my-4">
                <img src={paymentSession.qrDataUrl} alt="UPI QR" className="mx-auto h-48 w-48 rounded-2xl border-4 border-[#E9B949] p-2" />
                <div className="mt-2 text-xs font-bold text-[#31180B]">UPI ID: {paymentSession.upiId}</div>
                <input
                  value={upiRef}
                  onChange={(e) => setUpiRef(e.target.value)}
                  placeholder="Enter UPI Transaction Ref (optional for demo)"
                  className="input-bakery mt-3 text-center"
                />
              </div>
            )}

            {paymentSession.method === 'razorpay' && (
              <div className="my-5 rounded-2xl border border-[#E9B949]/40 bg-[#FFF8EE] p-4 text-left text-xs text-[#452310]">
                <div className="font-extrabold text-[#31180B]">Razorpay Checkout ({paymentSession.mode.toUpperCase()} MODE)</div>
                <div className="mt-1">Order Ref: <span className="font-mono">{paymentSession.razorpayOrderId}</span></div>
                <div className="mt-1 text-[#7C4321]">
                  {paymentSession.mode === 'sandbox'
                    ? 'No live Razorpay keys detected — click below to complete verified sandbox payment.'
                    : 'Proceed with encrypted Razorpay payment verification.'}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <button onClick={() => setPaymentSession(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={confirmPayment} disabled={verifying} className="btn-primary flex-1">
                <CheckCircle2 className="h-4 w-4" /> {verifying ? 'Verifying...' : 'Verify & Complete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ReceiptModal
        receipt={receipt}
        onClose={() => {
          const orderId = receipt?.order?.id;
          setReceipt(null);
          if (orderId) navigate(`/orders/${orderId}`);
        }}
      />
    </div>
  );
}
