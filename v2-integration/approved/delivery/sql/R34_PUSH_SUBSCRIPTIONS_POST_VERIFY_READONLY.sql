-- ============================================================================
-- POST-VERIFY SOLO LECTURA · R34 · SUSCRIPCIONES WEB PUSH
-- Proyecto objetivo: lbabocnkvdxjuddbaarn
-- ============================================================================

select
  to_regclass('public.push_subscriptions') is not null as has_table,
  (select relrowsecurity from pg_class where oid = 'public.push_subscriptions'::regclass) as rls_enabled,
  (select count(*) from pg_policies where schemaname = 'public' and tablename = 'push_subscriptions') as policy_count,
  (select count(*) from pg_constraint where conrelid = 'public.push_subscriptions'::regclass and conname = 'push_subscriptions_user_endpoint_uniq') as has_unique_endpoint;
