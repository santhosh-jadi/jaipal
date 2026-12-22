import { useEffect, useState } from 'react';
import { X, Plus, Heart, Clock, ShieldCheck, Send } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR, formatDate, discountPercent } from '../utils/format';
import { StarRating } from './UI';

export function ProductModal({ productId, onClose, isWishlisted, onToggleWishlist }) {
  const { user } = useAuth();
  const { addItem, recordRecentlyViewed } = useCart();
  const toast = useToast();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    api
      .get(`/catalog/products/${productId}`)
      .then((res) => {
        setProduct(res.product);
        setReviews(res.reviews || []);
        recordRecentlyViewed(res.product);
      })
      .catch(() => toast.error('Could not load product details'))
      .finally(() => setLoading(false));
  }, [productId]);

  if (!productId) return null;

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) return toast.info('Please log in to leave a review.');
    setSubmitting(true);
    try {
      await api.post('/engagement/reviews', { product_id: productId, rating, comment });
      toast.success('Thank you for your review!');
      setComment('');
      const refreshed = await api.get(`/catalog/products/${productId}`);
      setProduct(refreshed.product);
      setReviews(refreshed.reviews || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const off = product ? discountPercent(product.price, product.discount_price) : 0;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#31180B]/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-[#FFFDF9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#31180B] shadow hover:bg-[#FCEFD9]"
        >
          <X className="h-5 w-5" />
        </button>

        {loading || !product ? (
          <div className="p-16 text-center text-sm font-semibold text-[#7C4321]">Loading freshly baked details...</div>
        ) : (
          <div>
            <div className="grid md:grid-cols-2">
              <div className="relative h-64 bg-[#FCEFD9] md:h-full">
                <img
                  src={product.image_url || '/images/hero-bakery.jpg'}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
                {off > 0 && (
                  <span className="absolute left-4 top-4 rounded-full bg-[#F37021] px-3 py-1 text-xs font-extrabold text-white">
                    SAVE {off}%
                  </span>
                )}
              </div>

              <div className="p-6">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D9580E]">
                  <span>{product.category_name}</span>
                  <span>•</span>
                  <span className="text-emerald-700">{product.is_eggless ? 'Eggless' : 'Veg'}</span>
                </div>
                <h2 className="mt-1 font-display text-2xl font-extrabold text-[#31180B]">{product.name}</h2>
                <div className="mt-2 flex items-center gap-3">
                  <StarRating value={product.rating_avg} count={product.rating_count} size="md" />
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C4321]">
                    <Clock className="h-3.5 w-3.5" /> {product.prep_time_mins} mins
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#5C3016]">{product.description}</p>

                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#FCEFD9] px-2.5 py-1 font-semibold text-[#452310]">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" /> Stock: {product.stock_qty} available
                  </span>
                  {product.expiry_date && (
                    <span className="rounded-lg bg-[#FFF3E1] px-2.5 py-1 font-semibold text-[#7C4321]">
                      Best before: {formatDate(product.expiry_date)}
                    </span>
                  )}
                </div>

                <div className="mt-5 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-[#31180B]">{formatINR(product.effective_price)}</span>
                  {off > 0 && (
                    <span className="text-base text-[#7C4321]/60 line-through">{formatINR(product.price)}</span>
                  )}
                  <span className="text-xs font-semibold text-[#B07D16]">/ {product.unit}</span>
                </div>

                <div className="mt-5 flex items-center gap-3">
                  <div className="inline-flex items-center rounded-xl border border-[#452310]/20 bg-white">
                    <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-3 py-2 text-lg font-bold">−</button>
                    <span className="w-8 text-center text-sm font-bold">{qty}</span>
                    <button onClick={() => setQty((q) => Math.min(product.stock_qty || 10, q + 1))} className="px-3 py-2 text-lg font-bold">+</button>
                  </div>
                  <button
                    disabled={!product.is_available || product.stock_qty <= 0}
                    onClick={() => {
                      addItem(product, qty);
                      onClose();
                    }}
                    className="btn-primary flex-1"
                  >
                    <Plus className="h-4 w-4" /> Add to Cart
                  </button>
                  {onToggleWishlist && (
                    <button onClick={() => onToggleWishlist(product.id)} className="btn-secondary px-3">
                      <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Reviews Section */}
            <div className="border-t border-[#E9B949]/30 bg-[#FFF8EE] p-6">
              <h3 className="font-display text-lg font-bold text-[#31180B]">Customer Reviews ({reviews.length})</h3>

              <form onSubmit={submitReview} className="mt-4 rounded-2xl border border-[#E9B949]/30 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#7C4321]">Rate this item</span>
                  <StarRating value={rating} interactive onChange={setRating} size="md" />
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your honest review..."
                    className="input-bakery flex-1"
                    required
                  />
                  <button type="submit" disabled={submitting} className="btn-primary px-4">
                    <Send className="h-4 w-4" /> Post
                  </button>
                </div>
              </form>

              <div className="mt-4 space-y-3">
                {reviews.length === 0 ? (
                  <p className="text-sm text-[#7C4321]">No reviews yet — be the first to review!</p>
                ) : (
                  reviews.map((rv) => (
                    <div key={rv.id} className="rounded-xl border border-[#E9B949]/20 bg-white p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#31180B]">{rv.user_name}</span>
                        <span className="text-[11px] text-[#7C4321]">{formatDate(rv.created_at)}</span>
                      </div>
                      <StarRating value={rv.rating} />
                      <p className="mt-1.5 text-sm text-[#5C3016]">{rv.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
