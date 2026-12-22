import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, Plus, ShoppingBag } from 'lucide-react';
import { api } from '../api/client';
import { useCart } from '../context/CartContext';
import { formatINR, TIME_SLOT_META } from '../utils/format';
import { LoadingSpinner } from '../components/UI';

export function QRMenuPage() {
  const { addItem, setDrawerOpen, count } = useCart();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const menuUrl = `${window.location.origin}/qr-menu`;

  useEffect(() => {
    api
      .get(`/catalog/qr-menu?baseUrl=${encodeURIComponent(window.location.origin)}`)
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Generating SHIVAM BAKERY QR menu..." />;

  const grouped = ['morning', 'afternoon', 'evening'].map((slot) => ({
    slot,
    items: (data?.products || []).filter((p) => p.time_slot === slot),
  }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {/* Printable QR Card */}
      <div className="card-bakery mb-8 flex flex-col items-center gap-6 bg-gradient-to-br from-[#FFFDF9] to-[#FCEFD9] p-6 text-center md:flex-row md:text-left">
        <div className="rounded-2xl border-4 border-[#E9B949] bg-[#FFF8EE] p-3 shadow-card">
          <QRCodeSVG value={menuUrl} size={140} fgColor="#31180B" bgColor="#FFF8EE" level="H" />
        </div>
        <div className="flex-1">
          <span className="badge-pill bg-[#31180B] text-[#F6D57A]">UNIQUE TABLE & COUNTER QR</span>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[#31180B]">SHIVAM BAKERY Digital Menu</h1>
          <p className="mt-1 text-sm text-[#5C3016]">
            Scan this QR code from any phone to browse live prices, check availability, add items to cart, and place orders instantly!
          </p>
          <div className="no-print mt-4 flex flex-wrap justify-center gap-2 md:justify-start">
            <button onClick={() => window.print()} className="btn-secondary">
              <Printer className="h-4 w-4" /> Print Table QR Card
            </button>
            <button onClick={() => setDrawerOpen(true)} className="btn-primary">
              <ShoppingBag className="h-4 w-4" /> View Cart ({count})
            </button>
          </div>
        </div>
      </div>

      {/* Live Menu Lists */}
      <div className="space-y-8">
        {grouped.map(({ slot, items }) => (
          <section key={slot} className="card-bakery overflow-hidden">
            <div className="bg-[#31180B] px-5 py-3 text-[#FFF8EE]">
              <h2 className="font-display text-xl font-bold">
                {TIME_SLOT_META[slot].emoji} {TIME_SLOT_META[slot].label}
              </h2>
              <p className="text-xs text-[#F6D57A]">{TIME_SLOT_META[slot].range}</p>
            </div>
            <div className="divide-y divide-[#E9B949]/20">
              {items.map((p) => {
                const price = p.discount_price && p.discount_price < p.price ? p.discount_price : p.price;
                return (
                  <div key={p.id} className="flex items-center justify-between gap-4 p-4 hover:bg-[#FFF8EE]/70">
                    <div className="flex items-center gap-3">
                      <img src={p.image_url || '/images/hero-bakery.jpg'} alt={p.name} className="h-14 w-14 rounded-xl object-cover" />
                      <div>
                        <div className="font-bold text-[#31180B]">{p.name}</div>
                        <div className="text-xs text-[#7C4321] line-clamp-1">{p.description}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="font-extrabold text-[#31180B]">{formatINR(price)}</div>
                        <div className="text-[10px] uppercase text-[#B07D16]">{p.unit}</div>
                      </div>
                      <button
                        onClick={() => addItem(p, 1)}
                        className="no-print btn-primary px-3 py-1.5 text-xs"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
