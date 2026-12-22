import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ProductCard } from '../components/ProductCard';
import { ProductModal } from '../components/ProductModal';
import { LoadingSpinner, EmptyState } from '../components/UI';
import { TIME_SLOT_META } from '../utils/format';

export function MenuPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [selectedProductId, setSelectedProductId] = useState(null);

  const search = params.get('search') || '';
  const slot = params.get('slot') || 'all';
  const category = params.get('category') || 'all';
  const filter = params.get('filter') || '';
  const sort = params.get('sort') || '';

  const [searchDraft, setSearchDraft] = useState(search);

  useEffect(() => {
    setSearchDraft(search);
  }, [search]);

  useEffect(() => {
    api.get('/catalog/categories').then((r) => setCategories(r.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (search) qs.set('search', search);
    if (slot !== 'all') qs.set('slot', slot);
    if (category !== 'all') qs.set('category', category);
    if (filter) qs.set('filter', filter);
    if (sort) qs.set('sort', sort);
    api
      .get(`/catalog/products?${qs.toString()}`)
      .then((res) => setProducts(res.products || []))
      .catch(() => toast.error('Failed to load menu.'))
      .finally(() => setLoading(false));
  }, [search, slot, category, filter, sort]);

  useEffect(() => {
    if (!user) return setWishlistIds(new Set());
    api.get('/catalog/wishlist').then((res) => setWishlistIds(new Set((res.items || []).map((i) => i.id)))).catch(() => {});
  }, [user]);

  const updateParam = (key, val) => {
    const next = new URLSearchParams(params);
    if (!val || val === 'all') next.delete(key);
    else next.set(key, val);
    setParams(next);
  };

  const toggleWishlist = async (productId) => {
    if (!user) return toast.info('Please log in to save favourites.');
    const res = await api.post(`/catalog/wishlist/${productId}`, {});
    setWishlistIds((prev) => {
      const n = new Set(prev);
      res.saved ? n.add(productId) : n.delete(productId);
      return n;
    });
    toast.success(res.message);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#D9580E]">Freshly Prepared Daily</p>
          <h1 className="font-display text-4xl font-extrabold text-[#31180B]">SHIVAM BAKERY Menu</h1>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateParam('search', searchDraft.trim());
          }}
          className="flex w-full max-w-sm gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C4321]" />
            <input
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search items or category..."
              className="input-bakery pl-9"
            />
          </div>
          <button type="submit" className="btn-primary px-4">Go</button>
        </form>
      </div>

      {/* Time Slot Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {['all', 'morning', 'afternoon', 'evening'].map((s) => (
          <button
            key={s}
            onClick={() => updateParam('slot', s)}
            className={`rounded-2xl px-4 py-2 text-xs font-bold transition ${
              slot === s
                ? 'bg-[#31180B] text-[#FFF8EE] shadow-card'
                : 'border border-[#452310]/15 bg-white text-[#452310] hover:border-[#F37021]'
            }`}
          >
            {s === 'all' ? 'All Time Slots' : `${TIME_SLOT_META[s].emoji} ${TIME_SLOT_META[s].label}`}
          </button>
        ))}
      </div>

      {/* Filters Row */}
      <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[#E9B949]/30 bg-white p-3">
        <SlidersHorizontal className="h-4 w-4 text-[#D9580E]" />
        <select value={category} onChange={(e) => updateParam('category', e.target.value)} className="input-bakery w-auto py-1.5 text-xs font-semibold">
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>

        {[
          { id: '', label: 'All Items' },
          { id: 'special', label: "Today's Special" },
          { id: 'bestseller', label: 'Best-Sellers' },
          { id: 'trending', label: 'Trending' },
          { id: 'combo', label: 'Combos' },
          { id: 'discount', label: 'Discounted' },
        ].map((f) => (
          <button
            key={f.id || 'all'}
            onClick={() => updateParam('filter', f.id)}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
              filter === f.id ? 'bg-[#F37021] text-white' : 'bg-[#FFF3E1] text-[#452310] hover:bg-[#FCEFD9]'
            }`}
          >
            {f.label}
          </button>
        ))}

        <select value={sort} onChange={(e) => updateParam('sort', e.target.value)} className="input-bakery ml-auto w-auto py-1.5 text-xs font-semibold">
          <option value="">Sort: Default</option>
          <option value="rating">Top Rated</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      <div className="mt-6">
        {loading ? (
          <LoadingSpinner />
        ) : products.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching bakery treats found"
            description="Try clearing filters or searching for dosa, pizza, cake, puff or samosa."
            action={
              <button onClick={() => setParams({})} className="btn-primary">
                Reset All Filters
              </button>
            }
          />
        ) : (
          <>
            <p className="mb-4 text-xs font-bold text-[#7C4321]">Showing {products.length} items</p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onOpen={(prod) => setSelectedProductId(prod.id)}
                  isWishlisted={wishlistIds.has(p.id)}
                  onToggleWishlist={toggleWishlist}
                />
              ))}
            </div>
          </>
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
