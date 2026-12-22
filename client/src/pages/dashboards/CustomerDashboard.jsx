import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  MapPin,
  Package,
  CreditCard,
  Heart,
  Bell,
  Star,
  Award,
  LogOut,
  RotateCcw,
  Trash2,
  Plus,
  MessageSquareWarning,
  Printer,
} from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatDateTime, formatINR } from '../../utils/format';
import { StatCard, StatusBadge, StarRating, LoadingSpinner } from '../../components/UI';
import { ReceiptModal } from '../../components/ReceiptModal';

export function CustomerDashboard() {
  const { user, addresses, logout, refreshProfile, setUnreadCount } = useAuth();
  const { replaceCart, addItem } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [cakeBookings, setCakeBookings] = useState([]);
  const [loyalty, setLoyalty] = useState({ balance: 0, history: [] });
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);

  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    date_of_birth: user?.date_of_birth || '',
  });
  const [addrForm, setAddrForm] = useState({ label: 'Home', line1: '', line2: '', pincode: '500033', city: 'Hyderabad' });
  const [feedbackForm, setFeedbackForm] = useState({ order_id: '', rating: 5, category: 'delivery', message: '' });
  const [complaintForm, setComplaintForm] = useState({ subject: '', description: '' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [o, p, w, n, c, cb, l] = await Promise.all([
        api.get('/orders'),
        api.get('/payments'),
        api.get('/catalog/wishlist'),
        api.get('/engagement/notifications'),
        api.get('/engagement/complaints'),
        api.get('/cake-bookings'),
        api.get('/engagement/loyalty'),
      ]);
      setOrders(o.orders || []);
      setPayments(p.payments || []);
      setWishlist(w.items || []);
      setNotifications(n.notifications || []);
      setUnreadCount(n.unreadCount || 0);
      setComplaints(c.complaints || []);
      setCakeBookings(cb.bookings || []);
      setLoyalty(l);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleReorder = async (orderId) => {
    try {
      const res = await api.post(`/orders/${orderId}/reorder`, {});
      replaceCart(res.cartItems);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      await api.post(`/orders/${orderId}/cancel`, { reason: 'Customer cancelled from dashboard' });
      toast.success('Order cancelled.');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openReceipt = async (orderId) => {
    try {
      const res = await api.get(`/payments/receipt/${orderId}`);
      setReceipt(res.receipt);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    await api.put('/auth/me', profileForm);
    await refreshProfile();
    toast.success('Profile updated!');
  };

  const addAddress = async (e) => {
    e.preventDefault();
    await api.post('/auth/addresses', { ...addrForm, is_default: addresses.length === 0 });
    setAddrForm({ label: 'Home', line1: '', line2: '', pincode: '500033', city: 'Hyderabad' });
    await refreshProfile();
    toast.success('Address saved!');
  };

  const removeAddress = async (id) => {
    await api.del(`/auth/addresses/${id}`);
    await refreshProfile();
    toast.success('Address removed.');
  };

  const markAllRead = async () => {
    await api.post('/engagement/notifications/mark-read', {});
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const submitFeedback = async (e) => {
    e.preventDefault();
    await api.post('/engagement/feedback', feedbackForm);
    setFeedbackForm({ order_id: '', rating: 5, category: 'delivery', message: '' });
    toast.success('Thank you for your feedback!');
  };

  const submitComplaint = async (e) => {
    e.preventDefault();
    await api.post('/engagement/complaints', complaintForm);
    setComplaintForm({ subject: '', description: '' });
    toast.success('Complaint submitted to support.');
    loadAll();
  };

  const activeOrders = orders.filter((o) => !['delivered', 'cancelled'].includes(o.status));
  const tabs = [
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'wishlist', label: 'Wishlist', icon: Heart },
    { id: 'loyalty', label: 'Rewards', icon: Award },
    { id: 'notifications', label: 'Alerts', icon: Bell },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'feedback', label: 'Feedback', icon: Star },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#31180B] to-[#5C3016] p-6 text-[#FFF8EE]">
        <div>
          <span className="badge-pill bg-[#E9B949] text-[#31180B]">CUSTOMER DASHBOARD</span>
          <h1 className="mt-2 font-display text-3xl font-extrabold">Hello, {user?.full_name}!</h1>
          <p className="text-xs text-[#FCEFD9]/80">{user?.email} • Referral Code: <span className="font-mono font-bold text-[#F6D57A]">{user?.referral_code}</span></p>
        </div>
        <button onClick={() => { logout(); navigate('/'); }} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-bold text-white hover:bg-white/20">
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard title="Active Orders" value={activeOrders.length} icon={Package} accent="orange" />
        <StatCard title="Total Orders" value={orders.length} icon={RotateCcw} accent="cocoa" />
        <StatCard title="Loyalty Points" value={loyalty.balance} subtitle={`Worth ${formatINR(Math.floor(loyalty.balance * 0.5))}`} icon={Award} accent="gold" />
        <StatCard title="Wishlist Items" value={wishlist.length} icon={Heart} accent="rose" />
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#E9B949]/30 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === t.id ? 'bg-[#31180B] text-[#F6D57A]' : 'bg-white text-[#452310] hover:bg-[#FCEFD9]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          {tab === 'orders' && (
            <div className="space-y-4">
              {orders.map((o) => (
                <div key={o.id} className="card-bakery flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-lg font-extrabold text-[#31180B]">{o.order_number}</span>
                      <StatusBadge status={o.status} />
                      {o.delivery_otp && !['delivered', 'cancelled'].includes(o.status) && (
                        <span className="rounded bg-[#31180B] px-2 py-0.5 text-[11px] font-bold text-[#F6D57A]">OTP: {o.delivery_otp}</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#7C4321]">{formatDateTime(o.created_at)} • {o.items?.map((i) => `${i.quantity}× ${i.product_name}`).join(', ')}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-2 text-lg font-extrabold text-[#31180B]">{formatINR(o.total_amount)}</span>
                    <Link to={`/orders/${o.id}`} className="btn-secondary py-1.5 text-xs">Track</Link>
                    <button onClick={() => openReceipt(o.id)} className="btn-secondary py-1.5 text-xs"><Printer className="h-3.5 w-3.5" /> Receipt</button>
                    <button onClick={() => handleReorder(o.id)} className="btn-primary py-1.5 text-xs"><RotateCcw className="h-3.5 w-3.5" /> Reorder</button>
                    {['order_placed', 'order_accepted'].includes(o.status) && (
                      <button onClick={() => handleCancelOrder(o.id)} className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100">Cancel</button>
                    )}
                  </div>
                </div>
              ))}
              {cakeBookings.length > 0 && (
                <div className="card-bakery p-5">
                  <h3 className="font-display text-lg font-bold text-[#31180B]">Your Custom Cake Bookings</h3>
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    {cakeBookings.map((b) => (
                      <div key={b.id} className="rounded-xl border border-[#E9B949]/30 bg-[#FFF8EE] p-3 text-xs">
                        <div className="flex justify-between font-bold"><span>{b.booking_number}</span><StatusBadge status={b.status} /></div>
                        <div className="mt-1">{b.weight_kg}kg {b.flavour} ({b.occasion}) • {b.is_eggless ? 'Eggless' : 'Regular'}</div>
                        <div className="text-[#7C4321]">For {formatDate(b.delivery_date)}, {b.delivery_time} • {formatINR(b.estimated_price)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'payments' && (
            <div className="card-bakery overflow-x-auto p-4">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E9B949]/30 text-xs uppercase text-[#7C4321]">
                  <tr><th className="p-2">Receipt</th><th className="p-2">Order</th><th className="p-2">Method</th><th className="p-2">Amount</th><th className="p-2">Status</th><th className="p-2">Action</th></tr>
                </thead>
                <tbody className="divide-y divide-[#E9B949]/15">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="p-2 font-mono text-xs">{p.receipt_number}</td>
                      <td className="p-2 font-semibold">{p.order_number}</td>
                      <td className="p-2 uppercase">{p.method}</td>
                      <td className="p-2 font-bold">{formatINR(p.amount)}</td>
                      <td className="p-2 uppercase text-xs font-bold text-emerald-700">{p.status}</td>
                      <td className="p-2"><button onClick={() => openReceipt(p.order_id)} className="text-xs font-bold text-[#D9580E] hover:underline">View Receipt</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {wishlist.map((p) => (
                <div key={p.id} className="card-bakery overflow-hidden">
                  <img src={p.image_url || '/images/hero-bakery.jpg'} alt={p.name} className="h-36 w-full object-cover" />
                  <div className="p-3">
                    <div className="font-bold text-[#31180B]">{p.name}</div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-extrabold">{formatINR(p.discount_price ?? p.price)}</span>
                      <button onClick={() => addItem(p, 1)} className="btn-primary py-1 px-3 text-xs">Add</button>
                    </div>
                  </div>
                </div>
              ))}
              {!wishlist.length && <p className="text-sm text-[#7C4321]">No saved favourites yet. Tap the heart on any item!</p>}
            </div>
          )}

          {tab === 'loyalty' && (
            <div className="card-bakery p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl font-extrabold text-[#31180B]">{loyalty.balance} Points Available</h3>
                  <p className="text-xs text-[#7C4321]">Worth {formatINR(Math.floor(loyalty.balance * 0.5))} instant discount at checkout.</p>
                </div>
                <Link to="/offers" className="btn-gold">View Offers</Link>
              </div>
              <div className="mt-4 divide-y divide-[#E9B949]/20 text-sm">
                {(loyalty.history || []).map((h) => (
                  <div key={h.id} className="flex justify-between py-2.5">
                    <div><div className="font-semibold">{h.description}</div><div className="text-xs text-[#7C4321]">{formatDate(h.created_at)}</div></div>
                    <span className={`font-extrabold ${h.points >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{h.points >= 0 ? `+${h.points}` : h.points} pts</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="card-bakery p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-[#31180B]">Notifications & Updates</h3>
                <button onClick={markAllRead} className="text-xs font-bold text-[#D9580E] hover:underline">Mark all read</button>
              </div>
              <div className="space-y-2.5">
                {notifications.map((n) => (
                  <div key={n.id} className={`rounded-xl border p-3.5 text-sm ${n.is_read ? 'border-[#E9B949]/20 bg-white' : 'border-[#F37021]/40 bg-[#FFF3E1]'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#31180B]">{n.title}</span>
                      <span className="rounded bg-[#31180B] px-1.5 py-0.5 text-[10px] uppercase text-[#F6D57A]">{n.channel}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#5C3016]">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'addresses' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-3">
                {addresses.map((a) => (
                  <div key={a.id} className="card-bakery flex items-start justify-between p-4">
                    <div>
                      <div className="font-bold text-[#31180B]">{a.label} {a.is_default && <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] text-emerald-700">Default</span>}</div>
                      <p className="mt-1 text-xs text-[#5C3016]">{a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city} - {a.pincode}</p>
                    </div>
                    <button onClick={() => removeAddress(a.id)} className="text-rose-500 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
              <form onSubmit={addAddress} className="card-bakery space-y-3 p-5">
                <h3 className="font-display text-lg font-bold text-[#31180B]">Add New Address</h3>
                <input value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} placeholder="Label (Home/Work)" className="input-bakery" required />
                <input value={addrForm.line1} onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })} placeholder="Flat / House / Street" className="input-bakery" required />
                <input value={addrForm.line2} onChange={(e) => setAddrForm({ ...addrForm, line2: e.target.value })} placeholder="Area / Landmark" className="input-bakery" />
                <div className="grid grid-cols-2 gap-2">
                  <input value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} placeholder="City" className="input-bakery" required />
                  <input value={addrForm.pincode} onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })} placeholder="Pincode" className="input-bakery" required />
                </div>
                <button type="submit" className="btn-primary w-full"><Plus className="h-4 w-4" /> Save Address</button>
              </form>
            </div>
          )}

          {tab === 'feedback' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <form onSubmit={submitFeedback} className="card-bakery space-y-3 p-5">
                <h3 className="font-display text-lg font-bold text-[#31180B]">Submit Delivery & Order Feedback</h3>
                <StarRating value={feedbackForm.rating} interactive onChange={(v) => setFeedbackForm({ ...feedbackForm, rating: v })} size="md" />
                <select value={feedbackForm.order_id} onChange={(e) => setFeedbackForm({ ...feedbackForm, order_id: e.target.value })} className="input-bakery">
                  <option value="">Select Order (optional)</option>
                  {orders.map((o) => <option key={o.id} value={o.id}>{o.order_number}</option>)}
                </select>
                <textarea rows={3} value={feedbackForm.message} onChange={(e) => setFeedbackForm({ ...feedbackForm, message: e.target.value })} placeholder="How was delivery speed & freshness?" className="input-bakery" required />
                <button type="submit" className="btn-primary">Submit Feedback</button>
              </form>

              <div className="space-y-4">
                <form onSubmit={submitComplaint} className="card-bakery space-y-3 p-5">
                  <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#31180B]">
                    <MessageSquareWarning className="h-5 w-5 text-[#F37021]" /> Raise Support Complaint
                  </h3>
                  <input value={complaintForm.subject} onChange={(e) => setComplaintForm({ ...complaintForm, subject: e.target.value })} placeholder="Subject" className="input-bakery" required />
                  <textarea rows={2} value={complaintForm.description} onChange={(e) => setComplaintForm({ ...complaintForm, description: e.target.value })} placeholder="Describe your issue..." className="input-bakery" required />
                  <button type="submit" className="btn-secondary">Submit Ticket</button>
                </form>
                {complaints.map((c) => (
                  <div key={c.id} className="card-bakery p-3.5 text-xs">
                    <div className="flex justify-between font-bold"><span>{c.subject}</span><span className="uppercase text-[#D9580E]">{c.status}</span></div>
                    <p className="mt-1 text-[#5C3016]">{c.description}</p>
                    {c.admin_response && <p className="mt-2 rounded bg-emerald-50 p-2 text-emerald-800"><strong>Admin Reply:</strong> {c.admin_response}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'profile' && (
            <form onSubmit={saveProfile} className="card-bakery max-w-xl space-y-4 p-6">
              <h3 className="font-display text-xl font-bold text-[#31180B]">Manage Personal Information</h3>
              <input value={profileForm.full_name} onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })} placeholder="Full Name" className="input-bakery" />
              <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="Phone" className="input-bakery" />
              <div>
                <label className="mb-1 block text-xs font-bold text-[#7C4321]">Date of Birth (for Birthday Rewards)</label>
                <input type="date" value={profileForm.date_of_birth || ''} onChange={(e) => setProfileForm({ ...profileForm, date_of_birth: e.target.value })} className="input-bakery" />
              </div>
              <button type="submit" className="btn-primary">Save Changes</button>
            </form>
          )}
        </>
      )}

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}
