import { integrations } from '../config.js';
import { sqliteAdapter } from './sqlite.js';
import { supabaseAdapter } from './supabase.js';

export const db = integrations.supabase ? supabaseAdapter : sqliteAdapter;

export function nowIso() {
  return new Date().toISOString();
}

export async function logActivity({ user, action, entityType, entityId, details = {} }) {
  try {
    await db.insert('activity_logs', {
      user_id: user?.id || null,
      user_email: user?.email || null,
      role: user?.role || 'system',
      action,
      entity_type: entityType || null,
      entity_id: entityId || null,
      details,
      created_at: nowIso(),
    });
  } catch (err) {
    console.warn('Activity log skipped:', err.message);
  }
}

export const ALL_TABLES = [
  'users',
  'categories',
  'products',
  'inventory',
  'addresses',
  'delivery_personnel',
  'coupons',
  'offers',
  'orders',
  'order_items',
  'payments',
  'delivery_assignments',
  'cake_bookings',
  'reviews',
  'feedback',
  'complaints',
  'notifications',
  'loyalty_points',
  'wishlists',
  'recently_viewed',
  'activity_logs',
];
