import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock, MessageCircle, Send } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const PAGES = {
  about: {
    title: 'About SHIVAM BAKERY',
    subtitle: 'Handcrafting warmth, tradition & celebration since 2012',
    body: [
      'SHIVAM BAKERY began as a small family-run neighborhood oven in Jubilee Hills, Hyderabad with one promise: serve every morning breakfast, afternoon bite, and evening celebration cake freshly prepared using pure desi ghee, authentic spices, and real cream.',
      'Today our kitchen operates seamlessly across three curated time slots — Morning South Indian Breakfast, Afternoon Fast Food, and Evening Snacks & Artisan Cakes — supported by our own lightning-fast delivery fleet and digital QR ordering.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'How SHIVAM BAKERY protects your personal data',
    body: [
      'We collect only the information needed to fulfill your bakery orders, customize cakes, track deliveries, send order/WhatsApp notifications, and award loyalty points.',
      'All passwords are encrypted using bcrypt hashing, API routes enforce role-based access control, and payment details are verified securely via Razorpay/UPI providers without storing raw card numbers.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'Guidelines for ordering from SHIVAM BAKERY',
    body: [
      'Prices include applicable GST at checkout. Custom cake bookings require accurate occasion details and at least 24 hours advance notice for fondant or multi-tier sculptures.',
      'Orders can be cancelled before preparation begins. Delivery OTP verification ensures every parcel reaches the right customer safely.',
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    subtitle: 'Transparent and fair order cancellations',
    body: [
      'Orders cancelled while in "Order Placed" or "Order Accepted" status receive a 100% refund to the original payment source within 3–5 business days.',
      'For quality concerns, damaged celebration cakes, or delayed deliveries, contact our Customer Support or file a complaint from your Customer Dashboard within 24 hours.',
    ],
  },
};

export function InfoPages() {
  const { page = 'about' } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [sending, setSending] = useState(false);

  const submitSupport = async (e) => {
    e.preventDefault();
    if (!user) return toast.info('Please log in to submit a support ticket.');
    setSending(true);
    try {
      await api.post('/engagement/complaints', { subject, description });
      toast.success('Support message received! Our team will reply shortly.');
      setSubject('');
      setDescription('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  if (page === 'contact' || page === 'location' || page === 'hours' || page === 'support') {
    return (
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
        <div className="rounded-3xl bg-[#31180B] p-8 text-[#FFF8EE]">
          <span className="badge-pill bg-[#E9B949] text-[#31180B]">SHIVAM BAKERY SUPPORT</span>
          <h1 className="mt-3 font-display text-4xl font-extrabold">Contact, Location & Opening Hours</h1>
          <p className="mt-2 text-sm text-[#FCEFD9]/85">We are here every day from 6:00 AM to 10:30 PM to serve you fresh happiness.</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card-bakery space-y-4 p-6">
            <h2 className="font-display text-2xl font-bold text-[#31180B]">Visit Our Flagship Bakery</h2>
            <ul className="space-y-3 text-sm text-[#452310]">
              <li className="flex items-start gap-3"><MapPin className="mt-0.5 h-5 w-5 text-[#F37021]" /> 42 Baker&apos;s Street, Jubilee Hills Road, Hyderabad, Telangana 500033</li>
              <li className="flex items-center gap-3"><Phone className="h-5 w-5 text-[#F37021]" /> +91 98765 43210</li>
              <li className="flex items-center gap-3"><Mail className="h-5 w-5 text-[#F37021]" /> hello@shivambakery.in</li>
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 text-[#F37021]" />
                <div>
                  <div className="font-bold">Open Daily: 6:00 AM – 10:30 PM</div>
                  <div className="text-xs text-[#7C4321]">Morning: 6:00–11:30 AM • Afternoon: 11:30 AM–4:30 PM • Evening: 4:30–10:30 PM</div>
                </div>
              </li>
            </ul>
            <a
              href="https://www.google.com/maps/search/?api=1&query=Jubilee+Hills+Hyderabad"
              target="_blank"
              rel="noreferrer"
              className="btn-secondary w-full"
            >
              <MapPin className="h-4 w-4" /> Open Directions in Google Maps
            </a>
            <a
              href="https://wa.me/919876543210?text=Hi%20SHIVAM%20BAKERY%20Support!"
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-500"
            >
              <MessageCircle className="h-4 w-4" /> Chat Instantly on WhatsApp
            </a>
          </div>

          <form onSubmit={submitSupport} className="card-bakery space-y-4 p-6">
            <h2 className="font-display text-2xl font-bold text-[#31180B]">Customer Support / Feedback</h2>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} required placeholder="Subject (e.g., Custom cake inquiry or order help)" className="input-bakery" />
            <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} required placeholder="How can we help you today?" className="input-bakery" />
            <button type="submit" disabled={sending} className="btn-primary w-full">
              <Send className="h-4 w-4" /> {sending ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>

        <div className="card-bakery overflow-hidden">
          <iframe
            title="SHIVAM BAKERY Location"
            className="h-80 w-full border-0"
            loading="lazy"
            src="https://maps.google.com/maps?q=Jubilee%20Hills%20Hyderabad&t=&z=14&ie=UTF8&iwloc=&output=embed"
          />
        </div>
      </div>
    );
  }

  const content = PAGES[page] || PAGES.about;
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="card-bakery p-8">
        <span className="badge-pill bg-[#FCEFD9] text-[#D9580E]">SHIVAM BAKERY</span>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-[#31180B]">{content.title}</h1>
        <p className="mt-2 text-sm font-semibold text-[#7C4321]">{content.subtitle}</p>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#452310]">
          {content.body.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <div className="mt-8 flex flex-wrap gap-3 border-t border-[#E9B949]/30 pt-5">
          <Link to="/menu" className="btn-primary">Browse Bakery Menu</Link>
          <Link to="/info/contact" className="btn-secondary">Contact Support</Link>
        </div>
      </div>
    </div>
  );
}
