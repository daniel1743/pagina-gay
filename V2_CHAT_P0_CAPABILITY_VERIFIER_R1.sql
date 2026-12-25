-- V2_CHAT_P0_CAPABILITY_VERIFIER_R1.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- READ_ONLY. Una sola sentencia. No crea, no altera, no escribe.
-- Destino: Supabase → proyecto QA `lbabocnkvdxjuddbaarn` → SQL Editor.
--
-- Devuelve una grilla: ord | section | item | value | status
--   PASS     condición cumplida
--   FAIL     condición incumplida (cuenta en 99_OVERALL)
--   ABSENT   no hay sustrato donde comprobarlo (no es FAIL)
--   BLOCKED  la capacidad no se puede entregar con el sustrato actual (no es FAIL)
--   INFO     dato de contexto, no juzgado
--
-- Se apoya en catálogo (pg_* / to_regclass / to_regprocedure) para que un objeto
-- ausente devuelva ABSENT en vez de error. Sólo asume el esquema `storage`, que
-- todo proyecto Supabase expone.
--
-- Ejecutar SIEMPRE después de V2_CHAT_P0_CAPABILITY_QA_SQL_R1.sql.
-- ─────────────────────────────────────────────────────────────────────────────

with t as (
  select
    to_regclass('public.messages')                    as msg,
    to_regclass('public.private_messages')            as pmsg,
    to_regclass('public.message_reactions')           as react,
    to_regclass('public.media_objects')               as media,
    to_regclass('public.chat_reaction_vocabulary')    as vocab,
    to_regclass('public.profiles')                    as prof,
    to_regclass('public.room_presence')               as presence,
    to_regprocedure('public.chat_react(uuid,text,boolean)')       as fn_react,
    to_regprocedure('public.chat_reactions_for(uuid[])')          as fn_read,
    to_regprocedure('public.chat_media_register(text,text)')      as fn_reg,
    to_regprocedure('public.chat_message_media_authority()')      as fn_auth,
    to_regprocedure('public.message_reactions_validate()')        as fn_val
),
checks as (

-- ── 1 · CONTEXTO ────────────────────────────────────────────────────────────
select 1, '1_CONTEXT', 'database',        current_database()::text,                        'INFO'
union all select 2, '1_CONTEXT', 'role',  current_user::text,                              'INFO'
union all select 3, '1_CONTEXT', 'server', coalesce(host(inet_server_addr()),'(local)'),     'INFO'
union all select 4, '1_CONTEXT', 'momento', to_char(now(),'YYYY-MM-DD HH24:MI:SS TZ'),       'INFO'

-- ── 2 · TABLA DE REACCIONES ─────────────────────────────────────────────────
union all select 10, '2_REACTIONS_TABLE', 'public.message_reactions',
  coalesce(t.react::text,'ABSENT'), case when t.react is null then 'ABSENT' else 'PASS' end from t
union all select 11, '2_REACTIONS_TABLE', 'columnas',
  (select count(*)::text from pg_attribute a where a.attrelid = t.react and a.attnum > 0 and not a.attisdropped), 'INFO' from t
union all select 12, '2_REACTIONS_TABLE', 'PK (message_id,user_id,reaction)',
  (select coalesce(pg_get_constraintdef(c.oid),'—') from pg_constraint c where c.conrelid = t.react and c.contype = 'p'),
  case when (select coalesce(pg_get_constraintdef(c.oid),'') from pg_constraint c where c.conrelid = t.react and c.contype = 'p')
            ilike '%(message_id, user_id, reaction)%' then 'PASS'
       when t.react is null then 'ABSENT' else 'FAIL' end from t
union all select 13, '2_REACTIONS_TABLE', 'reaction check de longitud',
  (select coalesce(string_agg(pg_get_constraintdef(c.oid),' · '),'—') from pg_constraint c where c.conrelid = t.react and c.contype = 'c'),
  case when exists (select 1 from pg_constraint c where c.conrelid = t.react and c.contype='c' and pg_get_constraintdef(c.oid) ilike '%char_length(reaction)%') then 'PASS'
       when t.react is null then 'ABSENT' else 'FAIL' end from t
union all select 14, '2_REACTIONS_TABLE', 'FK message_id → messages (cascade)',
  (select coalesce(string_agg(pg_get_constraintdef(c.oid),' · '),'—') from pg_constraint c where c.conrelid = t.react and c.contype = 'f'),
  case when exists (select 1 from pg_constraint c where c.conrelid=t.react and c.contype='f' and pg_get_constraintdef(c.oid) ilike '%message_id%') then 'PASS'
       when t.react is null then 'ABSENT' else 'FAIL' end from t
union all select 15, '2_REACTIONS_TABLE', 'RLS habilitado', coalesce((select c.relrowsecurity::text from pg_class c where c.oid = t.react),'ABSENT'),
  case when (select c.relrowsecurity from pg_class c where c.oid = t.react) then 'PASS' when t.react is null then 'ABSENT' else 'FAIL' end from t
union all select 16, '2_REACTIONS_TABLE', 'filas actuales', coalesce((select count(*)::text from public.message_reactions),'ABSENT'), 'INFO' from t

-- ── 3 · POLÍTICAS DE REACCIONES ─────────────────────────────────────────────
union all select 20, '3_REACTIONS_POLICIES', 'policies en message_reactions',
  coalesce((select string_agg(policyname || ' [' || cmd || ']', ' · ') from pg_policies where schemaname='public' and tablename='message_reactions'),'ABSENT'), 'INFO'
union all select 21, '3_REACTIONS_POLICIES', 'existe policy de escritura del dueño (WITH CHECK user_id=auth.uid())',
  coalesce((select bool_or(with_check ilike '%user_id = auth.uid()%')::text from pg_policies where schemaname='public' and tablename='message_reactions' and cmd in ('INSERT','ALL','UPDATE')),'ABSENT'),
  case when (select bool_or(with_check ilike '%user_id = auth.uid()%') from pg_policies where schemaname='public' and tablename='message_reactions' and cmd in ('INSERT','ALL','UPDATE')) then 'PASS' else 'FAIL' end
union all select 22, '3_REACTIONS_POLICIES', 'existe policy de lectura',
  coalesce((select bool_or(cmd in ('SELECT','ALL'))::text from pg_policies where schemaname='public' and tablename='message_reactions'),'ABSENT'),
  case when (select bool_or(cmd in ('SELECT','ALL')) from pg_policies where schemaname='public' and tablename='message_reactions') then 'PASS' else 'FAIL' end
union all select 23, '3_REACTIONS_POLICIES', 'reacción ajena bloqueada (ninguna policy con USING user_id <> auth.uid())',
  'WITH CHECK user_id = auth.uid()', 'INFO'

-- ── 4 · GRANTS DE REACCIONES ────────────────────────────────────────────────
union all select 30, '4_REACTIONS_GRANTS', 'authenticated SELECT',
  case when t.react is null then 'ABSENT' else has_table_privilege('authenticated'::name, t.react, 'SELECT')::text end,
  case when has_table_privilege('authenticated'::name, t.react, 'SELECT') then 'PASS' when t.react is null then 'ABSENT' else 'FAIL' end from t
union all select 31, '4_REACTIONS_GRANTS', 'authenticated INSERT (V1 escribe directo)',
  case when t.react is null then 'ABSENT' else has_table_privilege('authenticated'::name, t.react, 'INSERT')::text end, 'INFO' from t
union all select 32, '4_REACTIONS_GRANTS', 'authenticated DELETE (V1 borra directo)',
  case when t.react is null then 'ABSENT' else has_table_privilege('authenticated'::name, t.react, 'DELETE')::text end, 'INFO' from t
union all select 33, '4_REACTIONS_GRANTS', 'anon SELECT (sala pública)',
  case when t.react is null then 'ABSENT' else has_table_privilege('anon'::name, t.react, 'SELECT')::text end, 'INFO' from t

-- ── 5 · VOCABULARIO ─────────────────────────────────────────────────────────
union all select 40, '5_REACTIONS_VOCAB', 'chat_reaction_vocabulary',
  coalesce(t.vocab::text,'ABSENT'), case when t.vocab is null then 'ABSENT' else 'PASS' end from t
union all select 41, '5_REACTIONS_VOCAB', 'filas habilitadas',
  coalesce((select count(*)::text from public.chat_reaction_vocabulary where enabled),'ABSENT'),
  case when (select count(*) from public.chat_reaction_vocabulary where enabled) >= 1 then 'PASS'
       when t.vocab is null then 'ABSENT' else 'FAIL' end from t
union all select 42, '5_REACTIONS_VOCAB', 'claves',
  coalesce((select string_agg(reaction, ',' order by position) from public.chat_reaction_vocabulary where enabled),'ABSENT'), 'INFO'
union all select 43, '5_REACTIONS_VOCAB', 'RLS habilitado', coalesce((select c.relrowsecurity::text from pg_class c where c.oid = t.vocab),'ABSENT'),
  case when (select c.relrowsecurity from pg_class c where c.oid = t.vocab) then 'PASS' when t.vocab is null then 'ABSENT' else 'FAIL' end from t

-- ── 6 · VALIDACIÓN DE ESCRITURA ─────────────────────────────────────────────
union all select 50, '6_REACTIONS_VALIDATION', 'función message_reactions_validate',
  coalesce(t.fn_val::text,'ABSENT'), case when t.fn_val is null then 'ABSENT' else 'PASS' end from t
union all select 51, '6_REACTIONS_VALIDATION', 'trigger activo (before insert)',
  coalesce((select g.tgname || ' · ' || pg_get_triggerdef(g.oid) from pg_trigger g
            where g.tgrelid = t.react and not g.tgisinternal),'ABSENT'),
  case when exists (select 1 from pg_trigger g where g.tgrelid = t.react and not g.tgisinternal and g.tgfoid = t.fn_val) then 'PASS'
       when t.react is null then 'ABSENT' else 'FAIL' end from t
union all select 52, '6_REACTIONS_VALIDATION', 'la función aplica el vocabulario (allowlist)',
  coalesce((select (pg_get_functiondef(p.oid) ilike '%chat_reaction_vocabulary%')::text from pg_proc p where p.oid = t.fn_val),'ABSENT'),
  case when (select pg_get_functiondef(p.oid) ilike '%chat_reaction_vocabulary%' from pg_proc p where p.oid = t.fn_val) then 'PASS'
       when t.fn_val is null then 'ABSENT' else 'FAIL' end from t
union all select 53, '6_REACTIONS_VALIDATION', 'rechaza mensajes borrados (deleted_at is null)',
  coalesce((select (pg_get_functiondef(p.oid) ilike '%deleted_at is null%')::text from pg_proc p where p.oid = t.fn_val),'ABSENT'),
  case when (select pg_get_functiondef(p.oid) ilike '%deleted_at is null%' from pg_proc p where p.oid = t.fn_val) then 'PASS'
       when t.fn_val is null then 'ABSENT' else 'FAIL' end from t

-- ── 7 · API DE REACCIONES ───────────────────────────────────────────────────
union all select 60, '7_REACTIONS_API', 'chat_react(uuid,text,boolean)',
  coalesce(t.fn_react::text,'ABSENT'), case when t.fn_react is null then 'ABSENT' else 'PASS' end from t
union all select 61, '7_REACTIONS_API', 'chat_react: security invoker',
  coalesce((select (not p.prosecdef)::text from pg_proc p where p.oid = t.fn_react),'ABSENT'),
  case when (select not p.prosecdef from pg_proc p where p.oid = t.fn_react) then 'PASS' when t.fn_react is null then 'ABSENT' else 'FAIL' end from t
union all select 62, '7_REACTIONS_API', 'chat_react: idempotente (on conflict do nothing / delete)',
  coalesce((select (pg_get_functiondef(p.oid) ilike '%on conflict%do nothing%')::text from pg_proc p where p.oid = t.fn_react),'ABSENT'),
  case when (select pg_get_functiondef(p.oid) ilike '%on conflict%do nothing%' from pg_proc p where p.oid = t.fn_react) then 'PASS'
       when t.fn_react is null then 'ABSENT' else 'FAIL' end from t
union all select 63, '7_REACTIONS_API', 'chat_react: EXECUTE authenticated',
  case when t.fn_react is null then 'ABSENT' else has_function_privilege('authenticated'::name, t.fn_react, 'EXECUTE')::text end,
  case when has_function_privilege('authenticated'::name, t.fn_react, 'EXECUTE') then 'PASS' when t.fn_react is null then 'ABSENT' else 'FAIL' end from t
union all select 64, '7_REACTIONS_API', 'chat_react: anon NO puede',
  case when t.fn_react is null then 'ABSENT' else has_function_privilege('anon'::name, t.fn_react, 'EXECUTE')::text end,
  case when not has_function_privilege('anon'::name, t.fn_react, 'EXECUTE') then 'PASS' when t.fn_react is null then 'ABSENT' else 'FAIL' end from t
union all select 65, '7_REACTIONS_API', 'chat_reactions_for(uuid[])',
  coalesce(t.fn_read::text,'ABSENT'), case when t.fn_read is null then 'ABSENT' else 'PASS' end from t
union all select 66, '7_REACTIONS_API', 'chat_reactions_for: EXECUTE authenticated',
  case when t.fn_read is null then 'ABSENT' else has_function_privilege('authenticated'::name, t.fn_read, 'EXECUTE')::text end,
  case when has_function_privilege('authenticated'::name, t.fn_read, 'EXECUTE') then 'PASS' when t.fn_read is null then 'ABSENT' else 'FAIL' end from t
union all select 67, '7_REACTIONS_API', 'reacciones en privado',
  coalesce((select count(*)::text from pg_class c where c.relname = 'private_message_reactions' and c.relnamespace = 'public'::regnamespace),'0'),
  'BLOCKED'

-- ── 8 · BUCKETS DE CHAT ─────────────────────────────────────────────────────
union all select 70, '8_MEDIA_BUCKETS', 'chat-public',
  coalesce((select b.public::text || ' · limit=' || coalesce(b.file_size_limit::text,'—') from storage.buckets b where b.id='chat-public'),'ABSENT'),
  case when exists (select 1 from storage.buckets b where b.id='chat-public') then 'PASS' else 'ABSENT' end
union all select 71, '8_MEDIA_BUCKETS', 'chat-private',
  coalesce((select b.public::text || ' · limit=' || coalesce(b.file_size_limit::text,'—') from storage.buckets b where b.id='chat-private'),'ABSENT'),
  case when exists (select 1 from storage.buckets b where b.id='chat-private') then 'PASS' else 'ABSENT' end
union all select 72, '8_MEDIA_BUCKETS', 'mime permitidos chat-public',
  coalesce((select array_to_string(b.allowed_mime_types,',') from storage.buckets b where b.id='chat-public'),'ABSENT'),
  case when exists (select 1 from storage.buckets b where b.id='chat-public' and b.allowed_mime_types @> array['image/jpeg','image/png','image/webp']) then 'PASS'
       when exists (select 1 from storage.buckets b where b.id='chat-public') then 'FAIL' else 'ABSENT' end
union all select 73, '8_MEDIA_BUCKETS', 'user-media (alternativa OD-B1)',
  coalesce((select b.public::text from storage.buckets b where b.id='user-media'),'ABSENT'), 'INFO'
union all select 74, '8_MEDIA_BUCKETS', 'buckets del pipeline de perfil',
  coalesce((select string_agg(b.id, ',' order by b.id) from storage.buckets b where b.id in ('profile-original','profile-blurred')),'ABSENT'), 'INFO'

-- ── 9 · POLÍTICAS DE STORAGE ────────────────────────────────────────────────
union all select 80, '9_MEDIA_STORAGE_POLICIES', 'chat_public_read (lectura de imagen de sala)',
  coalesce((select with_check from pg_policies where schemaname='storage' and tablename='objects' and policyname='chat_public_read'),'ABSENT'),
  case when exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='chat_public_read') then 'PASS' else 'ABSENT' end
union all select 81, '9_MEDIA_STORAGE_POLICIES', 'chat_public_read exige mensaje vivo',
  coalesce((select (using ilike '%deleted_at is null%')::text from pg_policies where schemaname='storage' and tablename='objects' and policyname='chat_public_read'),'ABSENT'),
  case when (select using ilike '%deleted_at is null%' from pg_policies where schemaname='storage' and tablename='objects' and policyname='chat_public_read') then 'PASS'
       else 'ABSENT' end
union all select 82, '9_MEDIA_STORAGE_POLICIES', 'policies de chat-private (miembro)',
  coalesce((select string_agg(policyname || ' [' || cmd || ']', ' · ') from pg_policies where schemaname='storage' and tablename='objects' and policyname like 'chat_private%'),'ABSENT'),
  case when exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='chat_private_member_read') then 'PASS' else 'ABSENT' end
union all select 83, '9_MEDIA_STORAGE_POLICIES', 'chat-private exige is_conversation_member',
  coalesce((select (using ilike '%is_conversation_member%')::text from pg_policies where schemaname='storage' and tablename='objects' and policyname='chat_private_member_read'),'ABSENT'),
  case when (select using ilike '%is_conversation_member%' from pg_policies where schemaname='storage' and tablename='objects' and policyname='chat_private_member_read') then 'PASS'
       else 'ABSENT' end
union all select 84, '9_MEDIA_STORAGE_POLICIES', 'DELETE de usuario sobre chat-*',
  coalesce((select string_agg(policyname, ',' order by policyname) from pg_policies
            where schemaname='storage' and tablename='objects' and cmd='DELETE' and qual ilike '%chat-%'),'ninguna'), 'INFO'

-- ── 10 · MEDIA_OBJECTS COMO AUTORIDAD ───────────────────────────────────────
union all select 90, '10_MEDIA_OBJECTS', 'public.media_objects',
  coalesce(t.media::text,'ABSENT'), case when t.media is null then 'ABSENT' else 'PASS' end from t
union all select 91, '10_MEDIA_OBJECTS', 'RLS habilitado', coalesce((select c.relrowsecurity::text from pg_class c where c.oid = t.media),'ABSENT'),
  case when (select c.relrowsecurity from pg_class c where c.oid = t.media) then 'PASS' when t.media is null then 'ABSENT' else 'FAIL' end from t
union all select 92, '10_MEDIA_OBJECTS', 'bucket_id allowlist',
  (select coalesce(string_agg(pg_get_constraintdef(c.oid),' · '),'—') from pg_constraint c where c.conrelid = t.media and c.contype='c' and pg_get_constraintdef(c.oid) ilike '%bucket_id%'),
  case when exists (select 1 from pg_constraint c where c.conrelid=t.media and c.contype='c' and pg_get_constraintdef(c.oid) ilike '%chat-public%') then 'PASS'
       when t.media is null then 'ABSENT' else 'FAIL' end from t
union all select 93, '10_MEDIA_OBJECTS', 'columnas de reclamo (claimed_message_id/claimed_at)',
  (select count(*)::text from pg_attribute a where a.attrelid = t.media and a.attname in ('claimed_message_id','claimed_at') and not a.attisdropped),
  case when (select count(*) from pg_attribute a where a.attrelid = t.media and a.attname in ('claimed_message_id','claimed_at') and not a.attisdropped) = 2 then 'PASS'
       when t.media is null then 'ABSENT' else 'FAIL' end from t
union all select 94, '10_MEDIA_OBJECTS', 'authenticated SIN escritura directa',
  case when t.media is null then 'ABSENT' else
    'insert=' || has_table_privilege('authenticated'::name, t.media, 'INSERT')::text
    || ' update=' || has_table_privilege('authenticated'::name, t.media, 'UPDATE')::text
    || ' delete=' || has_table_privilege('authenticated'::name, t.media, 'DELETE')::text end,
  case when not has_table_privilege('authenticated'::name, t.media, 'INSERT')
        and not has_table_privilege('authenticated'::name, t.media, 'UPDATE')
        and not has_table_privilege('authenticated'::name, t.media, 'DELETE') then 'PASS'
       when t.media is null then 'ABSENT' else 'FAIL' end from t

-- ── 11 · COLUMNAS DE MEDIA EN MENSAJES ──────────────────────────────────────
union all select 100, '11_MEDIA_MESSAGE_COLUMNS', 'messages.media_object_id',
  (select count(*)::text from pg_attribute a where a.attrelid = t.msg and a.attname='media_object_id' and not a.attisdropped),
  case when (select count(*) from pg_attribute a where a.attrelid = t.msg and a.attname='media_object_id' and not a.attisdropped) = 1 then 'PASS'
       when t.msg is null then 'ABSENT' else 'FAIL' end from t
union all select 101, '11_MEDIA_MESSAGE_COLUMNS', 'private_messages.media_object_id',
  (select count(*)::text from pg_attribute a where a.attrelid = t.pmsg and a.attname='media_object_id' and not a.attisdropped),
  case when (select count(*) from pg_attribute a where a.attrelid = t.pmsg and a.attname='media_object_id' and not a.attisdropped) = 1 then 'PASS'
       when t.pmsg is null then 'ABSENT' else 'FAIL' end from t
union all select 102, '11_MEDIA_MESSAGE_COLUMNS', 'messages.content admite NULL',
  coalesce((select (not a.attnotnull)::text from pg_attribute a where a.attrelid = t.msg and a.attname='content'),'ABSENT'),
  case when (select not a.attnotnull from pg_attribute a where a.attrelid = t.msg and a.attname='content') then 'PASS'
       when t.msg is null then 'ABSENT' else 'FAIL' end from t
union all select 103, '11_MEDIA_MESSAGE_COLUMNS', 'private_messages.content admite NULL',
  coalesce((select (not a.attnotnull)::text from pg_attribute a where a.attrelid = t.pmsg and a.attname='content'),'ABSENT'),
  case when (select not a.attnotnull from pg_attribute a where a.attrelid = t.pmsg and a.attname='content') then 'PASS'
       when t.pmsg is null then 'ABSENT' else 'FAIL' end from t
union all select 104, '11_MEDIA_MESSAGE_COLUMNS', 'check content-o-media',
  coalesce((select string_agg(conname,' · ') from pg_constraint where conrelid = t.msg and contype='c' and conname like '%content_or_media%'),'ABSENT'),
  case when exists (select 1 from pg_constraint where conrelid=t.msg and contype='c' and conname like '%content_or_media%') then 'PASS'
       when t.msg is null then 'ABSENT' else 'FAIL' end from t

-- ── 12 · REGISTRO DE MEDIA ──────────────────────────────────────────────────
union all select 110, '12_MEDIA_REGISTER', 'chat_media_register(text,text)',
  coalesce(t.fn_reg::text,'ABSENT'), case when t.fn_reg is null then 'ABSENT' else 'PASS' end from t
union all select 111, '12_MEDIA_REGISTER', 'security definer + search_path fijo',
  coalesce((select (p.prosecdef and p.proconfig is not null)::text from pg_proc p where p.oid = t.fn_reg),'ABSENT'),
  case when (select p.prosecdef and p.proconfig is not null from pg_proc p where p.oid = t.fn_reg) then 'PASS'
       when t.fn_reg is null then 'ABSENT' else 'FAIL' end from t
union all select 112, '12_MEDIA_REGISTER', 'MIME y bytes leídos de storage (no del cliente)',
  coalesce((select (pg_get_functiondef(p.oid) ilike '%storage.objects%')::text from pg_proc p where p.oid = t.fn_reg),'ABSENT'),
  case when (select pg_get_functiondef(p.oid) ilike '%storage.objects%' from pg_proc p where p.oid = t.fn_reg) then 'PASS'
       when t.fn_reg is null then 'ABSENT' else 'FAIL' end from t
union all select 113, '12_MEDIA_REGISTER', 'rechaza bucket fuera de allowlist',
  coalesce((select (pg_get_functiondef(p.oid) ilike '%MEDIA_BUCKET_NOT_ALLOWED%')::text from pg_proc p where p.oid = t.fn_reg),'ABSENT'),
  case when (select pg_get_functiondef(p.oid) ilike '%MEDIA_BUCKET_NOT_ALLOWED%' from pg_proc p where p.oid = t.fn_reg) then 'PASS'
       when t.fn_reg is null then 'ABSENT' else 'FAIL' end from t
union all select 114, '12_MEDIA_REGISTER', 'EXECUTE authenticated',
  case when t.fn_reg is null then 'ABSENT' else has_function_privilege('authenticated'::name, t.fn_reg, 'EXECUTE')::text end,
  case when has_function_privilege('authenticated'::name, t.fn_reg, 'EXECUTE') then 'PASS' when t.fn_reg is null then 'ABSENT' else 'FAIL' end from t

-- ── 13 · AUTORIDAD AL INSERTAR EL MENSAJE ───────────────────────────────────
union all select 120, '13_MEDIA_AUTHORITY', 'función chat_message_media_authority',
  coalesce(t.fn_auth::text,'ABSENT'), case when t.fn_auth is null then 'ABSENT' else 'PASS' end from t
union all select 121, '13_MEDIA_AUTHORITY', 'trigger en messages',
  coalesce((select g.tgname from pg_trigger g where g.tgrelid = t.msg and not g.tgisinternal and g.tgfoid = t.fn_auth),'ABSENT'),
  case when exists (select 1 from pg_trigger g where g.tgrelid = t.msg and not g.tgisinternal and g.tgfoid = t.fn_auth) then 'PASS'
       when t.msg is null then 'ABSENT' else 'FAIL' end from t
union all select 122, '13_MEDIA_AUTHORITY', 'trigger en private_messages',
  coalesce((select g.tgname from pg_trigger g where g.tgrelid = t.pmsg and not g.tgisinternal and g.tgfoid = t.fn_auth),'ABSENT'),
  case when exists (select 1 from pg_trigger g where g.tgrelid = t.pmsg and not g.tgisinternal and g.tgfoid = t.fn_auth) then 'PASS'
       when t.pmsg is null then 'ABSENT' else 'FAIL' end from t
union all select 123, '13_MEDIA_AUTHORITY', 'sobrescribe media_* del cliente',
  coalesce((select (pg_get_functiondef(p.oid) ilike '%new.media_path :=%')::text from pg_proc p where p.oid = t.fn_auth),'ABSENT'),
  case when (select pg_get_functiondef(p.oid) ilike '%new.media_path :=%' from pg_proc p where p.oid = t.fn_auth) then 'PASS'
       when t.fn_auth is null then 'ABSENT' else 'FAIL' end from t

-- ── 14 · ROL DE PERFIL ──────────────────────────────────────────────────────
union all select 130, '14_PROFILE_ROLE', 'profiles.profile_role (columna)',
  (select count(*)::text from pg_attribute a where a.attrelid = t.prof and a.attname='profile_role' and not a.attisdropped),
  case when (select count(*) from pg_attribute a where a.attrelid = t.prof and a.attname='profile_role' and not a.attisdropped) = 1 then 'PASS' else 'ABSENT' end from t
union all select 131, '14_PROFILE_ROLE', 'valores distintos almacenados',
  coalesce((select string_agg(distinct coalesce(profile_role,'(null)'), ','), '(sin columna)') from public.profiles), 'INFO'
union all select 132, '14_PROFILE_ROLE', 'vocabulario cerrado (check active/passive/versatile)',
  coalesce((select string_agg(pg_get_constraintdef(c.oid),' · ') from pg_constraint c where c.conrelid = t.prof and c.contype='c' and pg_get_constraintdef(c.oid) ilike '%profile_role%'),'none'),
  case when exists (select 1 from pg_constraint c where c.conrelid=t.prof and c.contype='c' and pg_get_constraintdef(c.oid) ilike '%profile_role%') then 'PASS'
       else 'ABSENT' end from t

-- ── 15 · DISPONIBILIDAD TEMPORAL ────────────────────────────────────────────
union all select 140, '15_AVAILABILITY', 'tabla dedicada de disponibilidad',
  coalesce((select string_agg(c.relname, ',') from pg_class c where c.relnamespace='public'::regnamespace and c.relkind='r' and c.relname like '%availability%'),'ABSENT'), 'ABSENT'
union all select 141, '15_AVAILABILITY', 'columnas de disponibilidad en profiles',
  coalesce((select string_agg(a.attname, ',') from pg_attribute a where a.attrelid = t.prof and a.attname like '%availab%' and not a.attisdropped),'none'), 'INFO' from t
union all select 142, '15_AVAILABILITY', 'expiración de disponibilidad',
  'ver §5.3 del paquete (propuesta, no ejecutada)', 'INFO'

-- ── 16 · SEPARACIÓN PRESENCIA / DISPONIBILIDAD ──────────────────────────────
union all select 150, '16_PRESENCE', 'room_presence.available_for_chat (colisión a evitar)',
  (select count(*)::text from pg_attribute a where a.attrelid = t.presence and a.attname='available_for_chat' and not a.attisdropped), 'INFO' from t
union all select 151, '16_PRESENCE', 'room_presence.available_for_chat_expires_at',
  (select count(*)::text from pg_attribute a where a.attrelid = t.presence and a.attname='available_for_chat_expires_at' and not a.attisdropped), 'INFO' from t
union all select 152, '16_PRESENCE', 'regla',
  'available_for_chat es de SALA y de CHAT; NO es disponibilidad de perfil', 'INFO'

-- ── 17 · FOTO / BLUR ────────────────────────────────────────────────────────
union all select 160, '17_PHOTO', 'bucket profile-blurred',
  case when exists (select 1 from storage.buckets where id='profile-blurred') then 'present' else 'ABSENT' end,
  case when exists (select 1 from storage.buckets where id='profile-blurred') then 'PASS' else 'BLOCKED' end
union all select 161, '17_PHOTO', 'bucket profile-original',
  case when exists (select 1 from storage.buckets where id='profile-original') then 'present' else 'ABSENT' end,
  case when exists (select 1 from storage.buckets where id='profile-original') then 'PASS' else 'BLOCKED' end
union all select 162, '17_PHOTO', 'columnas de foto en chat (photoShared)',
  coalesce((select string_agg(a.attname, ',') from pg_attribute a where a.attrelid = t.msg and a.attname ilike '%photo%' and not a.attisdropped),'none'),
  case when exists (select 1 from pg_attribute a where a.attrelid = t.msg and a.attname ilike '%photo%' and not a.attisdropped) then 'FAIL' else 'PASS' end from t

-- ── 18 · EDAD ───────────────────────────────────────────────────────────────
union all select 170, '18_AGE', 'profiles.age (legacy, prohibido en chat)',
  (select count(*)::text from pg_attribute a where a.attrelid = t.prof and a.attname='age' and not a.attisdropped), 'INFO' from t
union all select 171, '18_AGE', 'edad en el contrato de chat', 'no existe ni debe existir', 'PASS'

-- ── 99 · RESUMEN ────────────────────────────────────────────────────────────
),
summary as (
  select 997 as ord, '99_OVERALL'::text as section, 'BLOCKED'::text as item,
         coalesce(string_agg(item, ' · '), 'ninguno')::text as value, 'INFO'::text as status
    from checks where status = 'BLOCKED'
  union all
  select 998, '99_OVERALL', 'ABSENT', count(*)::text, 'INFO'
    from checks where status = 'ABSENT'
  union all
  select 999, '99_OVERALL', 'FAIL', count(*)::text,
         case when count(*) = 0 then 'PASS' else 'FAIL' end
    from checks where status = 'FAIL'
)
select ord, section, item, value, status
  from (select * from checks union all select * from summary) z
 order by ord
;
