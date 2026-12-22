import { useEffect, useState } from 'react';
import { Cake, Upload, Calendar, Clock, CheckCircle2, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatINR, formatDate } from '../utils/format';

export function CakeBookingPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [options, setOptions] = useState({ occasions: [], flavours: [], weights: [0.5, 1, 1.5, 2, 3], designs: [], timeSlots: [] });
  const [myBookings, setMyBookings] = useState([]);
  const [form, setForm] = useState({
    occasion: 'Birthday',
    flavour: 'Belgian Chocolate Truffle',
    weight_kg: 1,
    design_style: 'Golden Drip & Macarons',
    is_eggless: true,
    custom_message: 'Happy Birthday!',
    reference_image_url: '',
    delivery_date: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    delivery_time: '5:00 PM – 7:00 PM',
    fulfillment_type: 'delivery',
    address_text: '',
    contact_phone: '',
    notes: '',
  });
  const [estimatedPrice, setEstimatedPrice] = useState(1410);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/cake-bookings/options').then(setOptions).catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setForm((f) => ({ ...f, contact_phone: f.contact_phone || user.phone || '' }));
      api.get('/cake-bookings').then((r) => setMyBookings(r.bookings || [])).catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    api
      .post('/cake-bookings/estimate', {
        flavour: form.flavour,
        weight_kg: form.weight_kg,
        design_style: form.design_style,
        is_eggless: form.is_eggless,
        fulfillment_type: form.fulfillment_type,
      })
      .then((r) => setEstimatedPrice(r.estimatedPrice))
      .catch(() => {});
  }, [form.flavour, form.weight_kg, form.design_style, form.is_eggless, form.fulfillment_type]);

  const handleUploadRef = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) return toast.info('Please log in first to upload a reference cake image.');
    setUploading(true);
    try {
      const res = await api.uploadImage(file);
      setForm((f) => ({ ...f, reference_image_url: res.url }));
      toast.success('Reference image uploaded!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.info('Please log in to confirm your custom cake booking.');
      return navigate('/login?role=customer');
    }
    setSubmitting(true);
    try {
      const res = await api.post('/cake-bookings', form);
      toast.success(`Cake booking ${res.booking.booking_number} submitted!`);
      setMyBookings((prev) => [res.booking, ...prev]);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8 overflow-hidden rounded-3xl bg-[#31180B] text-[#FFF8EE] shadow-warm">
        <div className="grid items-center md:grid-cols-12">
          <div className="p-8 md:col-span-7">
            <span className="badge-pill bg-[#E9B949] text-[#31180B]">
              <Sparkles className="h-3.5 w-3.5" /> Bespoke Cake Studio
            </span>
            <h1 className="mt-3 font-display text-4xl font-extrabold">Advanced Custom Cake Booking</h1>
            <p className="mt-2 text-sm text-[#FCEFD9]/85">
              Birthday, Anniversary, Wedding or Corporate celebrations — crafted fresh with 100% pure cream,
              optional eggless sponge, edible photo prints, and custom calligraphy messages.
            </p>
          </div>
          <div className="h-52 md:col-span-5 md:h-full">
            <img src="/images/celebration-cake.jpg" alt="Custom cake" className="h-full w-full object-cover" />
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Form */}
        <form onSubmit={handleSubmit} className="card-bakery space-y-5 p-6 lg:col-span-8">
          <h2 className="font-display text-2xl font-extrabold text-[#31180B]">Customise Your Cake</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Occasion</label>
              <select value={form.occasion} onChange={(e) => setForm({ ...form, occasion: e.target.value })} className="input-bakery">
                {(options.occasions || []).map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Cake Flavour</label>
              <select value={form.flavour} onChange={(e) => setForm({ ...form, flavour: e.target.value })} className="input-bakery">
                {(options.flavours || []).map((fl) => (
                  <option key={fl.name} value={fl.name}>{fl.name} ({formatINR(fl.ratePerKg)}/kg)</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold uppercase text-[#7C4321]">Select Weight (kg)</label>
            <div className="flex flex-wrap gap-2">
              {options.weights.map((w) => (
                <button
                  type="button"
                  key={w}
                  onClick={() => setForm({ ...form, weight_kg: w })}
                  className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                    form.weight_kg === w ? 'bg-[#F37021] text-white shadow-glow' : 'border border-[#452310]/15 bg-[#FFF8EE] text-[#452310]'
                  }`}
                >
                  {w} kg
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Design Style</label>
              <select value={form.design_style} onChange={(e) => setForm({ ...form, design_style: e.target.value })} className="input-bakery">
                {(options.designs || []).map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name} {d.addon ? `(+${formatINR(d.addon)})` : '(Included)'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-xs font-bold uppercase text-[#7C4321]">Cake Type</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, is_eggless: true })}
                  className={`rounded-xl border px-3 py-2 text-sm font-bold ${
                    form.is_eggless ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-[#452310]/15 bg-white text-[#7C4321]'
                  }`}
                >
                  100% Eggless
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, is_eggless: false })}
                  className={`rounded-xl border px-3 py-2 text-sm font-bold ${
                    !form.is_eggless ? 'border-[#F37021] bg-[#FFF3E1] text-[#D9580E]' : 'border-[#452310]/15 bg-white text-[#7C4321]'
                  }`}
                >
                  Regular
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Custom Message on Cake</label>
            <input
              value={form.custom_message}
              onChange={(e) => setForm({ ...form, custom_message: e.target.value })}
              placeholder="e.g., Happy 25th Anniversary Mom & Dad!"
              maxLength={80}
              className="input-bakery"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Upload Reference Cake Image (Optional)</label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="btn-secondary cursor-pointer">
                <Upload className="h-4 w-4" /> {uploading ? 'Uploading...' : 'Choose Reference Photo'}
                <input type="file" accept="image/*" onChange={handleUploadRef} className="hidden" />
              </label>
              {form.reference_image_url && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                  <img src={form.reference_image_url} alt="Ref" className="h-8 w-8 rounded object-cover" />
                  Image attached
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 inline-flex items-center gap-1 text-xs font-bold uppercase text-[#7C4321]">
                <Calendar className="h-3.5 w-3.5" /> Date
              </label>
              <input
                type="date"
                value={form.delivery_date}
                onChange={(e) => setForm({ ...form, delivery_date: e.target.value })}
                className="input-bakery"
                required
              />
            </div>
            <div>
              <label className="mb-1 inline-flex items-center gap-1 text-xs font-bold uppercase text-[#7C4321]">
                <Clock className="h-3.5 w-3.5" /> Time Slot
              </label>
              <select value={form.delivery_time} onChange={(e) => setForm({ ...form, delivery_time: e.target.value })} className="input-bakery">
                {(options.timeSlots || []).map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Fulfillment</label>
              <select value={form.fulfillment_type} onChange={(e) => setForm({ ...form, fulfillment_type: e.target.value })} className="input-bakery">
                <option value="delivery">Home Delivery (+₹60)</option>
                <option value="takeaway">Bakery Takeaway (Free)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Contact Phone</label>
              <input value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} placeholder="+91 98765 43210" className="input-bakery" required />
            </div>
            {form.fulfillment_type === 'delivery' && (
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Delivery Address</label>
                <input value={form.address_text} onChange={(e) => setForm({ ...form, address_text: e.target.value })} placeholder="Flat, Street, Area, Landmark" className="input-bakery" required />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Special Notes / Colour Theme</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Less sweet cream, include golden candles, etc." className="input-bakery" />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-base">
            <Cake className="h-5 w-5" /> {submitting ? 'Submitting Booking...' : `Confirm Custom Cake Booking • ${formatINR(estimatedPrice)}`}
          </button>
        </form>

        {/* Live Estimator Card */}
        <div className="space-y-6 lg:col-span-4">
          <div className="card-bakery sticky top-28 bg-gradient-to-br from-[#FFFDF9] to-[#FCEFD9] p-6">
            <span className="badge-pill bg-[#31180B] text-[#F6D57A]">LIVE ESTIMATE</span>
            <h3 className="mt-3 font-display text-2xl font-extrabold text-[#31180B]">{form.flavour}</h3>
            <p className="mt-1 text-xs font-semibold text-[#7C4321]">
              {form.occasion} • {form.weight_kg} kg • {form.is_eggless ? 'Eggless' : 'Regular'}
            </p>
            <div className="mt-4 rounded-2xl bg-white p-4 text-center shadow-inner">
              <div className="text-xs font-bold uppercase text-[#7C4321]">Estimated Price</div>
              <div className="mt-1 font-display text-4xl font-extrabold text-[#D9580E]">{formatINR(estimatedPrice)}</div>
              <div className="mt-1 text-[11px] text-[#7C4321]">Includes frosting, box & knife</div>
            </div>
            <ul className="mt-4 space-y-2 text-xs font-semibold text-[#452310]">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Design: {form.design_style}</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Date: {form.delivery_date}</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Slot: {form.delivery_time}</li>
              {form.custom_message && (
                <li className="rounded-xl bg-white/80 p-2.5 italic text-[#5C3016]">&ldquo;{form.custom_message}&rdquo;</li>
              )}
            </ul>
          </div>

          {myBookings.length > 0 && (
            <div className="card-bakery p-5">
              <h3 className="font-display text-lg font-bold text-[#31180B]">Your Recent Cake Bookings</h3>
              <div className="mt-3 space-y-2.5">
                {myBookings.slice(0, 4).map((b) => (
                  <div key={b.id} className="rounded-xl border border-[#E9B949]/30 bg-[#FFF8EE] p-3 text-xs">
                    <div className="flex items-center justify-between font-bold text-[#31180B]">
                      <span>{b.booking_number}</span>
                      <span className="rounded-full bg-[#31180B] px-2 py-0.5 text-[10px] uppercase text-[#F6D57A]">{b.status}</span>
                    </div>
                    <div className="mt-1 text-[#5C3016]">{b.weight_kg}kg {b.flavour}</div>
                    <div className="mt-0.5 text-[#7C4321]">{formatDate(b.delivery_date)} • {formatINR(b.estimated_price)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
