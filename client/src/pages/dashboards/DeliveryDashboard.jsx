import { useEffect, useState } from 'react';
import { Bike, MapPin, CheckCircle2, XCircle, KeyRound, Phone, LogOut, Power } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatINR } from '../../utils/format';
import { StatCard, StatusBadge, LoadingSpinner } from '../../components/UI';

export function DeliveryDashboard() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [rider, setRider] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [otpInputs, setOtpInputs] = useState({});
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/delivery/my-assignments');
      setRider(res.rider);
      setAssignments(res.assignments || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleOnline = async () => {
    if (!rider) return;
    const res = await api.patch('/delivery/me/status', { is_online: !rider.is_online, is_available: !rider.is_online });
    setRider(res.rider);
    toast.success(res.rider.is_online ? 'You are now Online!' : 'You are now Offline.');
  };

  const accept = async (id) => {
    await api.post(`/delivery/assignments/${id}/accept`, {});
    toast.success('Assignment accepted!');
    loadData();
  };

  const reject = async (id) => {
    const res = await api.post(`/delivery/assignments/${id}/reject`, { reason: 'Busy with another route' });
    toast.info(res.message);
    loadData();
  };

  const markOut = async (id) => {
    await api.patch(`/delivery/assignments/${id}/status`, { status: 'out_for_delivery' });
    toast.success('Customer notified: Out for Delivery!');
    loadData();
  };

  const verifyOtp = async (id) => {
    const otp = (otpInputs[id] || '').trim();
    if (!otp) return toast.error('Enter the 4-digit OTP from the customer.');
    try {
      const res = await api.post(`/delivery/assignments/${id}/verify-otp`, { otp });
      toast.success(res.message);
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const active = assignments.filter((a) => !['delivered', 'rejected'].includes(a.status));
  const completed = assignments.filter((a) => a.status === 'delivered');

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#31180B] to-[#7C4321] p-6 text-[#FFF8EE]">
        <div>
          <span className="badge-pill bg-[#E9B949] text-[#31180B]">DELIVERY PARTNER PORTAL</span>
          <h1 className="mt-2 font-display text-3xl font-extrabold">{user?.full_name}</h1>
          <p className="text-xs text-[#FCEFD9]/80">{rider?.vehicle_type} • {rider?.vehicle_number} • Zone: {rider?.zone}</p>
        </div>
        <div className="flex gap-2">
          {rider && (
            <button onClick={toggleOnline} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${rider.is_online ? 'bg-emerald-600 text-white' : 'bg-stone-600 text-white'}`}>
              <Power className="h-4 w-4" /> {rider.is_online ? 'Online' : 'Offline'}
            </button>
          )}
          <button onClick={() => { logout(); navigate('/'); }} className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2 text-sm font-bold text-white">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard title="Active Tasks" value={active.length} icon={Bike} accent="orange" />
        <StatCard title="Completed Today" value={completed.length} icon={CheckCircle2} accent="emerald" />
        <StatCard title="Total Deliveries" value={rider?.total_deliveries || 0} icon={MapPin} accent="gold" />
        <StatCard title="Rating" value={`${rider?.rating_avg || 4.8} ★`} icon={KeyRound} accent="cocoa" />
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#31180B]">Assigned Deliveries</h2>
          {assignments.length === 0 ? (
            <div className="card-bakery p-8 text-center text-sm text-[#7C4321]">No deliveries assigned right now. Stay online to receive orders!</div>
          ) : (
            assignments.map((a) => {
              const addr = a.order?.address_snapshot;
              const mapsUrl = addr?.lat && addr?.lng
                ? `https://www.google.com/maps/dir/?api=1&destination=${addr.lat},${addr.lng}&travelmode=driving`
                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr?.line1 || 'Hyderabad')}`;
              return (
                <div key={a.id} className="card-bakery space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-xl font-extrabold text-[#31180B]">{a.order?.order_number}</span>
                      <StatusBadge status={a.status} />
                    </div>
                    <span className="text-sm font-extrabold text-[#D9580E]">
                      {formatINR(a.order?.total_amount)} ({a.order?.payment_method?.toUpperCase()})
                    </span>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-xl bg-[#FFF8EE] p-3 text-xs">
                      <div className="font-bold text-[#31180B]">{a.order?.customer?.full_name}</div>
                      <p className="mt-1 text-[#5C3016]">{addr?.line1}{addr?.line2 ? `, ${addr.line2}` : ''}, {addr?.city} - {addr?.pincode}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <a href={mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#31180B] px-2.5 py-1 font-bold text-[#F6D57A]">
                          <MapPin className="h-3.5 w-3.5" /> Navigate (Google Maps)
                        </a>
                        {a.order?.customer?.phone && (
                          <a href={`tel:${a.order.customer.phone}`} className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 font-bold text-emerald-800">
                            <Phone className="h-3.5 w-3.5" /> Call Customer
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col justify-between gap-2 rounded-xl border border-[#E9B949]/30 bg-white p-3 text-xs">
                      <div className="font-semibold text-[#7C4321]">Distance: {a.distance_km} km • ETA: {a.eta_minutes} mins</div>
                      {a.status === 'assigned' && (
                        <div className="flex gap-2">
                          <button onClick={() => accept(a.id)} className="btn-primary flex-1 py-2 text-xs"><CheckCircle2 className="h-4 w-4" /> Accept</button>
                          <button onClick={() => reject(a.id)} className="btn-secondary flex-1 py-2 text-xs text-rose-600"><XCircle className="h-4 w-4" /> Reject</button>
                        </div>
                      )}
                      {a.status === 'accepted' && (
                        <button onClick={() => markOut(a.id)} className="btn-primary w-full py-2 text-xs">Mark Picked Up & Out for Delivery</button>
                      )}
                      {['picked_up', 'out_for_delivery'].includes(a.status) && (
                        <div className="flex gap-2">
                          <input
                            value={otpInputs[a.id] || ''}
                            onChange={(e) => setOtpInputs({ ...otpInputs, [a.id]: e.target.value })}
                            placeholder="4-digit Customer OTP"
                            maxLength={6}
                            className="input-bakery flex-1 py-1.5 text-center font-mono font-bold"
                          />
                          <button onClick={() => verifyOtp(a.id)} className="btn-primary px-4 py-1.5 text-xs">Verify & Deliver</button>
                        </div>
                      )}
                      {a.status === 'delivered' && (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> Delivered & OTP Verified</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
