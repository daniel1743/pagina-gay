-- ============================================================================
-- CHACTIVO V2 · CIAN / AGENTE 1
-- V2_PRINCIPAL500_QA_IMPORT_RETRY_AFTER_SCHEMA_RECONCILIATION_R1
-- QA_POST_IMPORT_VERIFIER_R2_RECONCILED
--
-- Sucesor del verifier R2. Corrige ÚNICAMENTE la expectativa obsoleta de
-- historicidad booleana (R2_VERIFIER_CONTRACT_DRIFT). No elimina checks
-- legítimos y no rebaja garantías.
--
-- DESTINO: QA lbabocnkvdxjuddbaarn (SOLO QA)
-- PROHIBIDO: Production uvggszuvxdrdbaaedqyr
-- TIPO: SELECT / lectura únicamente. No escribe, no crea objetos, no usa DDL.
--
-- CONTRATO DE HISTORICIDAD (derivado del executor/runbook certificado):
--   una fila del batch es histórica importada cuando
--     legacy_source    = 'firebase'
--     legacy_message_id is not null
--     import_batch     = <batch>
--     historical_author is not null
--   No existe ni se consulta una columna booleana de historicidad.
--
-- PARÁMETROS: editar el CTE `params` antes de ejecutar:
--   batch                          = $BATCH_ID del import
--   pre_profiles                   = profiles PRE (PRECHECK)
--   pre_messages_excluding_batch   = messages PRE que NO son del batch
--   pre_other_rooms                = filas PRE en salas distintas de principal
--   pre_opin_posts / pre_opin_comments = totales OPIN PRE
--
-- SALIDA: una fila por check (ord, check_name, observed, expected, status)
--         y una fila final FINAL_VERDICT. PASS sólo si todos los checks pasan.
-- ============================================================================

with params as (
  select
    'principal500-qa-retry-r1-20261103-1210'::text as batch,
    'principal'::text                               as room,
    'firebase'::text                                as legacy_source,
    500::bigint                                     as expected_rows,
    33::bigint                                      as expected_replies,
    36::bigint                                      as pre_profiles,
    0::bigint                                       as pre_messages_excluding_batch,
    0::bigint                                       as pre_other_rooms,
    0::bigint                                       as pre_opin_posts,
    0::bigint                                       as pre_opin_comments
),
batchdata as (
  select m.*
  from public.messages m
  join params p on m.import_batch = p.batch
),
metrics as (
  select
    (select count(*) from batchdata)                                             as batch_rows,
    (select count(*) from batchdata b where b.room_id = p.room)                  as principal_rows,
    (select count(distinct legacy_message_id) from batchdata)                    as distinct_legacy_ids,
    (select count(*) from batchdata where legacy_message_id is null)             as null_legacy_ids,
    (select count(*) from batchdata
       where legacy_source is distinct from p.legacy_source)                     as wrong_legacy_source,
    (select count(*) from batchdata where imported_at is null)                   as null_imported_at,
    (select count(*) from batchdata where created_at is null)                    as null_created_at,
    (select count(*) from batchdata where historical_author is null)             as null_historical_author,
    (select count(*) from batchdata
       where (historical_author->>'identity_status') is distinct from 'LEGACY_UNOWNED')
                                                                                 as historical_author_not_unowned,
    (select count(*) from batchdata where author_id is not null)                 as author_non_null,
    (select count(*) from batchdata where client_id is not null)                 as client_id_non_null,
    (select count(*) from batchdata where edited_at is not null)                 as edited_at_non_null,
    (select count(*) from batchdata where reply_to_id is not null)               as with_reply_target,
    (select count(*) from batchdata where reply_to_id = id)                      as self_replies,
    (select count(*) from batchdata b
       where b.reply_to_id is not null
         and not exists (
           select 1 from public.messages t
           where t.id = b.reply_to_id
             and t.import_batch = p.batch
         ))                                                                      as replies_outside_batch
  from params p
),
totals as (
  select
    (select count(*) from public.messages m
       where m.import_batch is distinct from p.batch)                            as messages_excluding_batch,
    (select count(*) from public.messages m
       where m.import_batch is distinct from p.batch
         and m.room_id <> p.room)                                                as other_rooms_excluding_batch,
    (select count(*) from public.profiles)                                       as profiles_total,
    (select count(*) from public.opin_posts)                                     as opin_posts_total,
    (select count(*) from public.opin_comments)                                  as opin_comments_total,
    (select count(*) from public.opin_posts    where import_batch = p.batch)     as opin_posts_batch,
    (select count(*) from public.opin_comments where import_batch = p.batch)     as opin_comments_batch,
    (select count(*) from public.import_ledger where import_batch = p.batch)     as ledger_rows,
    (select count(distinct legacy_id) from public.import_ledger
       where import_batch = p.batch)                                             as ledger_distinct_ids,
    (select count(*) from public.import_ledger
       where import_batch = p.batch
         and payload_hash ~ '^[0-9a-f]{64}$')                                    as ledger_valid_hashes
  from params p
),
checks as (
  select 1 as ord, 'BATCH_ROWS' as check_name,
         m.batch_rows as observed, p.expected_rows as expected,
         (m.batch_rows = p.expected_rows) as ok
  from metrics m, params p
  union all
  select 2, 'PRINCIPAL_ROWS', m.principal_rows, p.expected_rows,
         (m.principal_rows = p.expected_rows)
  from metrics m, params p
  union all
  select 3, 'ROOM_ALL_PRINCIPAL', m.principal_rows, m.batch_rows,
         (m.principal_rows = m.batch_rows)
  from metrics m
  union all
  select 4, 'LEGACY_IDS_UNIQUE', m.distinct_legacy_ids, p.expected_rows,
         (m.distinct_legacy_ids = p.expected_rows and m.null_legacy_ids = 0)
  from metrics m, params p
  union all
  select 5, 'DUPLICATES', (m.batch_rows - m.distinct_legacy_ids), 0::bigint,
         (m.batch_rows - m.distinct_legacy_ids = 0)
  from metrics m
  union all
  select 6, 'LEGACY_SOURCE_MATCH', m.wrong_legacy_source, 0::bigint,
         (m.wrong_legacy_source = 0)
  from metrics m
  union all
  select 7, 'IMPORTED_AT_NON_NULL', m.null_imported_at, 0::bigint,
         (m.null_imported_at = 0)
  from metrics m
  union all
  select 8, 'CREATED_AT_NON_NULL', m.null_created_at, 0::bigint,
         (m.null_created_at = 0)
  from metrics m
  union all
  select 9, 'HISTORICAL_AUTHOR_PRESENT', m.null_historical_author, 0::bigint,
         (m.null_historical_author = 0)
  from metrics m
  union all
  select 10, 'HISTORICAL_AUTHOR_LEGACY_UNOWNED', m.historical_author_not_unowned, 0::bigint,
         (m.historical_author_not_unowned = 0)
  from metrics m
  union all
  select 11, 'AUTHOR_IDS_NON_NULL', m.author_non_null, 0::bigint,
         (m.author_non_null = 0)
  from metrics m
  union all
  select 12, 'FABRICATED_UUIDS', m.author_non_null, 0::bigint,
         (m.author_non_null = 0)
  from metrics m
  union all
  select 13, 'CLIENT_ID_NON_NULL', m.client_id_non_null, 0::bigint,
         (m.client_id_non_null = 0)
  from metrics m
  union all
  select 14, 'EDITED_AT_NON_NULL', m.edited_at_non_null, 0::bigint,
         (m.edited_at_non_null = 0)
  from metrics m
  union all
  select 15, 'REPLIES_RESOLVED', m.with_reply_target, p.expected_replies,
         (m.with_reply_target = p.expected_replies)
  from metrics m, params p
  union all
  select 16, 'SELF_REPLIES', m.self_replies, 0::bigint,
         (m.self_replies = 0)
  from metrics m
  union all
  select 17, 'REPLIES_OUTSIDE_BATCH', m.replies_outside_batch, 0::bigint,
         (m.replies_outside_batch = 0)
  from metrics m
  union all
  select 18, 'UNRELATED_MESSAGES_CHANGED', t.messages_excluding_batch, p.pre_messages_excluding_batch,
         (t.messages_excluding_batch = p.pre_messages_excluding_batch)
  from totals t, params p
  union all
  select 19, 'OTHER_ROOMS_CHANGED', t.other_rooms_excluding_batch, p.pre_other_rooms,
         (t.other_rooms_excluding_batch = p.pre_other_rooms)
  from totals t, params p
  union all
  select 20, 'PROFILES_CHANGED', t.profiles_total, p.pre_profiles,
         (t.profiles_total = p.pre_profiles)
  from totals t, params p
  union all
  select 21, 'OPIN_ROWS_IMPORTED', (t.opin_posts_batch + t.opin_comments_batch), 0::bigint,
         (t.opin_posts_batch + t.opin_comments_batch = 0)
  from totals t
  union all
  select 22, 'OPIN_TOTAL_CHANGED', (t.opin_posts_total + t.opin_comments_total),
         (p.pre_opin_posts + p.pre_opin_comments),
         (t.opin_posts_total = p.pre_opin_posts and t.opin_comments_total = p.pre_opin_comments)
  from totals t, params p
  union all
  select 23, 'LEDGER_ROWS', t.ledger_rows, p.expected_rows,
         (t.ledger_rows = p.expected_rows)
  from totals t, params p
  union all
  select 24, 'LEDGER_IDS_UNIQUE', t.ledger_distinct_ids, t.ledger_rows,
         (t.ledger_distinct_ids = t.ledger_rows)
  from totals t
  union all
  select 25, 'LEDGER_HASHES_VALID', t.ledger_valid_hashes, t.ledger_rows,
         (t.ledger_valid_hashes = t.ledger_rows)
  from totals t
)
select ord, check_name, observed, expected,
       case when ok then 'PASS' else 'FAIL' end as status
from checks
union all
select 999 as ord, 'FINAL_VERDICT' as check_name,
       null::bigint as observed, null::bigint as expected,
       case when bool_and(ok) then 'PASS' else 'FAIL' end as status
from checks
order by ord;
