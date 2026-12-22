import { config } from '../config.js';
import { db, nowIso } from '../db/index.js';
import { notifyUser } from './notifications.js';

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function generateOtp() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export async function autoAssignDeliveryPartner(order, { excludeIds = [] } = {}) {
  if (order.fulfillment_type !== 'delivery') return null;

  const existing = await db.findOne('delivery_assignments', { order_id: order.id });
  const riders = await db.list('delivery_personnel');
  const candidates = riders.filter(
    (r) => r.is_online && r.is_available && !excludeIds.includes(r.id)
  );
  if (!candidates.length) return null;

  const targetLat = order.address_snapshot?.lat || config.bakery.lat;
  const targetLng = order.address_snapshot?.lng || config.bakery.lng;

  candidates.sort((a, b) => {
    const distA = haversineKm(a.current_lat || config.bakery.lat, a.current_lng || config.bakery.lng, targetLat, targetLng);
    const distB = haversineKm(b.current_lat || config.bakery.lat, b.current_lng || config.bakery.lng, targetLat, targetLng);
    return distA - distB;
  });

  const best = candidates[0];
  const distanceKm = Number(
    haversineKm(best.current_lat || config.bakery.lat, best.current_lng || config.bakery.lng, targetLat, targetLng).toFixed(1)
  );
  const etaMinutes = Math.max(15, Math.round(12 + distanceKm * 4.5));
  const payload = {
    order_id: order.id,
    delivery_person_id: best.id,
    status: 'assigned',
    distance_km: distanceKm,
    eta_minutes: etaMinutes,
    otp_verified: false,
    rejection_reason: null,
    assigned_at: nowIso(),
    accepted_at: null,
  };

  const assignment = existing
    ? await db.update('delivery_assignments', { id: existing.id }, payload)
    : await db.insert('delivery_assignments', payload);

  const riderUser = await db.findOne('users', { id: best.user_id });
  if (riderUser) {
    await notifyUser({
      user: riderUser,
      title: `New Delivery Assignment: ${order.order_number}`,
      message: `Deliver to ${order.address_snapshot?.line1 || 'Customer address'} (${distanceKm} km, ETA ${etaMinutes} mins).`,
      type: 'delivery',
      meta: { orderId: order.id, orderNumber: order.order_number },
    });
  }

  return { assignment, rider: best, riderUser };
}
