import { db, nowIso } from '../db/index.js';

export async function awardLoyaltyPoints({ userId, orderId = null, points, type = 'earned', description }) {
  if (!userId || !points) return null;
  const user = await db.findOne('users', { id: userId });
  if (!user) return null;
  const newBalance = Math.max(0, Number(user.loyalty_points || 0) + Number(points));
  await db.update('users', { id: userId }, { loyalty_points: newBalance, updated_at: nowIso() });
  return db.insert('loyalty_points', {
    user_id: userId,
    order_id: orderId,
    points: Number(points),
    type,
    description,
    created_at: nowIso(),
  });
}

export function pointsToDiscount(points) {
  // 1 point = ₹0.50 discount (max enforced at checkout)
  return Math.floor(Math.max(0, Number(points || 0)) * 0.5);
}
