import { useEffect, useState } from 'react';
import {
  BarChart3,
  Users,
  Tag,
  MessageSquareWarning,
  Shield,
  Download,
  LogOut,
  Plus,
  Trash2,
  EyeOff,
  CreditCard,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { api, getStoredToken } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatINR } from '../../utils/format';
import { StatCard, LoadingSpinner } from '../../components/UI';

const COLORS = ['#F37021', '#E9B949', '#452310', '#16A34A'];

export function AdminDashboard() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [payments, setPayments] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [couponForm, setCouponForm] = useState({ code: '', title: '', discount_type: 'percent', discount_value: 20, min_order_amount: 199 });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [an, u, cp, pay, rv, cmp, lg] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/users'),
        api.get('/engagement/coupons'),
        api.get('/payments'),
        api.get('/engagement/reviews?includeHidden=true'),
        api.get('/engagement/complaints'),
        api.get('/admin/activity-logs'),
      ]);
      setAnalytics(an);
      setUsers(u.users || []);
      setCoupons(cp.coupons || []);
      setPayments(pay.payments || []);
      setReviews(rv.reviews || []);
      setComplaints(cmp.complaints || []);
      setLogs(lg.logs || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleUserActive = async (id, nextActive) => {
    await api.patch(`/admin/users/${id}/status`, { is_active: nextActive });
    toast.success(`Account ${nextActive ? 'activated' : 'deactivated'}.`);
    loadAll();
  };

  const addCoupon = async (e) => {
    e.preventDefault();
    await api.post('/engagement/coupons', couponForm);
    setCouponForm({ code: '', title: '', discount_type: 'percent', discount_value: 20, min_order_amount: 199 });
    toast.success('Coupon created!');
    loadAll();
  };

  const deleteCoupon = async (id) => {
    await api.del(`/engagement/coupons/${id}`);
    toast.success('Coupon removed.');
    loadAll();
  };

  const hideReview = async (id, is_hidden) => {
    await api.patch(`/engagement/reviews/${id}/moderate`, { is_hidden });
    toast.success(is_hidden ? 'Review hidden.' : 'Review restored.');
    loadAll();
  };

  const resolveComplaint = async (id, reply) => {
    await api.patch(`/engagement/complaints/${id}`, { status: 'resolved', admin_response: reply || 'Resolved by SHIVAM BAKERY Admin team.' });
    toast.success('Complaint resolved!');
    loadAll();
  };

  const downloadBackup = async () => {
    const token = getStoredToken();
    const res = await fetch('/api/admin/backup', { headers: { Authorization: `Bearer ${token}` } });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shivam-bakery-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    toast.success('Database backup exported!');
  };

  const s = analytics?.summary || {};
  const tabs = [
    { id: 'analytics', label: 'Advanced Analytics', icon: BarChart3 },
    { id: 'users', label: 'Users & Roles', icon: Users },
    { id: 'coupons', label: 'Offers & Coupons', icon: Tag },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'moderation', label: 'Reviews & Complaints', icon: MessageSquareWarning },
    { id: 'logs', label: 'Activity Logs', icon: Activity },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#31180B] p-6 text-[#FFF8EE]">
        <div>
          <span className="badge-pill bg-[#F37021] text-white"><Shield className="h-3 w-3" /> ADMIN CONTROL PANEL</span>
          <h1 className="mt-2 font-display text-3xl font-extrabold">SHIVAM BAKERY Admin Suite</h1>
          <p className="text-xs text-[#FCEFD9]/80">{user?.email} • Full Platform Governance • DB: {analytics?.dbMode?.toUpperCase()}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={downloadBackup} className="btn-gold py-2 text-xs"><Download className="h-4 w-4" /> Backup DB</button>
          <button onClick={() => { logout(); navigate('/'); }} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-bold text-white hover:bg-white/20">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#E9B949]/30 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} onClick={() => setTab(t.id)} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${tab === t.id ? 'bg-[#31180B] text-[#F6D57A]' : 'bg-white text-[#452310] hover:bg-[#FCEFD9]'}`}>
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          {tab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard title="Yearly Projected" value={formatINR(s.yearlyRevenue)} icon={BarChart3} accent="gold" />
                <StatCard title="Total Customers" value={s.totalCustomers} icon={Users} accent="orange" />
                <StatCard title="Open Complaints" value={s.openComplaints} icon={MessageSquareWarning} accent="rose" />
                <StatCard title="Cake Bookings" value={s.cakeBookingsCount} icon={Shield} accent="emerald" />
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="card-bakery p-5">
                  <h3 className="mb-3 font-display text-lg font-bold text-[#31180B]">Monthly Revenue Trend</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={analytics?.charts?.monthlyRevenue || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E9B94933" />
                        <XAxis dataKey="month" /><YAxis /><Tooltip formatter={(v) => formatINR(v)} />
                        <Line type="monotone" dataKey="revenue" stroke="#F37021" strokeWidth={3} dot={{ fill: '#31180B' }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="card-bakery p-5">
                  <h3 className="mb-3 font-display text-lg font-bold text-[#31180B]">Peak Ordering Hours</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics?.charts?.peakHours || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E9B94933" />
                        <XAxis dataKey="hour" tick={{ fontSize: 10 }} /><YAxis /><Tooltip />
                        <Bar dataKey="orders" fill="#E9B949" radius={[5, 5, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="card-bakery p-5">
                  <h3 className="mb-3 font-display text-lg font-bold text-[#31180B]">Payment Method Split</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={analytics?.charts?.paymentBreakdown || []} dataKey="amount" nameKey="method" outerRadius={90} label>
                          {(analytics?.charts?.paymentBreakdown || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v) => formatINR(v)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="card-bakery p-5">
                  <h3 className="mb-3 font-display text-lg font-bold text-[#31180B]">Delivery Performance</h3>
                  <div className="space-y-3">
                    {(analytics?.deliveryPerformance || []).map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded-xl bg-[#FFF8EE] p-3 text-xs">
                        <div><div className="font-bold text-[#31180B]">{r.name} ({r.zone})</div><div className="text-[#7C4321]">⭐ {r.rating} • {r.totalDeliveries} deliveries</div></div>
                        <span className="font-bold text-emerald-700">{r.activeCount} active</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="card-bakery overflow-x-auto p-4">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E9B949]/30 uppercase text-[#7C4321]">
                  <tr><th className="p-2">Name</th><th className="p-2">Email</th><th className="p-2">Role</th><th className="p-2">Status</th><th className="p-2">Action</th></tr>
                </thead>
                <tbody className="divide-y divide-[#E9B949]/15">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="p-2 font-bold">{u.full_name}</td>
                      <td className="p-2">{u.email}</td>
                      <td className="p-2 uppercase font-bold text-[#D9580E]">{u.role}</td>
                      <td className="p-2">{u.is_active ? <span className="text-emerald-700 font-bold">Active</span> : <span className="text-rose-600 font-bold">Deactivated</span>}</td>
                      <td className="p-2">
                        {u.id !== user.id && (
                          <button onClick={() => toggleUserActive(u.id, !u.is_active)} className="rounded bg-[#FCEFD9] px-2.5 py-1 font-bold text-[#31180B] hover:bg-[#E9B949]">
                            {u.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'coupons' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form onSubmit={addCoupon} className="card-bakery space-y-3 p-5 lg:col-span-4">
                <h3 className="font-display text-lg font-bold text-[#31180B]">Create Coupon</h3>
                <input value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} placeholder="Code (e.g., FESTIVE25)" className="input-bakery font-mono uppercase" required />
                <input value={couponForm.title} onChange={(e) => setCouponForm({ ...couponForm, title: e.target.value })} placeholder="Title" className="input-bakery" required />
                <div className="grid grid-cols-2 gap-2">
                  <select value={couponForm.discount_type} onChange={(e) => setCouponForm({ ...couponForm, discount_type: e.target.value })} className="input-bakery"><option value="percent">Percent %</option><option value="flat">Flat ₹</option><option value="bogo">BOGO</option></select>
                  <input type="number" value={couponForm.discount_value} onChange={(e) => setCouponForm({ ...couponForm, discount_value: e.target.value })} placeholder="Value" className="input-bakery" required />
                </div>
                <input type="number" value={couponForm.min_order_amount} onChange={(e) => setCouponForm({ ...couponForm, min_order_amount: e.target.value })} placeholder="Min Order ₹" className="input-bakery" />
                <button type="submit" className="btn-primary w-full"><Plus className="h-4 w-4" /> Create Coupon</button>
              </form>
              <div className="card-bakery overflow-x-auto p-4 lg:col-span-8">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E9B949]/30 uppercase text-[#7C4321]"><tr><th className="p-2">Code</th><th className="p-2">Title</th><th className="p-2">Value</th><th className="p-2">Used</th><th className="p-2">Delete</th></tr></thead>
                  <tbody className="divide-y divide-[#E9B949]/15">
                    {coupons.map((c) => (
                      <tr key={c.id}>
                        <td className="p-2 font-mono font-bold text-[#31180B]">{c.code}</td>
                        <td className="p-2">{c.title}</td>
                        <td className="p-2 font-bold">{c.discount_type === 'percent' ? `${c.discount_value}%` : `₹${c.discount_value}`}</td>
                        <td className="p-2">{c.used_count}</td>
                        <td className="p-2"><button onClick={() => deleteCoupon(c.id)} className="text-rose-600"><Trash2 className="h-4 w-4" /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'payments' && (
            <div className="card-bakery overflow-x-auto p-4">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E9B949]/30 uppercase text-[#7C4321]"><tr><th className="p-2">Receipt</th><th className="p-2">Order</th><th className="p-2">Method</th><th className="p-2">Amount</th><th className="p-2">Status</th><th className="p-2">Date</th></tr></thead>
                <tbody className="divide-y divide-[#E9B949]/15">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="p-2 font-mono">{p.receipt_number}</td>
                      <td className="p-2 font-bold">{p.order_number}</td>
                      <td className="p-2 uppercase">{p.method}</td>
                      <td className="p-2 font-bold">{formatINR(p.amount)}</td>
                      <td className="p-2 uppercase font-bold text-emerald-700">{p.status}</td>
                      <td className="p-2 text-[#7C4321]">{formatDateTime(p.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'moderation' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card-bakery p-5">
                <h3 className="mb-3 font-display text-lg font-bold text-[#31180B]">Customer Reviews ({reviews.length})</h3>
                <div className="space-y-2.5 text-xs">
                  {reviews.map((r) => (
                    <div key={r.id} className="flex items-start justify-between gap-2 rounded-xl border border-[#E9B949]/25 p-3">
                      <div>
                        <div className="font-bold">{r.product_name} — {r.rating}★ by {r.user_name}</div>
                        <p className="mt-1 text-[#5C3016]">{r.comment}</p>
                      </div>
                      <button onClick={() => hideReview(r.id, !r.is_hidden)} className="inline-flex items-center gap-1 rounded bg-[#FCEFD9] px-2 py-1 font-bold">
                        <EyeOff className="h-3.5 w-3.5" /> {r.is_hidden ? 'Show' : 'Hide'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card-bakery p-5">
                <h3 className="mb-3 font-display text-lg font-bold text-[#31180B]">Customer Complaints ({complaints.length})</h3>
                <div className="space-y-3 text-xs">
                  {complaints.map((c) => (
                    <div key={c.id} className="rounded-xl border border-[#E9B949]/25 p-3">
                      <div className="flex justify-between font-bold"><span>{c.subject}</span><span className="uppercase text-[#D9580E]">{c.status}</span></div>
                      <p className="mt-1 text-[#5C3016]">{c.description}</p>
                      {c.status !== 'resolved' && (
                        <button onClick={() => resolveComplaint(c.id)} className="btn-primary mt-2 py-1 px-3 text-xs">Mark Resolved</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'logs' && (
            <div className="card-bakery overflow-x-auto p-4">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E9B949]/30 uppercase text-[#7C4321]"><tr><th className="p-2">Action</th><th className="p-2">User</th><th className="p-2">Role</th><th className="p-2">Time</th></tr></thead>
                <tbody className="divide-y divide-[#E9B949]/15">
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="p-2 font-mono font-bold text-[#31180B]">{l.action}</td>
                      <td className="p-2">{l.user_email || 'system'}</td>
                      <td className="p-2 uppercase">{l.role}</td>
                      <td className="p-2 text-[#7C4321]">{formatDateTime(l.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
