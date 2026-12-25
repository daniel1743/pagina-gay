-- CHACTIVO V2 · legal receipt recovery · LOCAL CANDIDATE ONLY
-- Do not apply remotely without Daniel's approval and a read-only preflight.
-- This migration creates the missing per-document receipt substrate. It does
-- not declare legal versions, publish draft text, or accept any document.

begin;

do $preflight$
begin
  if to_regclass('public.profiles') is null then
    raise exception 'ABORT_PRECHECK: public.profiles is missing';
  end if;
  if to_regclass('public.onboarding_policy_receipts') is null then
    raise exception 'ABORT_PRECHECK: public.onboarding_policy_receipts is missing';
  end if;
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'onboarding_policy_receipts' and column_name = 'user_id')
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'onboarding_policy_receipts' and column_name = 'age_rule_version')
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'onboarding_policy_receipts' and column_name = 'age_attestation') then
    raise exception 'ABORT_PRECHECK: onboarding_policy_receipts contract is incomplete';
  end if;
  if to_regclass('public.legal_documents') is not null or to_regclass('public.legal_acceptances') is not null then
    raise exception 'ABORT_PRECHECK: legal receipt objects already exist; inspect drift before applying';
  end if;
  if to_regprocedure('public.legal_accept_document(text,text,text)') is not null
     or to_regprocedure('public.legal_acceptance_state()') is not null then
    raise exception 'ABORT_PRECHECK: legal receipt RPC already exists; inspect drift before applying';
  end if;
end $preflight$;

create table public.legal_documents (
  document_type text primary key check (document_type in ('community_policy', 'terms', 'privacy')),
  is_required boolean not null default true,
  current_version text,
  declared_at timestamptz,
  notes text
);

insert into public.legal_documents (document_type, is_required, notes)
values
  ('community_policy', true, 'Version must be declared after legal approval.'),
  ('terms', true, 'Version must be declared after legal approval.'),
  ('privacy', true, 'Version must be declared after legal approval.')
on conflict (document_type) do nothing;

create table public.legal_acceptances (
  id uuid primary key default gen_random_uuid(),
  -- Deliberadamente no CASCADE: borrar una cuenta no puede destruir la prueba
  -- de aceptación. La baja/anonymización requiere un procedimiento separado.
  user_id uuid not null references public.profiles(id),
  document_type text not null references public.legal_documents(document_type),
  document_version text not null,
  age_rule_version text not null,
  age_attestation boolean not null check (age_attestation is true),
  accepted_at timestamptz not null default now(),
  acceptance_source text not null check (acceptance_source in ('onboarding', 'registration')),
  client_mutation_id text not null,
  constraint legal_acceptances_unique unique (user_id, document_type, document_version)
);

create index if not exists legal_acceptances_user_document_idx
  on public.legal_acceptances (user_id, document_type, accepted_at desc);

alter table public.legal_documents enable row level security;
alter table public.legal_acceptances enable row level security;
revoke all on public.legal_documents from public, anon, authenticated;
revoke all on public.legal_acceptances from public, anon, authenticated;
grant select on public.legal_documents to authenticated;
grant select on public.legal_acceptances to authenticated;

drop policy if exists legal_documents_authenticated_read on public.legal_documents;
create policy legal_documents_authenticated_read on public.legal_documents
  for select to authenticated using (true);

drop policy if exists legal_acceptances_owner_read on public.legal_acceptances;
create policy legal_acceptances_owner_read on public.legal_acceptances
  for select to authenticated using ((select auth.uid()) = user_id);

create function public.legal_accept_document(
  p_document_type text,
  p_acceptance_source text,
  p_client_mutation_id text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_doc public.legal_documents%rowtype;
  v_age_rule_version text;
  v_age_attestation boolean;
  v_id uuid;
  v_accepted_at timestamptz;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_document_type not in ('community_policy', 'terms', 'privacy') then
    raise exception 'DOCUMENT_TYPE_INVALID' using errcode = '22023';
  end if;
  if p_acceptance_source not in ('onboarding', 'registration') then
    raise exception 'ACCEPTANCE_SOURCE_INVALID' using errcode = '22023';
  end if;
  if p_client_mutation_id is null or char_length(btrim(p_client_mutation_id)) < 8 then
    raise exception 'INVALID_INPUT: client_mutation_id' using errcode = '22023';
  end if;

  select * into v_doc from public.legal_documents where document_type = p_document_type;
  if v_doc.document_type is null or v_doc.current_version is null then
    raise exception 'DOCUMENT_VERSION_NOT_DECLARED' using errcode = '22023';
  end if;

  select r.age_rule_version, r.age_attestation
    into v_age_rule_version, v_age_attestation
    from public.onboarding_policy_receipts r
   where r.user_id = v_uid;
  if v_age_attestation is not true or v_age_rule_version is null then
    raise exception 'AGE_ATTESTATION_REQUIRED' using errcode = '22023';
  end if;

  insert into public.legal_acceptances
    (user_id, document_type, document_version, age_rule_version, age_attestation,
     acceptance_source, client_mutation_id)
  values
    (v_uid, p_document_type, v_doc.current_version, v_age_rule_version, true,
     p_acceptance_source, btrim(p_client_mutation_id))
  on conflict (user_id, document_type, document_version) do nothing
  returning id, accepted_at into v_id, v_accepted_at;

  if v_id is null then
    select id, accepted_at into v_id, v_accepted_at
      from public.legal_acceptances
     where user_id = v_uid
       and document_type = p_document_type
       and document_version = v_doc.current_version;
  end if;

  return jsonb_build_object(
    'acceptance_id', v_id,
    'document_type', p_document_type,
    'document_version', v_doc.current_version,
    'accepted_at', v_accepted_at
  );
end;
$$;

create function public.legal_acceptance_state()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'documents', coalesce((
      select jsonb_agg(jsonb_build_object(
        'documentType', d.document_type,
        'required', d.is_required,
        'currentVersion', d.current_version,
        'declared', d.current_version is not null,
        'accepted', exists (
          select 1 from public.legal_acceptances a
          where a.user_id = auth.uid()
            and a.document_type = d.document_type
            and a.document_version = d.current_version
        )
      ) order by d.document_type)
      from public.legal_documents d
    ), '[]'::jsonb),
    'complete', not exists (
      select 1 from public.legal_documents d
      where d.is_required
        and (d.current_version is null or not exists (
          select 1 from public.legal_acceptances a
          where a.user_id = auth.uid()
            and a.document_type = d.document_type
            and a.document_version = d.current_version
        ))
    )
  )
  where auth.uid() is not null;
$$;

revoke all on function public.legal_accept_document(text, text, text) from public, anon;
revoke all on function public.legal_acceptance_state() from public, anon;
grant execute on function public.legal_accept_document(text, text, text) to authenticated, service_role;
grant execute on function public.legal_acceptance_state() to authenticated, service_role;

commit;

-- ROLLBACK (manual, only after owner approval; never run automatically):
-- Use `R34_LEGAL_ROLLBACK_GUARDED.sql`. It aborts if a version or receipt exists.
-- begin;
-- revoke all on function public.legal_acceptance_state() from authenticated, service_role;
-- revoke all on function public.legal_accept_document(text, text, text) from authenticated, service_role;
-- drop function if exists public.legal_acceptance_state();
-- drop function if exists public.legal_accept_document(text, text, text);
-- drop policy if exists legal_acceptances_owner_read on public.legal_acceptances;
-- drop policy if exists legal_documents_authenticated_read on public.legal_documents;
-- drop table if exists public.legal_acceptances;
-- drop table if exists public.legal_documents;
-- commit;
