-- ============================================================================
-- V2_P0_EXISTING_QA_DIFFERENTIAL_VERIFIER_R1.sql
-- Gate: V2_P0_EXISTING_QA_DIFFERENTIAL_PREFLIGHT_R1
-- Destino: QA canónico lbabocnkvdxjuddbaarn  ("Chactivo QA temporal")
--
-- READ ONLY. Sólo SELECT. Cero DDL, cero DML, cero funciones mutadoras.
-- Se ejecuta DESPUÉS del paquete diferencial, cuando el owner lo autorice.
--
-- Devuelve 3 resultados:
--   1. CENSO        — responde la pregunta 13 vs 17 del Table Editor
--   2. INVENTARIO   — todas las relaciones de public
--   3. CHECKS       — una fila por objeto esperado, con veredicto PASS/FAIL/INFO,
--                     más una fila ZZ_TOTAL con el recuento de fallos
--
-- Columnas de CHECKS: seccion, objeto, esperado, obtenido, veredicto
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. CENSO
-- ---------------------------------------------------------------------------
select 'CENSO' as seccion,
       case c.relkind when 'r' then 'tabla' when 'p' then 'tabla_partitioned'
                      when 'v' then 'vista' when 'm' then 'matview'
                      when 'S' then 'secuencia' when 'f' then 'foreign_table'
                      else c.relkind::text end as clase,
       count(*) as n
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public'
 group by c.relkind
 order by 2;

-- ---------------------------------------------------------------------------
-- 2. INVENTARIO de public
-- ---------------------------------------------------------------------------
select c.relname as objeto,
       c.relkind::text as kind,
       c.relrowsecurity as rls,
       (select count(*) from pg_policy p where p.polrelid = c.oid) as policies,
       (select count(*) from pg_trigger t where t.tgrelid = c.oid and not t.tgisinternal) as triggers,
       c.reltuples::bigint as filas_estimadas
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relkind in ('r','p','v','m','f')
 order by c.relkind, c.relname;

-- ---------------------------------------------------------------------------
-- 3. CHECKS
-- ---------------------------------------------------------------------------
with
cfg_new_tables(t) as (
  values ('product_rules'),
    ('blocks'),
    ('reports'),
    ('presence_leases'),
    ('onboarding_policy_receipts'),
    ('profile_privacy'),
    ('private_requests'),
    ('private_message_receipts')
),
cfg_altered(t, nota) as (
  values ('profiles','preexistente alterada'),
    ('conversations','preexistente alterada'),
    ('private_messages','preexistente alterada')
),
cfg_frozen(t) as (
  values ('notifications')
),
cfg_cols(t, c, typ, nn) as (
  values ('product_rules','comment_body_max','integer',true),
    ('product_rules','comment_body_min','integer',true),
    ('product_rules','created_at','timestamp with time zone',true),
    ('product_rules','is_active','boolean',true),
    ('product_rules','opin_body_max','integer',true),
    ('product_rules','opin_body_min','integer',true),
    ('product_rules','page_limit_max','integer',true),
    ('product_rules','rates','jsonb',true),
    ('product_rules','reactions','text[]',true),
    ('product_rules','report_categories','text[]',true),
    ('product_rules','request_message_max','integer',true),
    ('product_rules','revision','text',false),
    ('blocks','blocked_id','uuid',true),
    ('blocks','blocker_id','uuid',true),
    ('blocks','created_at','timestamp with time zone',true),
    ('blocks','reason','text',false),
    ('reports','category','text',true),
    ('reports','client_mutation_id','text',false),
    ('reports','created_at','timestamp with time zone',true),
    ('reports','details','text',true),
    ('reports','id','uuid',false),
    ('reports','reporter_id','uuid',true),
    ('reports','status','text',true),
    ('reports','target_id','uuid',true),
    ('reports','target_type','text',true),
    ('reports','target_user_id','uuid',false),
    ('presence_leases','created_at','timestamp with time zone',true),
    ('presence_leases','expires_at','timestamp with time zone',true),
    ('presence_leases','lease_id','uuid',false),
    ('presence_leases','room_id','text',true),
    ('presence_leases','updated_at','timestamp with time zone',true),
    ('presence_leases','user_id','uuid',true),
    ('onboarding_policy_receipts','accepted_at','timestamp with time zone',true),
    ('onboarding_policy_receipts','age_attestation','boolean',true),
    ('onboarding_policy_receipts','age_rule_version','text',true),
    ('onboarding_policy_receipts','client_mutation_id','text',true),
    ('onboarding_policy_receipts','policy_version','text',true),
    ('onboarding_policy_receipts','user_id','uuid',false),
    ('profile_privacy','allow_private_requests','boolean',true),
    ('profile_privacy','hidden_from_discovery','boolean',true),
    ('profile_privacy','show_online_status','boolean',true),
    ('profile_privacy','updated_at','timestamp with time zone',true),
    ('profile_privacy','user_id','uuid',false),
    ('private_requests','client_mutation_id','text',false),
    ('private_requests','conversation_id','uuid',false),
    ('private_requests','created_at','timestamp with time zone',true),
    ('private_requests','expires_at','timestamp with time zone',false),
    ('private_requests','from_user_id','uuid',true),
    ('private_requests','id','uuid',false),
    ('private_requests','message','text',false),
    ('private_requests','reason_code','text',false),
    ('private_requests','revision','integer',true),
    ('private_requests','status','text',true),
    ('private_requests','to_user_id','uuid',true),
    ('private_requests','updated_at','timestamp with time zone',true),
    ('private_message_receipts','delivered_at','timestamp with time zone',false),
    ('private_message_receipts','private_message_id','uuid',true),
    ('private_message_receipts','read_at','timestamp with time zone',false),
    ('private_message_receipts','user_id','uuid',true),
    ('profiles','access_restricted','boolean',true),
    ('profiles','age','smallint',false),
    ('profiles','age_rule_version','text',false),
    ('profiles','bio','text',false),
    ('profiles','city','text',false),
    ('profiles','community_policy_accepted_at','timestamp with time zone',false),
    ('profiles','community_policy_version','text',false),
    ('profiles','created_at','timestamp with time zone',true),
    ('profiles','display_name','text',false),
    ('profiles','email','text',false),
    ('profiles','id','uuid',false),
    ('profiles','is_guest','boolean',true),
    ('profiles','profile_visible','boolean',true),
    ('profiles','updated_at','timestamp with time zone',true),
    ('profiles','username','text',true),
    ('conversations','created_at','timestamp with time zone',true),
    ('conversations','created_by','uuid',true),
    ('conversations','direct_key','text',false),
    ('conversations','id','uuid',false),
    ('conversations','kind','text',true),
    ('private_messages','client_id','text',false),
    ('private_messages','content','text',true),
    ('private_messages','conversation_id','uuid',true),
    ('private_messages','created_at','timestamp with time zone',true),
    ('private_messages','deleted_at','timestamp with time zone',false),
    ('private_messages','id','uuid',false),
    ('private_messages','media_bucket','text',false),
    ('private_messages','media_mime','text',false),
    ('private_messages','media_path','text',false),
    ('private_messages','media_size','integer',false),
    ('private_messages','message_type','text',true),
    ('private_messages','reply_to_message_id','uuid',false),
    ('private_messages','sender_id','uuid',true),
    ('notifications','actor_id','uuid',false),
    ('notifications','body','text',false),
    ('notifications','category','text',false),
    ('notifications','created_at','timestamp with time zone',true),
    ('notifications','dedupe_key','text',false),
    ('notifications','entity_id','uuid',false),
    ('notifications','entity_type','text',false),
    ('notifications','event','text',false),
    ('notifications','id','uuid',false),
    ('notifications','intent','jsonb',false),
    ('notifications','is_read','boolean',true),
    ('notifications','message','text',true),
    ('notifications','read_at','timestamp with time zone',false),
    ('notifications','resource_id','uuid',false),
    ('notifications','resource_type','text',false),
    ('notifications','title','text',true),
    ('notifications','type','text',true),
    ('notifications','user_id','uuid',true)
),
cfg_funcs(f, sig, secdef, sp_assert, anon_revoked, auth_granted) as (
  values ('app_get_rules','','definer',true,true,true),
    ('core_protect_onboarding_fields','','invoker',true,false,false),
    ('current_age_rule_version','','definer',true,true,true),
    ('current_policy_version','','definer',true,true,true),
    ('is_conversation_member','uuid,uuid','definer',true,false,false),
    ('is_eligible','uuid','definer',true,true,true),
    ('onboarding_accept_policy_age','text,text,boolean,text','definer',true,true,true),
    ('onboarding_complete','uuid,text','definer',true,true,true),
    ('onboarding_get_state','','definer',true,true,true),
    ('onboarding_requirement_state','uuid','definer',true,true,true),
    ('person_card','uuid','definer',true,true,true),
    ('photo_get_rules','','definer',true,true,true),
    ('presence_heartbeat','uuid','definer',true,true,true),
    ('presence_join','text,integer','definer',true,true,true),
    ('presence_leave','uuid','definer',true,true,true),
    ('private_chat_get_messages','uuid,integer,text','definer',true,true,true),
    ('private_chat_mark_delivered','uuid,uuid[]','definer',true,true,true),
    ('private_chat_mark_read','uuid,uuid[]','definer',true,true,true),
    ('private_chat_send','uuid,text,text,uuid,text','definer',true,true,true),
    ('private_message_vm','jsonb,uuid','definer',true,true,false),
    ('requests_cancel','uuid,integer,text','definer',true,true,true),
    ('requests_invalidate_on_block','','definer',true,false,false),
    ('requests_list','text,integer,text','definer',true,true,true),
    ('requests_respond','uuid,integer,text,text','definer',true,true,true),
    ('requests_send','uuid,text,text','definer',true,true,true),
    ('requests_vm','jsonb,uuid','definer',true,true,false),
    ('safety_block','uuid,text','definer',true,true,true),
    ('safety_blocked_between','uuid,uuid','definer',true,true,true),
    ('safety_list_blocked','integer,text','definer',true,true,true),
    ('safety_report','text,uuid,text,text,text','definer',true,true,true),
    ('safety_report_status','text','invoker',false,true,false),
    ('safety_unblock','uuid,text','definer',true,true,true),
    ('get_or_create_direct_conversation','uuid','definer',true,true,true),
    ('mark_private_message_receipts','uuid,uuid[],boolean','definer',true,true,true)
),
cfg_funcs_notif(f, sig) as (
  values ('notification_emit','uuid,uuid,text,text,text,text,jsonb,text,uuid,text'),
    ('notification_preferences_get',''),
    ('notification_preferences_update','jsonb'),
    ('notifications_mark_all_read',''),
    ('notifications_mark_read','uuid'),
    ('notifications_produce_opin_comment',''),
    ('notifications_produce_opin_reaction',''),
    ('notifications_produce_private_message',''),
    ('notifications_produce_private_request',''),
    ('notifications_produce_private_request_status',''),
    ('notifications_sync_read_state',''),
    ('notifications_unread_count',''),
    ('notifications_writer_guard','')
),
cfg_policies(t, p) as (
  values ('onboarding_completions','onboarding_completions_own_read'),
    ('profiles','profiles_select_self_or_visible'),
    ('profiles','profiles_update_self'),
    ('rooms','rooms_select_active'),
    ('conversations','conversations_select_member'),
    ('conversation_members','conversation_members_select_member'),
    ('messages','messages_select_public'),
    ('messages','messages_insert_author'),
    ('private_messages','private_messages_select_member'),
    ('private_messages','private_messages_insert_sender'),
    ('opin_posts','opin_posts_select_active'),
    ('opin_posts','opin_posts_insert_author'),
    ('baul_cards','baul_cards_select_visible'),
    ('baul_cards','baul_cards_write_own'),
    ('blocks','blocks_select_own'),
    ('reports','reports_select_own'),
    ('profile_privacy','profile_privacy_own_read'),
    ('private_requests','private_requests_participant_read')
),
cfg_policies_frozen(t, p) as (
  values ('notifications','notifications_owner_select')
),
cfg_indexes(i) as (
  values ('messages_room_created_idx'),
    ('messages_media_path_idx'),
    ('private_messages_conversation_idx'),
    ('private_messages_media_path_idx'),
    ('conversation_members_user_idx'),
    ('opin_posts_image_url_idx'),
    ('baul_cards_foto_path_idx'),
    ('baul_cards_foto2_path_idx'),
    ('profile_photo_versions_profile_idx'),
    ('profile_photo_one_ready'),
    ('product_rules_one_active'),
    ('blocks_blocked_idx'),
    ('reports_reporter_created_idx'),
    ('reports_client_mutation_uidx'),
    ('presence_leases_user_idx'),
    ('presence_leases_room_idx'),
    ('private_requests_open_pair_idx'),
    ('private_requests_to_status_idx'),
    ('private_requests_from_status_idx'),
    ('private_requests_client_mutation_uidx'),
    ('conversations_direct_key_uidx'),
    ('private_messages_reply_to_idx'),
    ('private_messages_conversation_sender_client_uidx')
),
cfg_triggers(t, tr) as (
  values ('profiles','profiles_protect_onboarding_fields'),
    ('blocks','requests_invalidate_on_block_trg')
),

-- --- T: tablas nuevas ------------------------------------------------------
t_check as (
  select 'T' as seccion, 'public.' || ct.t as objeto,
         'tabla existe con RLS activada' as esperado,
         case when c.oid is null then '(ausente)'
              else 'existe, rls=' || c.relrowsecurity end as obtenido,
         case when c.oid is null then 'FAIL'
              when not c.relrowsecurity then 'FAIL'
              else 'PASS' end as veredicto
    from cfg_new_tables ct
    left join pg_class c on c.oid = to_regclass('public.' || ct.t)
),
-- --- R: tablas preexistentes alteradas (siguen ahí, con RLS) ---------------
r_check as (
  select 'R' as seccion, 'public.' || ca.t as objeto,
         'preexistente: sigue existiendo' as esperado,
         case when c.oid is null then '(ausente)'
              else 'existe, rls=' || c.relrowsecurity end as obtenido,
         case when c.oid is null then 'FAIL' else 'PASS' end as veredicto
    from cfg_altered ca
    left join pg_class c on c.oid = to_regclass('public.' || ca.t)
),
-- --- C: columnas con TIPO y NOT NULL --------------------------------------
c_check as (
  select 'C' as seccion, cc.t || '.' || cc.c as objeto,
         'tipo ' || cc.typ || case when cc.nn then ' not null' else '' end as esperado,
         case when a.attname is null then '(ausente)'
              else regexp_replace(format_type(a.atttypid, a.atttypmod), '\([0-9,]+\)', '', 'g')
                   || case when a.attnotnull then ' not null' else ' null' end end as obtenido,
         case when a.attname is null then 'FAIL'
              when regexp_replace(format_type(a.atttypid, a.atttypmod), '\([0-9,]+\)', '', 'g') <> cc.typ then 'FAIL'
              when cc.nn and not a.attnotnull then 'FAIL'
              else 'PASS' end as veredicto
    from cfg_cols cc
    left join pg_attribute a
           on a.attrelid = to_regclass('public.' || cc.t)
          and a.attname = cc.c and a.attnum > 0 and not a.attisdropped
),
-- --- F: funciones, firma exacta, security, search_path, ACL ---------------
f_check as (
  select 'F' as seccion, 'public.' || cf.f || '(' || cf.sig || ')' as objeto,
         'existe, security ' || cf.secdef
         || case when cf.sp_assert then ', search_path fijado' else ' (search_path no exigido)' end
         || case when cf.anon_revoked then ', sin EXECUTE para anon' else '' end
         || case when cf.auth_granted then ', EXECUTE para authenticated' else '' end as esperado,
         case when p.oid is null then '(ausente)'
              else 'secdef=' || p.prosecdef
                   || ' proconfig=' || coalesce(array_to_string(p.proconfig, ';'), '(null)')
                   || ' anon_exec=' || has_function_privilege('anon', p.oid, 'EXECUTE')
                   || ' auth_exec=' || has_function_privilege('authenticated', p.oid, 'EXECUTE') end as obtenido,
         case when p.oid is null then 'FAIL'
              when cf.secdef = 'definer' and not p.prosecdef then 'FAIL'
              when cf.secdef = 'invoker' and p.prosecdef then 'FAIL'
              when cf.sp_assert and coalesce(array_to_string(p.proconfig, ';'), '') !~ 'search_path' then 'FAIL'
              when cf.anon_revoked and has_function_privilege('anon', p.oid, 'EXECUTE') then 'FAIL'
              when cf.auth_granted and not has_function_privilege('authenticated', p.oid, 'EXECUTE') then 'FAIL'
              else 'PASS' end as veredicto
    from cfg_funcs cf
    left join pg_proc p on p.oid = to_regprocedure('public.' || cf.f || '(' || cf.sig || ')')
),
-- --- FN: funciones del dominio Notifications (sólo lectura informativa) ----
fn_notif as (
  select 'FN' as seccion, 'public.' || cn.f || '(' || cn.sig || ')' as objeto,
         'dominio Notifications: este paquete no lo crea ni lo toca' as esperado,
         case when to_regprocedure('public.' || cn.f || '(' || cn.sig || ')') is null
              then '(ausente)' else 'existe' end as obtenido,
         'INFO' as veredicto
    from cfg_funcs_notif cn
),
-- --- A: ACL de tablas nuevas (anon no puede leer ni escribir) -------------
a_check as (
  select 'A' as seccion, 'acl public.' || ct.t as objeto,
         'anon sin SELECT/INSERT/UPDATE/DELETE' as esperado,
         case when to_regclass('public.' || ct.t) is null then '(ausente)'
              else 'select=' || has_table_privilege('anon', 'public.' || ct.t, 'SELECT')
                   || ' insert=' || has_table_privilege('anon', 'public.' || ct.t, 'INSERT')
                   || ' update=' || has_table_privilege('anon', 'public.' || ct.t, 'UPDATE')
                   || ' delete=' || has_table_privilege('anon', 'public.' || ct.t, 'DELETE') end as obtenido,
         case when to_regclass('public.' || ct.t) is null then 'FAIL'
              when has_table_privilege('anon', 'public.' || ct.t, 'SELECT')
                or has_table_privilege('anon', 'public.' || ct.t, 'INSERT')
                or has_table_privilege('anon', 'public.' || ct.t, 'UPDATE')
                or has_table_privilege('anon', 'public.' || ct.t, 'DELETE')
              then 'FAIL' else 'PASS' end as veredicto
    from cfg_new_tables ct
),
-- --- P: policies ----------------------------------------------------------
p_check as (
  select 'P' as seccion, cp.t || '.' || cp.p as objeto,
         'policy existe' as esperado,
         coalesce((select coalesce(pg_get_expr(pl.polqual, pl.polrelid),
                                   pg_get_expr(pl.polwithcheck, pl.polrelid),
                                   'policy sin USING/WITH CHECK')
                     from pg_policy pl
                    join pg_class c on c.oid = pl.polrelid
                   where c.relnamespace = 'public'::regnamespace
                     and c.relname = cp.t and pl.polname = cp.p), '(ausente)') as obtenido,
         case when exists (select 1 from pg_policy pl join pg_class c on c.oid = pl.polrelid
                            where c.relnamespace = 'public'::regnamespace
                              and c.relname = cp.t and pl.polname = cp.p) then 'PASS' else 'FAIL' end as veredicto
    from cfg_policies cp
),
-- --- I: índices -----------------------------------------------------------
i_check as (
  select 'I' as seccion, ci.i as objeto, 'índice existe' as esperado,
         coalesce((select pg_get_indexdef(ic.indexrelid) from pg_index ic
                    join pg_class k on k.oid = ic.indexrelid
                   where k.relnamespace = 'public'::regnamespace and k.relname = ci.i), '(ausente)') as obtenido,
         case when to_regclass('public.' || ci.i) is not null then 'PASS' else 'FAIL' end as veredicto
    from cfg_indexes ci
),
-- --- G: triggers ----------------------------------------------------------
g_check as (
  select 'G' as seccion, cg.t || '.' || cg.tr as objeto, 'trigger existe' as esperado,
         coalesce((select t.tgenabled::text from pg_trigger t
                    where t.tgrelid = to_regclass('public.' || cg.t) and t.tgname = cg.tr), '(ausente)') as obtenido,
         case when exists (select 1 from pg_trigger t
                            where t.tgrelid = to_regclass('public.' || cg.t) and t.tgname = cg.tr)
              then 'PASS' else 'FAIL' end as veredicto
    from cfg_triggers cg
),
-- --- N: dominio Notifications INTACTO ------------------------------------
n_check as (
  select 'N' as seccion, 'public.notifications' as objeto,
         '18 columnas esperadas, ninguna policy del paquete, 0 productores sobre private_requests' as esperado,
         (select count(*)::text from information_schema.columns
           where table_schema = 'public' and table_name = 'notifications') || ' columnas; '
         || (select count(*)::text from pg_policy pl join pg_class c on c.oid = pl.polrelid
              where c.relname = 'notifications' and pl.polname = 'notifications_owner_select') || ' policy owner; '
         || (select count(*)::text from pg_trigger t join pg_proc p2 on p2.oid = t.tgfoid
              where t.tgrelid = to_regclass('public.private_requests')
                and not t.tgisinternal and p2.prosrc ~* 'notifications') || ' productores en private_requests' as obtenido,
         'INFO' as veredicto
),
-- --- X: el paquete no escribe en notifications ---------------------------
x_check as (
  select 'X' as seccion, 'paquete/funciones' as objeto,
         'ninguna función del paquete escribe en notifications' as esperado,
         coalesce((select string_agg(p.proname, ', ') from pg_proc p
                    join pg_namespace n on n.oid = p.pronamespace
                   where n.nspname = 'public'
                     and p.prosrc ~* '(insert\s+into|update|delete\s+from)\s+(public\.)?notifications'),
                  '(ninguna)') as obtenido,
         case when exists (select 1 from pg_proc p
                            join pg_namespace n on n.oid = p.pronamespace
                           where n.nspname = 'public'
                             and p.prosrc ~* '(insert\s+into|update|delete\s+from)\s+(public\.)?notifications')
              then 'INFO' else 'PASS' end as veredicto
),
-- --- Z: 42702 no puede volver --------------------------------------------
z_check as (
  select 'Z' as seccion, 'public.get_or_create_direct_conversation(uuid)' as objeto,
         'prosrc contiene #variable_conflict use_column' as esperado,
         case when p.oid is null then '(ausente)'
              when p.prosrc ~* 'variable_conflict' then 'presente'
              else 'AUSENTE (riesgo 42702)' end as obtenido,
         case when p.oid is null then 'FAIL'
              when p.prosrc ~* 'variable_conflict' then 'PASS' else 'FAIL' end as veredicto
    from (select 1) s
    left join pg_proc p on p.oid = to_regprocedure('public.get_or_create_direct_conversation(uuid)')
),
-- --- Y: policies own del dominio congelado (sólo lectura informativa) ----
y_check as (
  select 'Y' as seccion, cy.t || '.' || cy.p as objeto,
         'preexistente del dominio Notifications (no la crea este paquete)' as esperado,
         case when exists (select 1 from pg_policy pl join pg_class c on c.oid = pl.polrelid
                            where c.relname = cy.t and pl.polname = cy.p) then 'existe' else '(ausente)' end as obtenido,
         'INFO' as veredicto
    from cfg_policies_frozen cy
),

all_checks as (
  select * from t_check union all
  select * from r_check union all
  select * from a_check union all
  select * from c_check union all
  select * from f_check union all
  select * from fn_notif union all
  select * from p_check union all
  select * from i_check union all
  select * from g_check union all
  select * from n_check union all
  select * from x_check union all
  select * from z_check union all
  select * from y_check
)
select seccion, objeto, esperado, obtenido, veredicto
  from all_checks
union all
select 'ZZ_TOTAL' as seccion,
       count(*)::text || ' checks' as objeto,
       'FAIL = 0' as esperado,
       'FAIL=' || count(*) filter (where veredicto = 'FAIL')
       || '  INFO=' || count(*) filter (where veredicto = 'INFO')
       || '  PASS=' || count(*) filter (where veredicto = 'PASS') as obtenido,
       case when count(*) filter (where veredicto = 'FAIL') = 0 then 'PASS' else 'FAIL' end as veredicto
  from all_checks
 order by 1, 2;

-- ============================================================================
-- FIN DEL VERIFICADOR · READ ONLY
-- ============================================================================
