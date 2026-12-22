export function formatINR(val) {
  const n = Number(val || 0);
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export const ORDER_STATUS_META = {
  order_placed: { label: 'Order Placed', color: 'bg-amber-100 text-amber-800 border-amber-200', step: 0 },
  order_accepted: { label: 'Order Accepted', color: 'bg-orange-100 text-orange-800 border-orange-200', step: 1 },
  preparing: { label: 'Preparing', color: 'bg-yellow-100 text-yellow-800 border-yellow-300', step: 2 },
  ready_for_pickup: { label: 'Ready for Pickup', color: 'bg-sky-100 text-sky-800 border-sky-200', step: 3 },
  out_for_delivery: { label: 'Out for Delivery', color: 'bg-indigo-100 text-indigo-800 border-indigo-200', step: 4 },
  delivered: { label: 'Delivered', color: 'bg-emerald-100 text-emerald-800 border-emerald-200', step: 5 },
  cancelled: { label: 'Cancelled', color: 'bg-rose-100 text-rose-800 border-rose-200', step: -1 },
};

export const TIME_SLOT_META = {
  morning: { label: 'Morning – Breakfast', range: '6:00 AM – 11:30 AM', emoji: '🌅', short: 'Morning' },
  afternoon: { label: 'Afternoon – Fast Food', range: '11:30 AM – 4:30 PM', emoji: '☀️', short: 'Afternoon' },
  evening: { label: 'Evening – Snacks', range: '4:30 PM – 10:30 PM', emoji: '🌆', short: 'Evening' },
  all_day: { label: 'All Day', range: '6:00 AM – 10:30 PM', emoji: '✨', short: 'All Day' },
};

export function getDashboardPath(role) {
  switch (role) {
    case 'owner':
      return '/owner';
    case 'admin':
      return '/admin';
    case 'delivery':
      return '/delivery';
    default:
      return '/dashboard';
  }
}

export function getCurrentLocalSlot() {
  const hour = new Date().getHours() + new Date().getMinutes() / 60;
  if (hour >= 5 && hour < 11.5) return 'morning';
  if (hour >= 11.5 && hour < 16.5) return 'afternoon';
  return 'evening';
}

export function discountPercent(price, discountPrice) {
  if (!discountPrice || discountPrice >= price) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
}
