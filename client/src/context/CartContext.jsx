import { createContext, useContext, useEffect, useState } from 'react';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

function loadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function CartProvider({ children }) {
  const toast = useToast();
  const [items, setItems] = useState(() => loadStorage('sb_cart', []));
  const [recentlyViewed, setRecentlyViewed] = useState(() => loadStorage('sb_recent', []));
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('sb_cart', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem('sb_recent', JSON.stringify(recentlyViewed));
  }, [recentlyViewed]);

  const addItem = (product, qty = 1) => {
    if (!product?.id) return;
    const unitPrice = product.effective_price ?? (product.discount_price && product.discount_price < product.price ? product.discount_price : product.price);
    setItems((prev) => {
      const idx = prev.findIndex((x) => x.id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: Math.min(50, next[idx].quantity + qty) };
        return next;
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          image_url: product.image_url,
          price: Number(unitPrice),
          original_price: Number(product.price),
          unit: product.unit || 'piece',
          time_slot: product.time_slot,
          quantity: qty,
        },
      ];
    });
    toast?.success(`Added "${product.name}" to cart`);
  };

  const updateQty = (id, qty) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((x) => x.id !== id));
      return;
    }
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, quantity: Math.min(50, qty) } : x)));
  };

  const removeItem = (id) => {
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  const clearCart = () => setItems([]);

  const replaceCart = (newItems) => {
    setItems(newItems || []);
    setDrawerOpen(true);
  };

  const recordRecentlyViewed = (product) => {
    if (!product?.id) return;
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      return [product, ...filtered].slice(0, 8);
    });
  };

  const count = items.reduce((s, it) => s + it.quantity, 0);
  const subtotal = items.reduce((s, it) => s + it.price * it.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        count,
        subtotal,
        drawerOpen,
        setDrawerOpen,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        replaceCart,
        recentlyViewed,
        recordRecentlyViewed,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
