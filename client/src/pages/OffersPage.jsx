import { useEffect, useState } from 'react';
import { Tag, Gift, Copy, Sparkles, Award } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatINR } from '../utils/format';

export function OffersPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [offers, setOffers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [loyalty, setLoyalty] = useState(null);

  useEffect(() => {
    api.get('/engagement/offers').then((r) => {
      setOffers(r.offers || []);
      setCoupons(r.coupons || []);
    });
    if (user) api.get('/engagement/loyalty').then(setLoyalty).catch(() => {});
  }, [user]);

  const copy = (code) => {
    navigator.clipboard?.writeText(code);
    toast.success(`Code "${code}" copied! Apply at checkout.`);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8">
      <div className="rounded-3xl bg-gradient-to-r from-[#31180B] via-[#5C3016] to-[#F37021] p-8 text-[#FFF8EE] shadow-warm">
        <span className="badge-pill bg-[#E9B949] text-[#31180B]">
          <Sparkles className="h-3.5 w-3.5" /> SHIVAM Rewards & Deals
        </span>
        <h1 className="mt-3 font-display text-4xl font-extrabold">Special Offers & Loyalty Programme</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#FCEFD9]/90">
          Daily discounts, festival specials, BOGO treats, combo savings, referral bonuses & birthday rewards.
          Every ₹10 spent earns 1 Loyalty Point (redeem 2 pts = ₹1 discount!).
        </p>

        {user && loyalty && (
          <div className="mt-6 inline-flex flex-wrap items-center gap-6 rounded-2xl border border-[#F6D57A]/40 bg-black/25 px-6 py-4 backdrop-blur">
            <div>
              <div className="text-[11px] font-bold uppercase text-[#F6D57A]">Your Points Balance</div>
              <div className="font-display text-3xl font-extrabold text-white">{loyalty.balance} pts</div>
              <div className="text-xs text-[#FCEFD9]/80">Worth {formatINR(Math.floor(loyalty.balance * 0.5))} off</div>
            </div>
            <div className="h-10 w-px bg-white/20 hidden sm:block" />
            <div>
              <div className="text-[11px] font-bold uppercase text-[#F6D57A]">Your Referral Code</div>
              <div className="mt-1 flex items-center gap-2">
                <span className="rounded-lg bg-white/15 px-3 py-1 font-mono text-sm font-extrabold">{loyalty.referralCode || user.referral_code}</span>
                <button onClick={() => copy(loyalty.referralCode || user.referral_code)} className="rounded-lg bg-[#E9B949] px-2.5 py-1 text-xs font-bold text-[#31180B]">
                  Copy
                </button>
              </div>
              <div className="mt-1 text-[11px] text-[#FCEFD9]/75">Share & both earn 100 pts!</div>
            </div>
          </div>
        )}
      </div>

      {/* Coupons */}
      <section>
        <h2 className="mb-4 flex items-center gap-2 font-display text-2xl font-extrabold text-[#31180B]">
          <Tag className="h-6 w-6 text-[#F37021]" /> Active Coupon Codes
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {coupons.map((c) => (
            <div key={c.id} className="card-bakery flex flex-col justify-between border-dashed border-[#D49A24]/60 p-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-[#31180B] px-3 py-1 font-mono text-xs font-extrabold text-[#F6D57A]">{c.code}</span>
                  <span className="text-[11px] font-bold text-emerald-700">
                    {c.discount_type === 'percent' ? `${c.discount_value}% OFF` : `₹${c.discount_value} OFF`}
                  </span>
                </div>
                <h3 className="mt-3 font-bold text-[#31180B]">{c.title}</h3>
                <p className="mt-1 text-xs text-[#7C4321]">{c.description}</p>
                <p className="mt-2 text-[11px] font-semibold text-[#B07D16]">
                  Min order: {formatINR(c.min_order_amount)} {c.valid_until ? `• Valid till ${formatDate(c.valid_until)}` : ''}
                </p>
              </div>
              <button onClick={() => copy(c.code)} className="btn-secondary mt-4 w-full py-2 text-xs">
                <Copy className="h-3.5 w-3.5" /> Copy Code
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Offer Banners */}
      <section>
        <h2 className="mb-4 flex items-center gap-2 font-display text-2xl font-extrabold text-[#31180B]">
          <Gift className="h-6 w-6 text-[#D49A24]" /> Festival, Combo & Birthday Offers
        </h2>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {offers.map((o) => (
            <div key={o.id} className="card-bakery overflow-hidden">
              <div className="relative h-40">
                <img src={o.image_url || '/images/hero-bakery.jpg'} alt={o.title} className="h-full w-full object-cover" />
                <span className="absolute left-3 top-3 rounded-full bg-[#F37021] px-2.5 py-1 text-[10px] font-extrabold text-white">{o.badge_text}</span>
                <span className="absolute bottom-3 right-3 rounded-xl bg-[#31180B]/90 px-3 py-1 text-xs font-extrabold text-[#F6D57A]">{o.discount_text}</span>
              </div>
              <div className="p-4">
                <h3 className="font-display text-lg font-bold text-[#31180B]">{o.title}</h3>
                <p className="mt-1 text-xs text-[#7C4321]">{o.subtitle}</p>
                {o.coupon_code && (
                  <button onClick={() => copy(o.coupon_code)} className="mt-3 text-xs font-extrabold text-[#D9580E] hover:underline">
                    Tap to copy coupon: {o.coupon_code} →
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Loyalty Ledger */}
      {loyalty?.history?.length > 0 && (
        <section className="card-bakery p-6">
          <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-extrabold text-[#31180B]">
            <Award className="h-5 w-5 text-[#D49A24]" /> Loyalty Points History
          </h2>
          <div className="divide-y divide-[#E9B949]/20 text-sm">
            {loyalty.history.map((h) => (
              <div key={h.id} className="flex items-center justify-between py-2.5">
                <div>
                  <div className="font-semibold text-[#31180B]">{h.description}</div>
                  <div className="text-[11px] text-[#7C4321]">{formatDate(h.created_at)} • {h.type}</div>
                </div>
                <span className={`font-extrabold ${h.points >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {h.points >= 0 ? `+${h.points}` : h.points} pts
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
