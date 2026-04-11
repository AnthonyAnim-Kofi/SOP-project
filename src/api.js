/**
 * QuickPOS API – 100% Supabase
 *
 * Simple CRUD  → Supabase JS client directly
 * User CRUD    → Supabase Edge Function (manage-users)
 * Sales        → create_sale PostgreSQL RPC (handles Paystack client-side)
 * Backup       → backup_import / backup_reset RPCs + direct table queries
 */

import { supabase } from './lib/supabase';

/* ── Case helpers ─────────────────────────────────────────────────────────── */
function snakeToCamel(s) { return s.replace(/_([a-z])/g, (_, c) => c.toUpperCase()); }
function camelToSnake(s) { return s.replace(/([A-Z])/g, '_$1').toLowerCase(); }

function toCamel(obj) {
  if (Array.isArray(obj)) return obj.map(toCamel);
  if (obj !== null && typeof obj === 'object' && !(obj instanceof Date))
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [snakeToCamel(k), toCamel(v)]));
  return obj;
}

function toSnake(obj) {
  if (Array.isArray(obj)) return obj.map(toSnake);
  if (obj !== null && typeof obj === 'object' && !(obj instanceof Date))
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [camelToSnake(k), v]));
  return obj;
}

async function sbQuery(fn) {
  const { data, error } = await fn;
  if (error) throw new Error(error.message);
  return toCamel(data);
}

/* ── Edge Function helper ─────────────────────────────────────────────────── */
const EDGE_BASE = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;

async function edgeFn(method, path, body = null) {
  const { data: { session } } = await supabase.auth.getSession();
  const headers = { 'Content-Type': 'application/json' };
  if (session?.access_token) headers['Authorization'] = `Bearer ${session.access_token}`;

  const res  = await fetch(`${EDGE_BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : null });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Edge function error (${res.status})`);
  return json;
}

/* ── Auth ─────────────────────────────────────────────────────────────────── */
async function login(username, password) {
  const email = `${username}@quickpos.internal`;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error('Invalid username or password');

  const { data: profile } = await supabase
    .from('profiles').select('id, username, full_name, role').eq('id', data.user.id).single();

  const user = { id: profile.id, username: profile.username, fullName: profile.full_name, role: profile.role };
  localStorage.setItem('pos_user', JSON.stringify(user));
  return { token: data.session.access_token, user };
}

async function me() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Not authenticated');
  const { data: profile } = await supabase
    .from('profiles').select('id, username, full_name, role').eq('id', user.id).single();
  return { id: profile.id, username: profile.username, fullName: profile.full_name, role: profile.role };
}

/* ── Products ─────────────────────────────────────────────────────────────── */
const products = {
  list:   ()        => sbQuery(supabase.from('products').select('*').order('name')),
  get:    (id)      => sbQuery(supabase.from('products').select('*').eq('id', id).single()),
  create: (body)    => sbQuery(supabase.from('products').insert(toSnake(body)).select().single()),
  update: (id, b)   => sbQuery(supabase.from('products').update(toSnake(b)).eq('id', id).select().single()),
  delete: (id)      => sbQuery(supabase.from('products').delete().eq('id', id)),
};

/* ── Customers ────────────────────────────────────────────────────────────── */
const customers = {
  list:   ()       => sbQuery(supabase.from('customers').select('*').order('name')),
  create: (body)   => sbQuery(supabase.from('customers').insert(toSnake(body)).select().single()),
  update: (id, b)  => sbQuery(supabase.from('customers').update(toSnake(b)).eq('id', id).select().single()),
  delete: (id)     => sbQuery(supabase.from('customers').delete().eq('id', id)),
};

/* ── Inventory ────────────────────────────────────────────────────────────── */
const inventory = {
  list:   () => sbQuery(supabase.from('inventory').select('*').order('id', { ascending: false })),
  adjust: (productId, adjustment, reason) =>
    sbQuery(supabase.rpc('adjust_inventory', {
      p_product_id: productId, p_adjustment: adjustment,
      p_reason: reason || 'Manual adjustment',
    })),
};

/* ── Sales ────────────────────────────────────────────────────────────────── */
const sales = {
  list:     ()   => sbQuery(supabase.from('sales').select('*').order('id', { ascending: false })),
  get:      (id) => sbQuery(supabase.from('sales').select('*, sale_items(*), payments(*)').eq('id', id).single()),
  items:    ()   => sbQuery(supabase.from('sale_items').select('*')),
  payments: ()   => sbQuery(supabase.from('payments').select('*')),

  create: (body) => sbQuery(supabase.rpc('create_sale', {
    p_items:          JSON.stringify(body.items),
    p_splits:         JSON.stringify(body.splits || []),
    p_customer_id:    body.customerId || null,
    p_subtotal:       body.subtotal   || 0,
    p_tax:            body.tax        || 0,
    p_discount:       body.discount   || 0,
    p_total:          body.total,
    p_payment_method: body.paymentMethod || 'cash',
  })),
};

/* ── Users (via Edge Function) ────────────────────────────────────────────── */
const users = {
  list:           ()        => edgeFn('GET',    '/manage-users'),
  create:         (body)    => edgeFn('POST',   '/manage-users', body),
  update:         (id, b)   => edgeFn('PUT',    `/manage-users/${id}`, b),
  changePassword: (id, b)   => edgeFn('PUT',    `/manage-users/${id}/password`, b),
  delete:         (id)      => edgeFn('DELETE', `/manage-users/${id}`),
};

/* ── Backup ───────────────────────────────────────────────────────────────── */
const backup = {
  stats: async () => {
    const tables = ['products','customers','sales','sale_items','inventory','payments','profiles'];
    const counts = await Promise.all(
      tables.map(t => supabase.from(t).select('*', { count: 'exact', head: true }).then(({ count }) => [t, count]))
    );
    const m = Object.fromEntries(counts);
    return { users: m.profiles, products: m.products, customers: m.customers,
             sales: m.sales, saleItems: m.sale_items, inventory: m.inventory, payments: m.payments };
  },

  export: async () => {
    const [p, c, s, si, inv, pay, prof] = await Promise.all([
      supabase.from('products').select('*'),
      supabase.from('customers').select('*'),
      supabase.from('sales').select('*'),
      supabase.from('sale_items').select('*'),
      supabase.from('inventory').select('*'),
      supabase.from('payments').select('*'),
      supabase.from('profiles').select('id, username, full_name, role, created_at'),
    ]);
    return { users: prof.data, products: p.data, customers: c.data, sales: s.data,
             saleItems: si.data, inventory: inv.data, payments: pay.data,
             exportDate: new Date().toISOString() };
  },

  import: (data) => sbQuery(supabase.rpc('backup_import', { p_data: JSON.stringify(data) })),
  reset:  ()     => sbQuery(supabase.rpc('backup_reset')),
};

/* ── Path-based router (keeps existing page calls unchanged) ──────────────── */
function parsePath(path) {
  const parts = path.replace(/^\//, '').split('/');
  return { resource: parts[0], id: parts[1] || null, sub: parts[2] || null };
}

async function get(path) {
  const { resource, id, sub } = parsePath(path);
  if (resource === 'products')  return id ? products.get(id) : products.list();
  if (resource === 'customers') return customers.list();
  if (resource === 'inventory') return inventory.list();
  if (resource === 'sales') {
    if (id === 'data' && sub === 'items')    return sales.items();
    if (id === 'data' && sub === 'payments') return sales.payments();
    if (id) return sales.get(id);
    return sales.list();
  }
  if (resource === 'users')  return users.list();
  if (resource === 'backup') {
    if (id === 'stats')  return backup.stats();
    if (id === 'export') return backup.export();
  }
  throw new Error(`Unknown GET: ${path}`);
}

async function post(path, body) {
  const { resource, id } = parsePath(path);
  if (resource === 'products')  return products.create(body);
  if (resource === 'customers') return customers.create(body);
  if (resource === 'inventory' && id === 'adjust')
    return inventory.adjust(body.productId, body.adjustment, body.reason);
  if (resource === 'sales')  return sales.create(body);
  if (resource === 'users')  return users.create(body);
  if (resource === 'backup') {
    if (id === 'import') return backup.import(body);
    if (id === 'reset')  return backup.reset();
  }
  throw new Error(`Unknown POST: ${path}`);
}

async function put(path, body) {
  const { resource, id, sub } = parsePath(path);
  if (resource === 'products')  return products.update(id, body);
  if (resource === 'customers') return customers.update(id, body);
  if (resource === 'users') {
    if (sub === 'password') return users.changePassword(id, body);
    return users.update(id, body);
  }
  throw new Error(`Unknown PUT: ${path}`);
}

async function del(path) {
  const { resource, id } = parsePath(path);
  if (resource === 'products')  return products.delete(id);
  if (resource === 'customers') return customers.delete(id);
  if (resource === 'users')     return users.delete(id);
  throw new Error(`Unknown DELETE: ${path}`);
}

const api = { get, post, put, delete: del, login, me };
export default api;
