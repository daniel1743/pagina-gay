-- ===========================================================================
-- V2_PHOTO_CLIENT_UPLOAD_RLS_QA_RECONCILIATION_R1
-- QA_PHOTO_CLIENT_UPLOAD_STORAGE_POLICY_VERIFIER_READONLY.sql
--
-- SÓLO SELECT. No crea, altera ni borra nada. No ejecutar DDL desde aquí.
-- Pensado para un canal SQL read-only (QA hoy no lo tiene expuesto a este
-- agente). Produce una fila PASS/FAIL por comprobación.
--
-- Resultado esperado: TODAS las filas en PASS.
-- Cualquier FAIL significa que el contrato de upload del cliente se desvió.
-- ===========================================================================

with checks as (
  select 1 as ord,
         'profile-original existe y es privado' as check_name,
         exists (
           select 1 from storage.buckets
            where id = 'profile-original' and public is false
         ) as ok

  union all

  select 2,
         'profile-blurred existe y es privado',
         exists (
           select 1 from storage.buckets
            where id = 'profile-blurred' and public is false
         )

  union all

  select 3,
         'RLS habilitada en storage.objects',
         exists (
           select 1
             from pg_class c
             join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'storage'
              and c.relname = 'objects'
              and c.relrowsecurity
         )

  union all

  select 4,
         'policy canónica profile_original_owner_insert existe (INSERT, authenticated)',
         exists (
           select 1
             from pg_policies
            where schemaname = 'storage'
              and tablename  = 'objects'
              and policyname = 'profile_original_owner_insert'
              and cmd = 'INSERT'
              and 'authenticated' = any (roles)
         )

  union all

  select 5,
         'WITH CHECK restringe bucket_id = profile-original',
         exists (
           select 1
             from pg_policies
            where schemaname = 'storage'
              and tablename  = 'objects'
              and policyname = 'profile_original_owner_insert'
              and coalesce(with_check, '') ilike '%bucket_id%'
              and coalesce(with_check, '') ilike '%profile-original%'
         )

  union all

  select 6,
         'WITH CHECK restringe la carpeta a auth.uid()',
         exists (
           select 1
             from pg_policies
            where schemaname = 'storage'
              and tablename  = 'objects'
              and policyname = 'profile_original_owner_insert'
              and coalesce(with_check, '') ilike '%storage.foldername(name)%'
              and coalesce(with_check, '') ilike '%auth.uid()%'
         )

  union all

  select 7,
         'no hay otra policy INSERT/ALL que abra profile-original',
         not exists (
           select 1
             from pg_policies
            where schemaname = 'storage'
              and tablename  = 'objects'
              and cmd in ('INSERT', 'ALL')
              and policyname <> 'profile_original_owner_insert'
              and (
                    coalesce(with_check, '') ilike '%profile-original%'
                 or coalesce(qual, '')       ilike '%profile-original%'
                 or policyname               ilike '%profile_original%'
              )
         )

  union all

  select 8,
         'no hay INSERT/ALL para anon o public sobre profile-original',
         not exists (
           select 1
             from pg_policies
            where schemaname = 'storage'
              and tablename  = 'objects'
              and cmd in ('INSERT', 'ALL')
              and ('anon' = any (roles) or 'public' = any (roles))
              and (
                    coalesce(with_check, '') ilike '%profile-original%'
                 or coalesce(qual, '')       ilike '%profile-original%'
                 or policyname               ilike '%profile_original%'
              )
         )

  union all

  select 9,
         'no hay SELECT/UPDATE/DELETE/ALL de cliente sobre profile-original',
         not exists (
           select 1
             from pg_policies
            where schemaname = 'storage'
              and tablename  = 'objects'
              and cmd in ('SELECT', 'UPDATE', 'DELETE', 'ALL')
              and ('authenticated' = any (roles) or 'anon' = any (roles) or 'public' = any (roles))
              and (
                    coalesce(qual, '')       ilike '%profile-original%'
                 or coalesce(with_check, '') ilike '%profile-original%'
                 or policyname               ilike '%profile_original%'
              )
         )

  union all

  select 10,
         'no hay escritura de cliente sobre profile-blurred',
         not exists (
           select 1
             from pg_policies
            where schemaname = 'storage'
              and tablename  = 'objects'
              and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
              and ('authenticated' = any (roles) or 'anon' = any (roles) or 'public' = any (roles))
              and (
                    coalesce(qual, '')       ilike '%profile-blurred%'
                 or coalesce(with_check, '') ilike '%profile-blurred%'
                 or policyname               ilike '%profile_blurred%'
              )
         )

  union all

  select 11,
         'no hay SELECT de cliente sobre profile-blurred',
         not exists (
           select 1
             from pg_policies
            where schemaname = 'storage'
              and tablename  = 'objects'
              and cmd in ('SELECT', 'ALL')
              and ('authenticated' = any (roles) or 'anon' = any (roles) or 'public' = any (roles))
              and (
                    coalesce(qual, '') ilike '%profile-blurred%'
                 or policyname        ilike '%profile_blurred%'
              )
         )
)
select ord,
       check_name,
       case when ok then 'PASS' else 'FAIL' end as verdict
  from checks
 order by ord;

-- ---------------------------------------------------------------------------
-- Anexo informativo: todas las policies de storage.objects que mencionan
-- estos buckets, con su texto real. Sirve para auditoría humana; no altera
-- el veredicto anterior.
-- ---------------------------------------------------------------------------
select policyname,
       permissive,
       roles,
       cmd,
       qual,
       with_check
  from pg_policies
 where schemaname = 'storage'
   and tablename  = 'objects'
   and (
         policyname               ilike '%profile%'
      or coalesce(qual, '')       ilike '%profile-original%'
      or coalesce(qual, '')       ilike '%profile-blurred%'
      or coalesce(with_check, '') ilike '%profile-original%'
      or coalesce(with_check, '') ilike '%profile-blurred%'
   )
 order by policyname;
