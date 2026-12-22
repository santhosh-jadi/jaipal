import { useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatINR } from '../utils/format';

export function CartDrawer() {
  const { items, subtotal, drawerOpen, setDrawerOpen, updateQty, removeItem, clearCart } = useCart();
  const navigate = useNavigate();

  if (!drawerOpen) return null;

  return (
    <div className="no-print fixed inset-0 z-[80] flex justify-end bg-[#31180B]/50 backdrop-blur-sm" onClick={() => setDrawerOpen(false)}>
      <aside className="flex h-full w-full max-w-md flex-col bg-[#FFFDF9] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#E9B949]/30 bg-[#31180B] px-5 py-4 text-[#FFF8EE]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#F6D57A]" />
            <h2 className="font-display text-lg font-bold">Your Bakery Cart</h2>
          </div>
          <button onClick={() => setDrawerOpen(false)} className="rounded-lg p-1.5 hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#FCEFD9] text-[#F37021]">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#31180B]">Your cart is empty</h3>
            <p className="mt-1 text-sm text-[#7C4321]">Add hot dosas, pizzas, pastries, or snacks to get started!</p>
            <button
              onClick={() => {
                setDrawerOpen(false);
                navigate('/menu');
              }}
              className="btn-primary mt-5"
            >
              Browse Menu
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {subtotal < 399 && (
                <div className="rounded-xl bg-[#FCEFD9] px-3.5 py-2 text-xs font-semibold text-[#5C3016]">
                  Add <span className="font-extrabold text-[#D9580E]">{formatINR(399 - subtotal)}</span> more for{' '}
                  <span className="font-extrabold text-emerald-700">FREE delivery!</span>
                </div>
              )}
              {items.map((item) => (
                <div key={item.id} className="flex gap-3 rounded-2xl border border-[#E9B949]/25 bg-white p-3">
                  <img
                    src={item.image_url || '/images/hero-bakery.jpg'}
                    alt={item.name}
                    className="h-16 w-16 rounded-xl object-cover"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-[#31180B] leading-tight">{item.name}</h4>
                      <button onClick={() => removeItem(item.id)} className="text-[#7C4321]/50 hover:text-rose-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm font-extrabold text-[#31180B]">{formatINR(item.price * item.quantity)}</span>
                      <div className="inline-flex items-center rounded-lg border border-[#F37021]/40 bg-[#FFF3E1]">
                        <button onClick={() => updateQty(item.id, item.quantity - 1)} className="px-2 py-1 text-[#D9580E]">
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[22px] text-center text-xs font-extrabold text-[#31180B]">{item.quantity}</span>
                        <button onClick={() => updateQty(item.id, item.quantity + 1)} className="px-2 py-1 text-[#D9580E]">
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-[#E9B949]/30 bg-[#FFF8EE] p-5">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-[#5C3016]">
                  <span>Subtotal</span>
                  <span className="font-bold">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#5C3016]">
                  <span>Delivery</span>
                  <span className="font-bold text-emerald-700">{subtotal >= 399 ? 'FREE' : formatINR(35)}</span>
                </div>
                <div className="flex justify-between border-t border-[#E9B949]/30 pt-2 text-base font-extrabold text-[#31180B]">
                  <span>Estimated Total</span>
                  <span>{formatINR(subtotal + (subtotal >= 399 ? 0 : 35) + Math.round(subtotal * 0.05))}</span>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <button onClick={clearCart} className="btn-secondary px-3 text-xs">Clear</button>
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate('/checkout');
                  }}
                  className="btn-primary flex-1"
                >
                  Proceed to Checkout <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
