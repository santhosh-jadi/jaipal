import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import { config, integrations } from '../config.js';

let supabaseClient = null;

export function getSupabaseClient() {
  if (!integrations.supabase) return null;
  if (!supabaseClient) {
    supabaseClient = createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return supabaseClient;
}

export async function uploadToSupabaseStorage(buffer, fileName, contentType) {
  const client = getSupabaseClient();
  if (!client) return null;
  const bucket = config.supabaseBucket;
  const path = `uploads/${Date.now()}-${fileName}`;
  const { error } = await client.storage.from(bucket).upload(path, buffer, {
    contentType,
    upsert: true,
  });
  if (error) throw new Error(`Supabase storage upload failed: ${error.message}`);
  const { data } = client.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export const supabaseAdapter = {
  mode: 'supabase',
  async list(table, { eq, order, limit, search, searchColumns } = {}) {
    const client = getSupabaseClient();
    let q = client.from(table).select('*');
    if (eq) {
      for (const [k, v] of Object.entries(eq)) {
        if (v === undefined) continue;
        if (v === null) q = q.is(k, null);
        else q = q.eq(k, v);
      }
    }
    if (search && searchColumns?.length) {
      const escaped = String(search).replace(/,/g, ' ');
      q = q.or(searchColumns.map((c) => `${c}.ilike.%${escaped}%`).join(','));
    }
    if (order?.column) {
      q = q.order(order.column, { ascending: Boolean(order.ascending) });
    }
    if (limit) q = q.limit(Number(limit));
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  },

  async findOne(table, eq) {
    const rows = await this.list(table, { eq, limit: 1 });
    return rows[0] || null;
  },

  async insert(table, data) {
    const client = getSupabaseClient();
    const row = { ...data };
    if (!row.id) row.id = crypto.randomUUID();
    const { data: inserted, error } = await client.from(table).insert(row).select('*').single();
    if (error) throw error;
    return inserted;
  },

  async update(table, eq, patch) {
    const client = getSupabaseClient();
    let q = client.from(table).update(patch);
    for (const [k, v] of Object.entries(eq || {})) {
      if (v === undefined) continue;
      if (v === null) q = q.is(k, null);
      else q = q.eq(k, v);
    }
    const { data, error } = await q.select('*').limit(1);
    if (error) throw error;
    return data?.[0] || null;
  },

  async updateMany(table, eq, patch) {
    const client = getSupabaseClient();
    let q = client.from(table).update(patch);
    for (const [k, v] of Object.entries(eq || {})) {
      if (v === undefined) continue;
      q = q.eq(k, v);
    }
    const { data, error } = await q.select('id');
    if (error) throw error;
    return data?.length || 0;
  },

  async remove(table, eq) {
    const client = getSupabaseClient();
    let q = client.from(table).delete();
    for (const [k, v] of Object.entries(eq || {})) {
      if (v === undefined) continue;
      q = q.eq(k, v);
    }
    const { data, error } = await q.select('id');
    if (error) throw error;
    return data?.length || 0;
  },

  async count(table, eq) {
    const client = getSupabaseClient();
    let q = client.from(table).select('id', { count: 'exact', head: true });
    for (const [k, v] of Object.entries(eq || {})) {
      if (v === undefined) continue;
      q = q.eq(k, v);
    }
    const { count, error } = await q;
    if (error) throw error;
    return count || 0;
  },
};
