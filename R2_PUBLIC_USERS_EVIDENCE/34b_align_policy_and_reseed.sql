\set ON_ERROR_STOP on
\pset format unaligned
\pset tuples_only on

-- Align the live harness policy with the production capture (polcmd = 'a',
-- FOR INSERT only). The first bootstrap used FOR ALL ('*') and the candidate's
-- prestate guard correctly refused to run against the wrong shape.
drop policy if exists "Anyone can create user" on public.users;
create policy "Anyone can create user" on public.users
  as permissive for insert to public
  with check (true);

-- Re-seed the two synthetic identities and their dependent rows.
delete from public.messages;
delete from public.notifications;
delete from public.users;

insert into public.users(id, email, username) values
  ('11111111-1111-4111-8111-111111111111', 'synthetic-a@example.invalid', 'synthetic-a'),
  ('22222222-2222-4222-8222-222222222222', 'synthetic-b@example.invalid', 'synthetic-b');
insert into public.notifications(user_id, title, message)
values ('11111111-1111-4111-8111-111111111111', 'synthetic-1', 'isolated fixture');
insert into public.messages(user_id, author_id)
values ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111');

select jsonb_build_object(
  'harness', 'policy_aligned',
  'polcmd', (select polcmd from pg_policy where polrelid = 'public.users'::regclass and polname = 'Anyone can create user'),
  'users', (select count(*) from public.users),
  'policies', (select count(*) from pg_policy where polrelid = 'public.users'::regclass)
) as align_receipt;
