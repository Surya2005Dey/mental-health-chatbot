-- Real-person chat. Run once in the Supabase SQL editor, after 001 and 002.
-- Safe to run again.

-- People allowed to answer. Only you (in the SQL editor) can add or remove them.
create table if not exists listeners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  is_active boolean not null default true,
  -- Updated by the listener desk while it is open.
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists support_chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  listener_id uuid references listeners(user_id) on delete set null,
  listener_name text,
  status text not null default 'waiting' check (status in ('waiting', 'active', 'closed')),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

-- One open chat per person.
create unique index if not exists support_chats_one_open on support_chats (user_id) where status <> 'closed';

create table if not exists support_messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references support_chats(id) on delete cascade,
  -- Kept empty, not deleted, if a listener later deletes their account.
  sender_id uuid references auth.users(id) on delete set null,
  sender_role text not null check (sender_role in ('user', 'listener')),
  content text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists support_messages_chat on support_messages (chat_id, created_at);
create index if not exists support_messages_sender on support_messages (sender_id, created_at);

create or replace function is_listener() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from listeners where user_id = auth.uid() and is_active);
$$;

alter table listeners enable row level security;
alter table support_chats enable row level security;
alter table support_messages enable row level security;

-- Signed-out visitors get nothing. Signed-in people can read, and can add rows by
-- filling only the columns listed here: nobody can backdate or pre-assign a chat.
-- Chats are changed only through the functions below.
revoke all on listeners, support_chats, support_messages from anon;
revoke insert, update, delete, truncate, references, trigger on listeners, support_chats, support_messages from authenticated;
grant insert (user_id) on support_chats to authenticated;
grant insert (id, chat_id, sender_id, sender_role, content) on support_messages to authenticated;

drop policy if exists "see own listener row" on listeners;
create policy "see own listener row" on listeners
  for select to authenticated using (user_id = auth.uid());

-- A person sees their own chats. A listener sees waiting chats and the chats they took.
drop policy if exists "read chats" on support_chats;
create policy "read chats" on support_chats
  for select to authenticated using (
    user_id = auth.uid()
    or (is_listener() and (status = 'waiting' or listener_id = auth.uid()))
  );

drop policy if exists "start own chat" on support_chats;
create policy "start own chat" on support_chats
  for insert to authenticated with check (
    user_id = auth.uid() and status = 'waiting' and listener_id is null and listener_name is null
  );

-- There is no update policy: chats change only through the functions below.

-- Whoever can see a chat can read its messages.
drop policy if exists "read messages" on support_messages;
create policy "read messages" on support_messages
  for select to authenticated using (
    exists (select 1 from support_chats c where c.id = support_messages.chat_id)
  );

drop policy if exists "send messages" on support_messages;
create policy "send messages" on support_messages
  for insert to authenticated with check (
    sender_id = auth.uid()
    and (
      (sender_role = 'user' and exists (
        select 1 from support_chats c
        where c.id = support_messages.chat_id and c.user_id = auth.uid() and c.status <> 'closed'
      ))
      or
      (sender_role = 'listener' and is_listener() and exists (
        select 1 from support_chats c
        where c.id = support_messages.chat_id and c.listener_id = auth.uid() and c.status = 'active'
      ))
    )
  );

-- Flood limits, high enough that someone in distress will not hit them.
create or replace function limit_support_messages() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from support_messages
      where sender_id = new.sender_id and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'too_many_messages' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists support_messages_limit on support_messages;
create trigger support_messages_limit before insert on support_messages
  for each row execute function limit_support_messages();

create or replace function limit_support_chats() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from support_chats
      where user_id = new.user_id and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too_many_chats' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists support_chats_limit on support_chats;
create trigger support_chats_limit before insert on support_chats
  for each row execute function limit_support_chats();

create or replace function claim_support_chat(p_chat_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_name text;
begin
  update listeners set last_seen_at = now()
   where user_id = auth.uid() and is_active
  returning display_name into v_name;
  if v_name is null then
    return false;
  end if;
  update support_chats
     set listener_id = auth.uid(), listener_name = v_name, status = 'active'
   where id = p_chat_id and status = 'waiting' and user_id <> auth.uid();
  return found;
end;
$$;

-- A listener gives a chat back so someone else can answer it.
create or replace function release_support_chat(p_chat_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update support_chats
     set listener_id = null, listener_name = null, status = 'waiting'
   where id = p_chat_id and status = 'active' and listener_id = auth.uid();
  return found;
end;
$$;

-- The desk calls this every few seconds. It also frees chats whose listener has
-- gone quiet for 3 minutes while the person is still waiting for an answer.
create or replace function listener_heartbeat() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update listeners set last_seen_at = now() where user_id = auth.uid() and is_active;
  if not found then
    return false;
  end if;
  update support_chats c
     set listener_id = null, listener_name = null, status = 'waiting'
    from listeners l
   where c.status = 'active'
     and l.user_id = c.listener_id
     and (not l.is_active or l.last_seen_at is null or l.last_seen_at < now() - interval '3 minutes')
     and coalesce(
       (select m.sender_role from support_messages m where m.chat_id = c.id order by m.created_at desc limit 1),
       'user'
     ) = 'user';
  return true;
end;
$$;

-- Removing or switching off a listener puts their open chats back in the queue.
create or replace function release_listener_chats() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update support_chats
     set listener_id = null, listener_name = null, status = 'waiting'
   where listener_id = old.user_id and status = 'active';
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists listeners_switched_off on listeners;
create trigger listeners_switched_off after update of is_active on listeners
  for each row when (old.is_active and not new.is_active) execute function release_listener_chats();

drop trigger if exists listeners_removed on listeners;
create trigger listeners_removed before delete on listeners
  for each row execute function release_listener_chats();

-- The person can always end their own chat. A listener cannot end it if the person
-- wrote something after the last message the listener's screen showed.
create or replace function close_support_chat(p_chat_id uuid, p_seen_until timestamptz default null) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update support_chats c
     set status = 'closed', closed_at = now()
   where c.id = p_chat_id and c.status <> 'closed'
     and (
       c.user_id = auth.uid()
       or (
         c.listener_id = auth.uid() and is_listener()
         and not exists (
           select 1 from support_messages m
           where m.chat_id = c.id and m.sender_role = 'user'
             and m.created_at > coalesce(p_seen_until, '-infinity'::timestamptz)
         )
       )
     );
  return found;
end;
$$;

-- Lets the person's screen say honestly whether anyone is there.
create or replace function listener_presence() returns table (any_online boolean, mine_online boolean)
language sql stable security definer set search_path = public as $$
  select
    exists (select 1 from listeners
            where is_active and last_seen_at > now() - interval '3 minutes'),
    exists (select 1 from support_chats c join listeners l on l.user_id = c.listener_id
            where c.user_id = auth.uid() and c.status = 'active'
              and l.is_active and l.last_seen_at > now() - interval '3 minutes');
$$;

revoke execute on function
  is_listener(), claim_support_chat(uuid), release_support_chat(uuid), listener_heartbeat(),
  close_support_chat(uuid, timestamptz), listener_presence()
  from public, anon;
grant execute on function
  is_listener(), claim_support_chat(uuid), release_support_chat(uuid), listener_heartbeat(),
  close_support_chat(uuid, timestamptz), listener_presence()
  to authenticated;
-- These run only as triggers.
revoke execute on function limit_support_messages(), limit_support_chats(), release_listener_chats()
  from public, anon, authenticated;

-- To make someone a listener, have them sign up and confirm their email, then run:
--
--   insert into listeners (user_id, display_name)
--   select id, 'Priya' from auth.users
--   where email = 'listener@example.com' and email_confirmed_at is not null;
--
-- To stop someone: update listeners set is_active = false where display_name = 'Priya';
