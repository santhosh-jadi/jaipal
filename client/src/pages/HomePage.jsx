import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  Flame,
  TrendingUp,
  Cake,
  Clock,
  Tag,
  ArrowRight,
  QrCode,
  Gift,
  Truck,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { ProductCard } from '../components/ProductCard';
import { ProductModal } from '../components/ProductModal';
import { LoadingSpinner } from '../components/UI';
import { getCurrentLocalSlot, TIME_SLOT_META } from '../utils/format';

export function HomePage({ onOpenQR }) {
  const { user } = useAuth();
  const { recentlyViewed } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [offers, setOffers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [activeSlot, setActiveSlot] = useState(getCurrentLocalSlot());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/catalog/products'), api.get('/catalog/meta')])
      .then(([pRes, mRes]) => {
        setProducts(pRes.products || []);
        setOffers(mRes.offers || []);
        setCategories(mRes.categories || []);
        if (mRes.currentSlot) setActiveSlot(mRes.currentSlot);
      })
      .catch(() => toast.error('Could not load bakery menu.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!user) return setWishlistIds(new Set());
    api
      .get('/catalog/wishlist')
      .then((res) => setWishlistIds(new Set((res.items || []).map((i) => i.id))))
      .catch(() => {});
  }, [user]);

  const toggleWishlist = async (productId) => {
    if (!user) return toast.info('Please log in to save favourites.');
    try {
      const res = await api.post(`/catalog/wishlist/${productId}`, {});
      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (res.saved) next.add(productId);
        else next.delete(productId);
        return next;
      });
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleHeroSearch = (e) => {
    e.preventDefault();
    navigate(`/menu${searchQuery.trim() ? `?search=${encodeURIComponent(searchQuery.trim())}` : ''}`);
  };

  const slotProducts = products.filter((p) => p.time_slot === activeSlot || p.time_slot === 'all_day');
  const specials = products.filter((p) => p.is_today_special);
  const bestsellers = products.filter((p) => p.is_bestseller).slice(0, 8);
  const trending = products.filter((p) => p.is_trending).slice(0, 4);
  const combos = products.filter((p) => p.is_combo);

  return (
    <div className="space-y-12 pb-8">
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#31180B]">
        <img
          src="/images/hero-bakery.jpg"
          alt="SHIVAM BAKERY artisan spread"
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#31180B] via-[#31180B]/80 to-[#452310]/30" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-14 md:grid-cols-12 md:py-20">
          <div className="md:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#F6D57A]/40 bg-[#452310]/80 px-3.5 py-1 text-xs font-bold text-[#F6D57A] backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-[#FF9838]" /> Serving Now: {TIME_SLOT_META[activeSlot]?.label}
            </span>
            <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.1] text-[#FFF8EE] sm:text-5xl lg:text-6xl">
              Freshly Baked Warmth at <span className="text-[#FF9838]">SHIVAM</span>{' '}
              <span className="text-[#F6D57A]">BAKERY</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#FCEFD9]/90 sm:text-lg">
              From steaming morning idly & ghee dosa to crispy pizzas, golden evening samosas, and bespoke
              eggless celebration cakes — delivered hot to your doorstep in 30 minutes.
            </p>

            <form onSubmit={handleHeroSearch} className="mt-6 flex max-w-lg flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C4321]" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Craving dosa, pizza, cake or puffs?"
                  className="w-full rounded-xl bg-white py-3 pl-10 pr-4 text-sm font-medium text-[#31180B] outline-none ring-2 ring-transparent focus:ring-[#F37021]"
                />
              </div>
              <button type="submit" className="btn-primary py-3 px-6">
                Find Treats
              </button>
            </form>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/menu" className="btn-gold">
                Explore Full Menu <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/cake-booking" className="inline-flex items-center gap-2 rounded-xl border border-[#F6D57A]/50 bg-white/10 px-5 py-2.5 text-sm font-bold text-[#FFF8EE] backdrop-blur hover:bg-white/20">
                <Cake className="h-4 w-4 text-[#F6D57A]" /> Book Custom Cake
              </Link>
              <button
                onClick={onOpenQR}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-black/20 px-4 py-2.5 text-sm font-bold text-[#FCEFD9] hover:bg-black/35"
              >
                <QrCode className="h-4 w-4 text-[#FF9838]" /> QR Menu
              </button>
            </div>
          </div>

          {/* Right highlights */}
          <div className="hidden gap-3 md:col-span-5 md:grid">
            <div className="rounded-3xl border border-[#F6D57A]/30 bg-[#FFFDF9]/95 p-5 shadow-2xl">
              <div className="flex items-center gap-3">
                <img src="/images/celebration-cake.jpg" alt="Celebration Cake" className="h-20 w-20 rounded-2xl object-cover" />
                <div>
                  <span className="badge-pill bg-[#FCEFD9] text-[#D9580E]">TODAY&apos;S HERO</span>
                  <h3 className="mt-1 font-display text-lg font-extrabold text-[#31180B]">Belgian Chocolate Truffle</h3>
                  <div className="mt-1 flex items-center gap-2 text-xs font-bold text-[#7C4321]">
                    <Star className="h-3.5 w-3.5 fill-[#E9B949] text-[#D49A24]" /> 4.9 • 100% Eggless • ₹499
                  </div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#E9B949]/30 pt-3 text-center text-xs">
                <div className="rounded-xl bg-[#FFF8EE] p-2">
                  <Truck className="mx-auto h-4 w-4 text-[#F37021]" />
                  <div className="mt-1 font-bold text-[#31180B]">30 Mins</div>
                </div>
                <div className="rounded-xl bg-[#FFF8EE] p-2">
                  <ShieldCheck className="mx-auto h-4 w-4 text-emerald-700" />
                  <div className="mt-1 font-bold text-[#31180B]">100% Fresh</div>
                </div>
                <div className="rounded-xl bg-[#FFF8EE] p-2">
                  <Gift className="mx-auto h-4 w-4 text-[#D49A24]" />
                  <div className="mt-1 font-bold text-[#31180B]">Loyalty Pts</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4">
        {/* Trust Strip / Categories */}
        <section>
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#D9580E]">Browse By Category</p>
              <h2 className="font-display text-3xl font-extrabold text-[#31180B]">What are you craving today?</h2>
            </div>
            <Link to="/menu" className="hidden items-center gap-1 text-sm font-bold text-[#D9580E] hover:underline sm:inline-flex">
              See all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/menu?category=${cat.slug}`}
                className="group card-bakery flex flex-col items-center p-3 text-center transition hover:-translate-y-1 hover:border-[#F37021]"
              >
                <div className="h-20 w-20 overflow-hidden rounded-2xl border-2 border-[#E9B949]/40 bg-[#FCEFD9]">
                  <img
                    src={cat.image_url || '/images/hero-bakery.jpg'}
                    alt={cat.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-110"
                  />
                </div>
                <h3 className="mt-2.5 text-xs font-extrabold text-[#31180B] leading-snug">{cat.name}</h3>
                <span className="mt-1 text-[10px] font-semibold uppercase text-[#B07D16]">
                  {cat.start_time} – {cat.end_time}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* TIME-BASED MENU */}
        <section className="rounded-3xl border border-[#E9B949]/35 bg-gradient-to-br from-[#FFFDF9] via-[#FFF8EE] to-[#FCEFD9] p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#D9580E]">
                <Clock className="h-3.5 w-3.5" /> Auto Time-Based Menu
              </span>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-[#31180B]">Fresh For Every Hour</h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {['morning', 'afternoon', 'evening'].map((slot) => (
                <button
                  key={slot}
                  onClick={() => setActiveSlot(slot)}
                  className={`rounded-2xl px-4 py-2.5 text-left text-xs font-bold transition ${
                    activeSlot === slot
                      ? 'bg-[#31180B] text-[#FFF8EE] shadow-warm'
                      : 'border border-[#452310]/15 bg-white text-[#452310] hover:border-[#F37021]'
                  }`}
                >
                  <div>{TIME_SLOT_META[slot].emoji} {TIME_SLOT_META[slot].short}</div>
                  <div className={`text-[10px] font-medium ${activeSlot === slot ? 'text-[#F6D57A]' : 'text-[#7C4321]'}`}>
                    {TIME_SLOT_META[slot].range}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {slotProducts.slice(0, 8).map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onOpen={(prod) => setSelectedProductId(prod.id)}
                  isWishlisted={wishlistIds.has(p.id)}
                  onToggleWishlist={toggleWishlist}
                />
              ))}
            </div>
          )}
        </section>

        {/* TODAY'S SPECIALS */}
        <section>
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-widest text-[#D9580E]">
                <Sparkles className="h-3.5 w-3.5" /> Chef&apos;s Picks
              </p>
              <h2 className="font-display text-3xl font-extrabold text-[#31180B]">Today&apos;s Special Products</h2>
            </div>
            <Link to="/menu?filter=special" className="text-sm font-bold text-[#D9580E] hover:underline">
              View all specials →
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {specials.slice(0, 4).map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onOpen={(prod) => setSelectedProductId(prod.id)}
                isWishlisted={wishlistIds.has(p.id)}
                onToggleWishlist={toggleWishlist}
              />
            ))}
          </div>
        </section>

        {/* SPECIAL DISCOUNTS & OFFERS */}
        <section>
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-widest text-[#B07D16]">
                <Tag className="h-3.5 w-3.5" /> Save More Today
              </p>
              <h2 className="font-display text-3xl font-extrabold text-[#31180B]">Special Discounts & Combo Offers</h2>
            </div>
            <Link to="/offers" className="text-sm font-bold text-[#D9580E] hover:underline">
              All offers & loyalty →
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {offers.slice(0, 3).map((offer) => (
              <div
                key={offer.id}
                className="group relative overflow-hidden rounded-3xl bg-[#31180B] text-[#FFF8EE] shadow-warm"
              >
                <img
                  src={offer.image_url || '/images/hero-bakery.jpg'}
                  alt={offer.title}
                  className="absolute inset-0 h-full w-full object-cover opacity-35 transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#31180B] via-[#31180B]/70 to-transparent" />
                <div className="relative p-6">
                  <span className="badge-pill bg-[#F37021] text-white">{offer.badge_text}</span>
                  <div className="mt-3 font-display text-2xl font-extrabold text-[#F6D57A]">{offer.discount_text}</div>
                  <h3 className="mt-1 text-lg font-bold">{offer.title}</h3>
                  <p className="mt-1 text-xs text-[#FCEFD9]/85">{offer.subtitle}</p>
                  {offer.coupon_code && (
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(offer.coupon_code);
                        toast.success(`Coupon code ${offer.coupon_code} copied!`);
                      }}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl border border-dashed border-[#F6D57A] bg-white/10 px-3 py-1.5 text-xs font-extrabold tracking-wider text-[#F6D57A] hover:bg-white/20"
                    >
                      USE: {offer.coupon_code}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {combos.length > 0 && (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {combos.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onOpen={(prod) => setSelectedProductId(prod.id)}
                  isWishlisted={wishlistIds.has(p.id)}
                  onToggleWishlist={toggleWishlist}
                />
              ))}
            </div>
          )}
        </section>

        {/* BEST-SELLERS */}
        <section>
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-widest text-[#D9580E]">
                <Flame className="h-3.5 w-3.5" /> Most Loved
              </p>
              <h2 className="font-display text-3xl font-extrabold text-[#31180B]">Best-Selling Products</h2>
            </div>
            <Link to="/menu?filter=bestseller" className="text-sm font-bold text-[#D9580E] hover:underline">
              Explore all →
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {bestsellers.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onOpen={(prod) => setSelectedProductId(prod.id)}
                isWishlisted={wishlistIds.has(p.id)}
                onToggleWishlist={toggleWishlist}
              />
            ))}
          </div>
        </section>

        {/* CUSTOM CAKE BOOKING BANNER */}
        <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-[#31180B] via-[#5C3016] to-[#D9580E] text-[#FFF8EE] shadow-warm">
          <div className="grid items-center gap-6 md:grid-cols-12">
            <div className="p-8 md:col-span-7 md:p-10">
              <span className="badge-pill bg-[#E9B949] text-[#31180B]">
                <Cake className="h-3.5 w-3.5" /> Custom Celebration Cakes
              </span>
              <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
                Design Your Dream Birthday or Anniversary Cake
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#FCEFD9]/90 sm:text-base">
                Pick flavours, weight (0.5–5 kg), eggless or regular, fondant or floral designs, upload a
                reference photo, add a personal message & get instant live pricing!
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/cake-booking" className="btn-gold">
                  Start Customising Cake <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/offers" className="inline-flex items-center rounded-xl border border-white/30 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/10">
                  Use SHIVAM100 for ₹100 Off
                </Link>
              </div>
            </div>
            <div className="h-64 md:col-span-5 md:h-full">
              <img
                src="/images/celebration-cake.jpg"
                alt="Custom celebration cake"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* TRENDING */}
        <section>
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-widest text-[#D9580E]">
                <TrendingUp className="h-3.5 w-3.5" /> Hot Right Now
              </p>
              <h2 className="font-display text-3xl font-extrabold text-[#31180B]">Trending Products</h2>
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {trending.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onOpen={(prod) => setSelectedProductId(prod.id)}
                isWishlisted={wishlistIds.has(p.id)}
                onToggleWishlist={toggleWishlist}
              />
            ))}
          </div>
        </section>

        {/* RECENTLY VIEWED */}
        {recentlyViewed.length > 0 && (
          <section>
            <div className="mb-4">
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#B07D16]">Pick Up Where You Left Off</p>
              <h2 className="font-display text-2xl font-extrabold text-[#31180B]">Recently Viewed Products</h2>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {recentlyViewed.slice(0, 4).map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onOpen={(prod) => setSelectedProductId(prod.id)}
                  isWishlisted={wishlistIds.has(p.id)}
                  onToggleWishlist={toggleWishlist}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      <ProductModal
        productId={selectedProductId}
        onClose={() => setSelectedProductId(null)}
        isWishlisted={selectedProductId ? wishlistIds.has(selectedProductId) : false}
        onToggleWishlist={toggleWishlist}
      />
    </div>
  );
}
