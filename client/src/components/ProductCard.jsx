import { Plus, Minus, Heart, Flame, Sparkles, Clock } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatINR, discountPercent, TIME_SLOT_META } from '../utils/format';
import { StarRating } from './UI';

export function ProductCard({ product, onOpen, isWishlisted, onToggleWishlist }) {
  const { items, addItem, updateQty } = useCart();
  const inCart = items.find((x) => x.id === product.id);
  const price = product.effective_price ?? (product.discount_price && product.discount_price < product.price ? product.discount_price : product.price);
  const off = discountPercent(product.price, product.discount_price);
  const outOfStock = !product.is_available || product.stock_qty <= 0;
  const slotMeta = TIME_SLOT_META[product.time_slot];

  return (
    <article className="group card-bakery flex flex-col overflow-hidden transition duration-200 hover:-translate-y-1 hover:shadow-warm">
      <div className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-[#FCEFD9]" onClick={() => onOpen?.(product)}>
        <img
          src={product.image_url || '/images/hero-bakery.jpg'}
          alt={product.name}
          loading="lazy"
          className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${outOfStock ? 'grayscale opacity-70' : ''}`}
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#31180B]/70 to-transparent" />

        {/* Badges */}
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {off > 0 && (
            <span className="badge-pill bg-[#F37021] text-white shadow">
              {off}% OFF
            </span>
          )}
          {product.is_bestseller && (
            <span className="badge-pill bg-[#31180B]/90 text-[#F6D57A]">
              <Flame className="h-3 w-3" /> Bestseller
            </span>
          )}
          {product.is_today_special && (
            <span className="badge-pill bg-[#E9B949] text-[#31180B]">
              <Sparkles className="h-3 w-3" /> Special
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        {onToggleWishlist && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product.id);
            }}
            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#452310] shadow transition hover:scale-110"
            title="Save to wishlist"
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>
        )}

        {/* Slot & Veg dot */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-bold text-white">
          <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {product.is_eggless ? '100% Eggless' : 'Veg'}
          </span>
          {slotMeta && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 backdrop-blur-sm">
              <Clock className="h-3 w-3 text-[#F6D57A]" /> {slotMeta.short}
            </span>
          )}
        </div>

        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#31180B]/50">
            <span className="rounded-full bg-white px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-rose-700">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3
            onClick={() => onOpen?.(product)}
            className="cursor-pointer font-display text-base font-bold leading-snug text-[#31180B] line-clamp-1 hover:text-[#F37021]"
          >
            {product.name}
          </h3>
        </div>
        <p className="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-[#7C4321]">
          {product.description}
        </p>

        <div className="mt-2.5 flex items-center justify-between">
          <StarRating value={product.rating_avg} count={product.rating_count} />
          <span className="text-[11px] font-semibold text-[#7C4321]/80">{product.prep_time_mins} mins</span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#E9B949]/25 pt-3">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-extrabold text-[#31180B]">{formatINR(price)}</span>
              {off > 0 && (
                <span className="text-xs font-medium text-[#7C4321]/60 line-through">{formatINR(product.price)}</span>
              )}
            </div>
            <div className="text-[10px] font-semibold uppercase text-[#B07D16]">per {product.unit}</div>
          </div>

          {outOfStock ? (
            <button disabled className="rounded-xl bg-stone-200 px-3 py-2 text-xs font-bold text-stone-500">
              Unavailable
            </button>
          ) : inCart ? (
            <div className="inline-flex items-center rounded-xl bg-[#F37021] text-white shadow-glow">
              <button
                onClick={() => updateQty(product.id, inCart.quantity - 1)}
                className="px-2.5 py-2 hover:bg-black/10 rounded-l-xl"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[24px] text-center text-sm font-extrabold">{inCart.quantity}</span>
              <button
                onClick={() => updateQty(product.id, inCart.quantity + 1)}
                className="px-2.5 py-2 hover:bg-black/10 rounded-r-xl"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button onClick={() => addItem(product, 1)} className="btn-primary px-3.5 py-2 text-xs">
              <Plus className="h-3.5 w-3.5" /> ADD
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
