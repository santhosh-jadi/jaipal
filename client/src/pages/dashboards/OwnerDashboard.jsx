import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  UtensilsCrossed,
  Boxes,
  Cake,
  Users,
  Bike,
  Plus,
  Trash2,
  Edit3,
  AlertTriangle,
  IndianRupee,
  ShoppingBag,
  TrendingUp,
  LogOut,
  Upload,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatDateTime, formatINR } from '../../utils/format';
import { StatCard, StatusBadge, LoadingSpinner } from '../../components/UI';

const ORDER_FLOW = ['order_placed', 'order_accepted', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled'];

export function OwnerDashboard() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [inventory, setInventory] = useState({ logs: [], lowStock: [] });
  const [cakeBookings, setCakeBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editingProd, setEditingProd] = useState(null);
  const [prodForm, setProdForm] = useState({
    name: '', category_id: '', price: '', discount_price: '', stock_qty: 30, time_slot: 'evening', unit: 'piece',
    description: '', image_url: '/images/celebration-cake.jpg', is_today_special: false, is_bestseller: false, is_trending: false, expiry_date: '',
  });
  const [catForm, setCatForm] = useState({ name: '', time_slot: 'morning', start_time: '06:00', end_time: '11:30', description: '' });
  const [restockForm, setRestockForm] = useState({ product_id: '', change_qty: 20, reason: 'Fresh morning bake', batch_code: '' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [an, ord, prod, cat, inv, cb, cus, rid] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/orders'),
        api.get('/catalog/products?includeUnavailable=true'),
        api.get('/catalog/categories'),
        api.get('/admin/inventory'),
        api.get('/cake-bookings'),
        api.get('/admin/users?role=customer'),
        api.get('/delivery/personnel'),
      ]);
      setAnalytics(an);
      setOrders(ord.orders || []);
      setProducts(prod.products || []);
      setCategories(cat.categories || []);
      setInventory(inv);
      setCakeBookings(cb.bookings || []);
      setCustomers(cus.users || []);
      setRiders(rid.personnel || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const updateOrderStatus = async (id, status) => {
    await api.patch(`/orders/${id}/status`, { status });
    toast.success(`Order updated to ${status.replace(/_/g, ' ')}`);
    loadAll();
  };

  const assignRider = async (orderId) => {
    try {
      await api.post(`/delivery/assign/${orderId}`, {});
      toast.success('Nearest available rider assigned!');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const uploadProductImg = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await api.uploadImage(file);
      setProdForm((f) => ({ ...f, image_url: res.url }));
      toast.success('Image uploaded!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    try {
      if (editingProd) {
        await api.put(`/catalog/products/${editingProd}`, prodForm);
        toast.success('Product updated!');
      } else {
        await api.post('/catalog/products', prodForm);
        toast.success('New product added!');
      }
      setEditingProd(null);
      setProdForm({
        name: '', category_id: '', price: '', discount_price: '', stock_qty: 30, time_slot: 'evening', unit: 'piece',
        description: '', image_url: '/images/celebration-cake.jpg', is_today_special: false, is_bestseller: false, is_trending: false, expiry_date: '',
      });
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteProduct = async (id) => {
    await api.del(`/catalog/products/${id}`);
    toast.success('Product removed.');
    loadAll();
  };

  const saveCategory = async (e) => {
    e.preventDefault();
    await api.post('/catalog/categories', catForm);
    setCatForm({ name: '', time_slot: 'morning', start_time: '06:00', end_time: '11:30', description: '' });
    toast.success('Category added!');
    loadAll();
  };

  const adjustInventory = async (e) => {
    e.preventDefault();
    await api.post('/admin/inventory/adjust', restockForm);
    toast.success('Stock updated!');
    setRestockForm({ product_id: '', change_qty: 20, reason: 'Fresh morning bake', batch_code: '' });
    loadAll();
  };

  const updateCakeStatus = async (id, status) => {
    await api.patch(`/cake-bookings/${id}/status`, { status });
    toast.success('Cake booking updated!');
    loadAll();
  };

  const s = analytics?.summary || {};
  const tabs = [
    { id: 'overview', label: 'Analytics & KPIs', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'products', label: 'Products & Prices', icon: UtensilsCrossed },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'cakes', label: 'Cake Bookings', icon: Cake },
    { id: 'people', label: 'Customers & Riders', icon: Users },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#31180B] via-[#5C3016] to-[#D9580E] p-6 text-[#FFF8EE]">
        <div>
          <span className="badge-pill bg-[#E9B949] text-[#31180B]">BAKERY OWNER DASHBOARD</span>
          <h1 className="mt-2 font-display text-3xl font-extrabold">SHIVAM BAKERY Management</h1>
          <p className="text-xs text-[#FCEFD9]/85">Welcome, {user?.full_name} • Database: {analytics?.dbMode?.toUpperCase() || 'ACTIVE'}</p>
        </div>
        <button onClick={() => { logout(); navigate('/'); }} className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2 text-sm font-bold text-white hover:bg-white/25">
          <LogOut className="h-4 w-4" /> Logout
        </button>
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
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard title="Today's Revenue" value={formatINR(s.todayRevenue)} subtitle={`${s.todayOrders} orders today`} icon={IndianRupee} accent="orange" />
                <StatCard title="Monthly Revenue" value={formatINR(s.monthlyRevenue)} subtitle={`Avg order ${formatINR(s.avgOrderValue)}`} icon={TrendingUp} accent="gold" />
                <StatCard title="Total Orders" value={s.totalOrders} subtitle={`${s.pendingOrders} pending • ${s.completedOrders} done • ${s.cancelledOrders} cancelled`} icon={ShoppingBag} accent="cocoa" />
                <StatCard title="Low Stock Alerts" value={s.lowStockCount} subtitle={`${s.outOfStockCount} out of stock`} icon={AlertTriangle} accent="rose" />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="card-bakery p-5">
                  <h3 className="mb-4 font-display text-lg font-bold text-[#31180B]">Daily Sales (Last 14 Days)</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics?.charts?.dailySales || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E9B94933" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v) => formatINR(v)} />
                        <Area type="monotone" dataKey="revenue" stroke="#F37021" fill="#F3702133" strokeWidth={2.5} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="card-bakery p-5">
                  <h3 className="mb-4 font-display text-lg font-bold text-[#31180B]">Best-Selling Products (Revenue)</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={(analytics?.charts?.topProducts || []).slice(0, 6)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E9B94933" />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(0, 12)} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v) => formatINR(v)} />
                        <Bar dataKey="revenue" fill="#452310" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {analytics?.lowStock?.length > 0 && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
                  <h3 className="flex items-center gap-2 font-bold text-amber-900"><AlertTriangle className="h-5 w-5" /> Low-Stock Alerts ({analytics.lowStock.length})</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {analytics.lowStock.map((p) => (
                      <span key={p.id} className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-rose-700 shadow-sm">
                        {p.name}: {p.stock_qty} left
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="card-bakery flex flex-wrap items-center justify-between gap-4 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-lg font-extrabold text-[#31180B]">{o.order_number}</span>
                      <StatusBadge status={o.status} />
                    </div>
                    <div className="mt-1 text-xs text-[#7C4321]">
                      {o.customer?.full_name} • {formatINR(o.total_amount)} ({o.payment_method.toUpperCase()} / {o.payment_status}) • {formatDateTime(o.created_at)}
                    </div>
                    <div className="text-xs text-[#5C3016]">{o.items?.map((i) => `${i.quantity}× ${i.product_name}`).join(', ')}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select value={o.status} onChange={(e) => updateOrderStatus(o.id, e.target.value)} className="input-bakery w-auto py-1.5 text-xs font-bold">
                      {ORDER_FLOW.map((st) => <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>)}
                    </select>
                    {o.fulfillment_type === 'delivery' && !o.assignment && (
                      <button onClick={() => assignRider(o.id)} className="btn-gold py-1.5 text-xs"><Bike className="h-3.5 w-3.5" /> Auto-Assign</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'products' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <form onSubmit={saveProduct} className="card-bakery space-y-3 p-5">
                  <h3 className="font-display text-xl font-bold text-[#31180B]">{editingProd ? 'Edit Product' : 'Add New Product'}</h3>
                  <input value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} placeholder="Product Name" className="input-bakery" required />
                  <div className="grid grid-cols-2 gap-2">
                    <select value={prodForm.category_id} onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })} className="input-bakery">
                      <option value="">Category</option>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <select value={prodForm.time_slot} onChange={(e) => setProdForm({ ...prodForm, time_slot: e.target.value })} className="input-bakery">
                      <option value="morning">Morning – Breakfast</option>
                      <option value="afternoon">Afternoon – Fast Food</option>
                      <option value="evening">Evening – Snacks</option>
                      <option value="all_day">All Day</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input type="number" value={prodForm.price} onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })} placeholder="Price ₹" className="input-bakery" required />
                    <input type="number" value={prodForm.discount_price} onChange={(e) => setProdForm({ ...prodForm, discount_price: e.target.value })} placeholder="Offer ₹" className="input-bakery" />
                    <input type="number" value={prodForm.stock_qty} onChange={(e) => setProdForm({ ...prodForm, stock_qty: e.target.value })} placeholder="Stock" className="input-bakery" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input value={prodForm.unit} onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })} placeholder="Unit (plate/piece)" className="input-bakery" />
                    <input type="date" value={prodForm.expiry_date} onChange={(e) => setProdForm({ ...prodForm, expiry_date: e.target.value })} className="input-bakery" />
                  </div>
                  <textarea rows={2} value={prodForm.description} onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })} placeholder="Product description" className="input-bakery" />
                  <div className="flex items-center gap-2">
                    <input value={prodForm.image_url} onChange={(e) => setProdForm({ ...prodForm, image_url: e.target.value })} placeholder="Image URL" className="input-bakery flex-1" />
                    <label className="btn-secondary cursor-pointer py-2 px-3 text-xs"><Upload className="h-4 w-4" /><input type="file" accept="image/*" onChange={uploadProductImg} className="hidden" /></label>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs font-semibold">
                    <label><input type="checkbox" checked={prodForm.is_today_special} onChange={(e) => setProdForm({ ...prodForm, is_today_special: e.target.checked })} /> Special</label>
                    <label><input type="checkbox" checked={prodForm.is_bestseller} onChange={(e) => setProdForm({ ...prodForm, is_bestseller: e.target.checked })} /> Bestseller</label>
                    <label><input type="checkbox" checked={prodForm.is_trending} onChange={(e) => setProdForm({ ...prodForm, is_trending: e.target.checked })} /> Trending</label>
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="btn-primary flex-1"><Plus className="h-4 w-4" /> {editingProd ? 'Update' : 'Add Product'}</button>
                    {editingProd && <button type="button" onClick={() => setEditingProd(null)} className="btn-secondary">Cancel</button>}
                  </div>
                </form>

                <form onSubmit={saveCategory} className="card-bakery space-y-2.5 p-5">
                  <h3 className="font-display text-lg font-bold text-[#31180B]">Add Category / Time Slot</h3>
                  <input value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} placeholder="Category Name" className="input-bakery" required />
                  <div className="grid grid-cols-3 gap-2">
                    <select value={catForm.time_slot} onChange={(e) => setCatForm({ ...catForm, time_slot: e.target.value })} className="input-bakery"><option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="evening">Evening</option></select>
                    <input value={catForm.start_time} onChange={(e) => setCatForm({ ...catForm, start_time: e.target.value })} className="input-bakery" />
                    <input value={catForm.end_time} onChange={(e) => setCatForm({ ...catForm, end_time: e.target.value })} className="input-bakery" />
                  </div>
                  <button type="submit" className="btn-secondary w-full text-xs">Save Category</button>
                </form>
              </div>

              <div className="card-bakery overflow-x-auto p-4 lg:col-span-7">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E9B949]/30 uppercase text-[#7C4321]">
                    <tr><th className="p-2">Product</th><th className="p-2">Slot</th><th className="p-2">Price</th><th className="p-2">Stock</th><th className="p-2">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9B949]/15">
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td className="p-2 font-bold text-[#31180B]">{p.name}</td>
                        <td className="p-2 capitalize">{p.time_slot}</td>
                        <td className="p-2 font-semibold">{formatINR(p.discount_price ?? p.price)}</td>
                        <td className={`p-2 font-bold ${p.stock_qty <= p.low_stock_threshold ? 'text-rose-600' : 'text-emerald-700'}`}>{p.stock_qty}</td>
                        <td className="flex gap-1 p-2">
                          <button onClick={() => { setEditingProd(p.id); setProdForm({ ...p, discount_price: p.discount_price ?? '', expiry_date: p.expiry_date || '' }); }} className="rounded p-1 hover:bg-[#FCEFD9]"><Edit3 className="h-4 w-4 text-[#452310]" /></button>
                          <button onClick={() => deleteProduct(p.id)} className="rounded p-1 hover:bg-rose-50"><Trash2 className="h-4 w-4 text-rose-600" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'inventory' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form onSubmit={adjustInventory} className="card-bakery space-y-3 p-5 lg:col-span-4">
                <h3 className="font-display text-xl font-bold text-[#31180B]">Update Stock</h3>
                <select value={restockForm.product_id} onChange={(e) => setRestockForm({ ...restockForm, product_id: e.target.value })} className="input-bakery" required>
                  <option value="">Select Product</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.stock_qty} left)</option>)}
                </select>
                <input type="number" value={restockForm.change_qty} onChange={(e) => setRestockForm({ ...restockForm, change_qty: e.target.value })} placeholder="Change (+/-)" className="input-bakery" required />
                <input value={restockForm.batch_code} onChange={(e) => setRestockForm({ ...restockForm, batch_code: e.target.value })} placeholder="Batch code" className="input-bakery" />
                <input value={restockForm.reason} onChange={(e) => setRestockForm({ ...restockForm, reason: e.target.value })} placeholder="Reason" className="input-bakery" />
                <button type="submit" className="btn-primary w-full">Apply Adjustment</button>
              </form>
              <div className="card-bakery overflow-x-auto p-4 lg:col-span-8">
                <h3 className="mb-3 font-display text-lg font-bold text-[#31180B]">Daily Stock History</h3>
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E9B949]/30 uppercase text-[#7C4321]">
                    <tr><th className="p-2">Product</th><th className="p-2">Change</th><th className="p-2">After</th><th className="p-2">Reason</th><th className="p-2">Date</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9B949]/15">
                    {(inventory.logs || []).map((l) => (
                      <tr key={l.id}>
                        <td className="p-2 font-bold">{l.product_name}</td>
                        <td className={`p-2 font-bold ${l.change_qty >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{l.change_qty >= 0 ? `+${l.change_qty}` : l.change_qty}</td>
                        <td className="p-2">{l.stock_after}</td>
                        <td className="p-2">{l.reason}</td>
                        <td className="p-2 text-[#7C4321]">{formatDate(l.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'cakes' && (
            <div className="grid gap-4 md:grid-cols-2">
              {cakeBookings.map((b) => (
                <div key={b.id} className="card-bakery p-5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-extrabold text-[#31180B]">{b.booking_number}</span>
                    <select value={b.status} onChange={(e) => updateCakeStatus(b.id, e.target.value)} className="input-bakery w-auto py-1 text-xs font-bold">
                      {['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'].map((st) => <option key={st}>{st}</option>)}
                    </select>
                  </div>
                  <div className="mt-2 font-semibold">{b.weight_kg}kg {b.flavour} • {b.design_style}</div>
                  <div className="text-xs text-[#7C4321]">{b.occasion} • {b.is_eggless ? 'Eggless' : 'Regular'} • For {formatDate(b.delivery_date)}, {b.delivery_time}</div>
                  <div className="mt-1 text-xs italic text-[#5C3016]">&ldquo;{b.custom_message}&rdquo;</div>
                  <div className="mt-2 text-xs font-bold text-[#D9580E]">Estimated: {formatINR(b.estimated_price)} • Customer: {b.customer?.name}</div>
                </div>
              ))}
            </div>
          )}

          {tab === 'people' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card-bakery p-5">
                <h3 className="mb-3 font-display text-lg font-bold text-[#31180B]">Customers ({customers.length})</h3>
                <div className="divide-y divide-[#E9B949]/20 text-xs">
                  {customers.map((c) => (
                    <div key={c.id} className="flex items-center justify-between py-2.5">
                      <div><div className="font-bold text-[#31180B]">{c.full_name}</div><div className="text-[#7C4321]">{c.email} • {c.phone}</div></div>
                      <span className="rounded bg-[#FCEFD9] px-2 py-0.5 font-bold text-[#B07D16]">{c.loyalty_points} pts</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card-bakery p-5">
                <h3 className="mb-3 font-display text-lg font-bold text-[#31180B]">Delivery Personnel ({riders.length})</h3>
                <div className="divide-y divide-[#E9B949]/20 text-xs">
                  {riders.map((r) => (
                    <div key={r.id} className="flex items-center justify-between py-2.5">
                      <div><div className="font-bold text-[#31180B]">{r.user?.full_name} ({r.zone})</div><div className="text-[#7C4321]">{r.vehicle_type} • {r.vehicle_number}</div></div>
                      <span className={`rounded-full px-2.5 py-0.5 font-bold ${r.is_online ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-200 text-stone-600'}`}>{r.is_online ? 'Online' : 'Offline'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
