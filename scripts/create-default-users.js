/**
 * Creates the three default QuickPOS staff accounts via the Supabase Admin API.
 * Run AFTER executing supabase/cleanup_bad_users.sql in the SQL Editor.
 *
 *   node --env-file=.env scripts/create-default-users.js
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl    = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('\n  ❌  Fill in SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env\n');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEFAULT_USERS = [
  { username: 'admin',   fullName: 'System Administrator', role: 'admin',   password: 'admin123' },
  { username: 'manager', fullName: 'Store Manager',        role: 'manager', password: 'admin123' },
  { username: 'cashier', fullName: 'Default Cashier',      role: 'cashier', password: 'admin123' },
];

async function createUser({ username, fullName, role, password }) {
  const email = `${username}@quickpos.internal`;

  // Create via Admin API — handles hashing + identity row automatically
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      username,
      full_name:      fullName,
      role,
      plain_password: password,
    },
  });

  if (error) {
    // If the user already exists, update their password instead
    if (error.message?.toLowerCase().includes('already')) {
      console.log(`  ↻  Exists, skipping: ${username}`);
      return;
    }
    throw error;
  }

  const userId = data.user.id;

  // Upsert profile (trigger should have done this already, but be safe)
  const { error: pErr } = await supabase
    .from('profiles')
    .upsert(
      { id: userId, username, full_name: fullName, role, plain_password: password },
      { onConflict: 'id' }
    );

  if (pErr) {
    console.warn(`  ⚠️  Profile warning for ${username}: ${pErr.message}`);
  } else {
    console.log(`  ✅  Created: ${username}  (${email})`);
  }
}

console.log('\n  QuickPOS – Creating default staff accounts...\n');

for (const user of DEFAULT_USERS) {
  try {
    await createUser(user);
  } catch (err) {
    console.error(`  ❌  Failed: ${user.username} — ${err.message}`);
  }
}

console.log('\n  Login with:  username: admin   password: admin123\n');
