import { CheckCircle2, Clock, PackageCheck, Bike, MapPin, ChefHat, Phone, KeyRound, Printer } from 'lucide-react';
import { formatDateTime, formatINR } from '../utils/format';
import { StatusBadge } from './UI';

const STEPS = [
  { id: 'order_placed', label: 'Order Placed', icon: Clock },
  { id: 'order_accepted', label: 'Accepted', icon: CheckCircle2 },
  { id: 'preparing', label: 'Preparing', icon: ChefHat },
  { id: 'ready_for_pickup', label: 'Ready', icon: PackageCheck },
  { id: 'out_for_delivery', label: 'Out for Delivery', icon: Bike },
  { id: 'delivered', label: 'Delivered', icon: MapPin },
];

export function OrderTracker({ order, onViewReceipt }) {
  if (!order) return null;
  const currentIdx = order.status === 'cancelled' ? -1 : STEPS.findIndex((s) => s.id === order.status);
  const addr = order.address_snapshot;
  const mapUrl = addr?.lat && addr?.lng
    ? `https://www.google.com/maps/dir/?api=1&origin=${order.bakery?.lat || 17.4326},${order.bakery?.lng || 78.4071}&destination=${addr.lat},${addr.lng}&travelmode=driving`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr?.line1 || 'Jubilee Hills Hyderabad')}`;

  return (
    <div className="card-bakery overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9B949]/30 bg-[#31180B] px-5 py-4 text-[#FFF8EE]">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#F6D57A]">Order ID</div>
          <div className="font-display text-xl font-extrabold">{order.order_number}</div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={order.status} />
          {onViewReceipt && (
            <button onClick={() => onViewReceipt(order)} className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-[#F6D57A] hover:bg-white/20">
              <Printer className="h-3.5 w-3.5" /> Receipt
            </button>
          )}
        </div>
      </div>

      <div className="p-5">
        {order.status === 'cancelled' ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">
            This order was cancelled. {order.cancellation_reason ? `Reason: ${order.cancellation_reason}` : ''}
          </div>
        ) : (
          <div className="relative grid grid-cols-3 gap-3 sm:grid-cols-6">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const done = idx <= currentIdx;
              const active = idx === currentIdx;
              return (
                <div key={step.id} className="flex flex-col items-center text-center">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition ${
                      done
                        ? active
                          ? 'border-[#F37021] bg-[#F37021] text-white shadow-glow'
                          : 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-[#452310]/15 bg-[#FFF8EE] text-[#7C4321]/50'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className={`mt-2 text-[11px] font-bold leading-tight ${done ? 'text-[#31180B]' : 'text-[#7C4321]/50'}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {/* Delivery OTP + Rider */}
          <div className="rounded-2xl border border-[#E9B949]/30 bg-[#FFF8EE] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#B07D16]">
                {order.fulfillment_type === 'takeaway' ? 'Takeaway Order' : 'Delivery Details'}
              </span>
              {order.delivery_otp && order.status !== 'delivered' && order.status !== 'cancelled' && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#31180B] px-2.5 py-1 text-xs font-extrabold text-[#F6D57A]">
                  <KeyRound className="h-3.5 w-3.5" /> OTP: {order.delivery_otp}
                </span>
              )}
            </div>
            {addr ? (
              <p className="mt-2 text-sm text-[#452310]">
                {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}, {addr.city} - {addr.pincode}
              </p>
            ) : (
              <p className="mt-2 text-sm text-[#452310]">Pickup at SHIVAM BAKERY, Jubilee Hills Road, Hyderabad</p>
            )}
            {order.assignment?.rider?.user && (
              <div className="mt-3 flex items-center justify-between rounded-xl bg-white p-2.5 text-xs">
                <div>
                  <div className="font-bold text-[#31180B]">{order.assignment.rider.user.full_name}</div>
                  <div className="text-[#7C4321]">
                    {order.assignment.rider.vehicle_type} • ETA {order.assignment.eta_minutes} mins ({order.assignment.distance_km} km)
                  </div>
                </div>
                {order.assignment.rider.user.phone && (
                  <a href={`tel:${order.assignment.rider.user.phone}`} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 font-bold text-emerald-700">
                    <Phone className="h-3.5 w-3.5" /> Call
                  </a>
                )}
              </div>
            )}
            <a
              href={mapUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#D9580E] hover:underline"
            >
              <MapPin className="h-3.5 w-3.5" /> Open Route in Google Maps
            </a>
          </div>

          {/* Items & Total */}
          <div className="rounded-2xl border border-[#E9B949]/30 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#7C4321]">
              <span>Items ({order.items?.length || 0})</span>
              <span>{formatDateTime(order.created_at)}</span>
            </div>
            <ul className="mt-2 divide-y divide-[#E9B949]/15 text-sm">
              {(order.items || []).map((it) => (
                <li key={it.id} className="flex justify-between py-1.5">
                  <span className="text-[#452310]">{it.quantity}× {it.product_name}</span>
                  <span className="font-semibold">{formatINR(it.line_total)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-center justify-between border-t border-[#E9B949]/30 pt-2 text-base font-extrabold text-[#31180B]">
              <span>Total ({order.payment_method?.toUpperCase()} • {order.payment_status})</span>
              <span>{formatINR(order.total_amount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
