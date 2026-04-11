import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );

  // Verify caller
  const token = req.headers.get('Authorization')?.replace('Bearer ', '');
  if (!token) return json({ error: 'Authentication required' }, 401);

  const { data: { user }, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !user) return json({ error: 'Invalid token' }, 401);

  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  // Parse URL path robustly — works whether Supabase passes the full path
  // (/functions/v1/manage-users/...) or just the sub-path (/manage-users/...)
  const url     = new URL(req.url);
  const fnName  = 'manage-users';
  const fnIdx   = url.pathname.indexOf(fnName);
  const subPath = fnIdx >= 0 ? url.pathname.slice(fnIdx + fnName.length) : url.pathname;
  const parts   = subPath.replace(/^\//, '').split('/').filter(Boolean);
  const userId  = parts[0] || null;
  const isSub   = parts[1] === 'password';

  // ── GET /manage-users ── list all users (admin only) ─────────────────────
  if (req.method === 'GET' && !userId) {
    if (profile?.role !== 'admin') return json({ error: 'Admin required' }, 403);
    const { data, error } = await admin
      .from('profiles')
      .select('id, username, full_name, plain_password, role, created_at')
      .order('created_at');
    if (error) return json({ error: error.message }, 500);
    return json(data.map(u => ({
      id: u.id, username: u.username, fullName: u.full_name,
      plainPassword: u.plain_password, role: u.role, createdAt: u.created_at,
    })));
  }

  // ── POST /manage-users ── create user (admin only) ───────────────────────
  if (req.method === 'POST' && !userId) {
    if (profile?.role !== 'admin') return json({ error: 'Admin required' }, 403);
    const { username, fullName, role, password } = await req.json();
    if (!username || !fullName || !password) return json({ error: 'username, fullName, and password required' }, 400);

    const { data: existing } = await admin.from('profiles').select('id').eq('username', username).maybeSingle();
    if (existing) return json({ error: 'Username already taken' }, 409);

    const { data, error } = await admin.auth.admin.createUser({
      email: `${username}@quickpos.internal`,
      password,
      email_confirm: true,
      user_metadata: { username, full_name: fullName, role: role || 'cashier', plain_password: password },
    });
    if (error) return json({ error: error.message }, 500);

    // Small wait for trigger, then upsert profile explicitly
    await new Promise(r => setTimeout(r, 300));
    await admin.from('profiles').upsert(
      { id: data.user.id, username, full_name: fullName, role: role || 'cashier', plain_password: password },
      { onConflict: 'id' },
    );

    const { data: p } = await admin.from('profiles').select('*').eq('id', data.user.id).single();
    return json({ id: p.id, username: p.username, fullName: p.full_name, plainPassword: p.plain_password, role: p.role, createdAt: p.created_at }, 201);
  }

  // ── PUT /manage-users/:id/password ── change password ────────────────────
  if (req.method === 'PUT' && userId && isSub) {
    const isSelf  = user.id === userId;
    const isAdmin = profile?.role === 'admin';
    if (!isSelf && !isAdmin) return json({ error: 'Cannot change another user\'s password' }, 403);

    const { currentPassword, newPassword } = await req.json();
    if (!newPassword || newPassword.length < 4) return json({ error: 'Password must be at least 4 characters' }, 400);

    if (isSelf && currentPassword) {
      const { data: p } = await admin.from('profiles').select('plain_password').eq('id', userId).single();
      if (p?.plain_password && p.plain_password !== currentPassword) {
        return json({ error: 'Current password is incorrect' }, 400);
      }
    }

    const { error } = await admin.auth.admin.updateUserById(userId, { password: newPassword });
    if (error) return json({ error: error.message }, 500);
    await admin.from('profiles').update({ plain_password: newPassword }).eq('id', userId);
    return json({ success: true, message: 'Password updated' });
  }

  // ── PUT /manage-users/:id ── update user (admin only) ────────────────────
  if (req.method === 'PUT' && userId && !isSub) {
    if (profile?.role !== 'admin') return json({ error: 'Admin required' }, 403);
    const { username, fullName, role, password } = await req.json();

    const updates: Record<string, unknown> = {};
    if (username) updates.username   = username;
    if (fullName) updates.full_name  = fullName;
    if (role)     updates.role       = role;
    if (password) updates.plain_password = password;

    await admin.from('profiles').update(updates).eq('id', userId);

    if (password) await admin.auth.admin.updateUserById(userId, { password });
    if (username) await admin.auth.admin.updateUserById(userId, { email: `${username}@quickpos.internal` });

    const { data: p } = await admin.from('profiles').select('*').eq('id', userId).single();
    return json({ id: p.id, username: p.username, fullName: p.full_name, plainPassword: p.plain_password, role: p.role, createdAt: p.created_at });
  }

  // ── DELETE /manage-users/:id ── delete user (admin only) ─────────────────
  if (req.method === 'DELETE' && userId) {
    if (profile?.role !== 'admin') return json({ error: 'Admin required' }, 403);
    if (user.id === userId) return json({ error: 'Cannot delete your own account' }, 400);
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) return json({ error: error.message }, 500);
    return json({ success: true });
  }

  return json({ error: 'Not found' }, 404);
});
