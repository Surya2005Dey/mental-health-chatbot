-- Size limits, no access for signed-out visitors, and "delete my account".
-- Run once in the Supabase SQL editor, after 001. Safe to run again.

-- Stop one account from filling the database.
alter table profiles drop constraint if exists profiles_size;
alter table profiles add constraint profiles_size
  check (coalesce(char_length(display_name), 0) <= 100 and coalesce(char_length(avatar_url), 0) <= 500);

alter table mood_entries drop constraint if exists mood_entries_size;
alter table mood_entries add constraint mood_entries_size
  check (coalesce(char_length(notes), 0) <= 5000 and coalesce(cardinality(detected_emotions), 0) <= 20);

alter table journal_entries drop constraint if exists journal_entries_size;
alter table journal_entries add constraint journal_entries_size
  check (char_length(title) <= 300 and char_length(content) <= 50000 and coalesce(cardinality(tags), 0) <= 20);

alter table chat_messages drop constraint if exists chat_messages_size;
alter table chat_messages add constraint chat_messages_size check (char_length(content) <= 8000);

alter table user_alerts drop constraint if exists user_alerts_size;
alter table user_alerts add constraint user_alerts_size check (char_length(message) <= 2000);

-- Nothing here is meant to be read before signing in.
revoke all on profiles, mood_entries, chat_messages, journal_entries, self_care_suggestions, user_alerts from anon;

-- A signed-in person can erase their own account. Everything they wrote goes with it,
-- because each table points at auth.users with "on delete cascade".
create or replace function delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function delete_my_account() from public, anon;
grant execute on function delete_my_account() to authenticated;
