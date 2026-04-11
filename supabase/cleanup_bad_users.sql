-- ─────────────────────────────────────────────────────────────────────────────
-- STEP 1: Run this in Supabase SQL Editor
-- STEP 2: Confirm final SELECT returns remaining_users = 0
-- STEP 3: Run in terminal: npm run setup:users
-- ─────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  bad_ids TEXT[];
BEGIN
  -- Collect the IDs of malformed users as text to avoid type-cast issues
  SELECT ARRAY(SELECT id::text FROM auth.users WHERE email LIKE '%@quickpos.internal')
  INTO bad_ids;

  IF array_length(bad_ids, 1) IS NULL THEN
    RAISE NOTICE 'No quickpos.internal users found — nothing to delete.';
    RETURN;
  END IF;

  RAISE NOTICE 'Deleting % user(s)...', array_length(bad_ids, 1);

  DELETE FROM auth.mfa_factors    WHERE user_id::text = ANY(bad_ids);
  DELETE FROM auth.sessions       WHERE user_id::text = ANY(bad_ids);
  DELETE FROM auth.refresh_tokens WHERE user_id::text = ANY(bad_ids);
  DELETE FROM auth.identities     WHERE user_id::text = ANY(bad_ids);
  DELETE FROM public.profiles     WHERE id::text      = ANY(bad_ids);
  DELETE FROM auth.users          WHERE id::text      = ANY(bad_ids);

  RAISE NOTICE 'Done. All malformed users removed.';
END $$;

-- Must return 0
SELECT COUNT(*) AS remaining_users
FROM auth.users
WHERE email LIKE '%@quickpos.internal';
