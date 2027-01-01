create or replace function public.opin_moderation_reason(target_content text, max_length integer)
returns text
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_text text := btrim(coalesce(target_content, ''));
  v_normalized text := lower(v_text);
  v_digits text := regexp_replace(v_normalized, '[^0-9]', '', 'g');
begin
  if char_length(v_text) < 1 or char_length(v_text) > max_length then return 'CONTENT_LENGTH'; end if;
  if v_text ~ '[[:cntrl:]]' then return 'CONTROL_CHARACTERS'; end if;
  if v_normalized ~ '(^|[^[:alnum:]])https?://' or v_normalized ~ '(^|[^[:alnum:]])www[.]' then
    return 'CONTACT_LINK_NOT_ALLOWED';
  end if;
  if v_normalized ~ '[[:alnum:]._%+-]+@[[:alnum:].-]+[.][[:alpha:]]{2,}' then
    return 'CONTACT_EMAIL_NOT_ALLOWED';
  end if;
  if char_length(v_digits) >= 9 then
    return 'CONTACT_PHONE_NOT_ALLOWED';
  end if;
  if exists (
    select 1 from public.esencia_moderation_terms t
     where t.active and position(lower(t.term) in v_normalized) > 0
  ) then
    return 'DISALLOWED_TERM';
  end if;
  return null;
end;
$$;

revoke all on function public.opin_moderation_reason(text, integer) from public, anon, authenticated;
