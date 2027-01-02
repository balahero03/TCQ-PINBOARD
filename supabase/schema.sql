-- ─────────────────────────────────────────────────────────────────────────────
-- TCQ Pinboard database. Run this once in the Supabase SQL editor
-- (Dashboard → SQL Editor → New query → paste → Run). It is safe to run again.
-- For a database that already exists, run the upgrade-*.sql files it hasn't had first.
--
-- Who can do what:
--   anyone       sees live events whose last day is today (India time) or later, from
--                organisers in good standing (suspending one hides their events)
--   organisers   (called "pinners" on the site) sign up (status 'pending'); once an admin approves them they
--                can post events, edit or delete their own, and see their stats
--   admins       see and manage every event and every organiser
-- Everything is enforced here with row-level security, not just in the app.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Tables ───────────────────────────────────────────────────────────────────

create table if not exists public.organisers (
  id               uuid primary key references auth.users (id) on delete cascade,
  org_name         text not null check (char_length(org_name) between 2 and 80),
  email            text not null,
  phone            text check (phone is null or phone ~ '^\+[1-9][0-9]{7,14}$'),   -- only the owner and admins can read it
  status           text not null default 'pending'
                   check (status in ('pending', 'approved', 'rejected', 'suspended')),
  role             text not null default 'organiser' check (role in ('organiser', 'admin')),
  is_tcq           boolean not null default false,   -- TCQ's own account: its events count as TCQ events
  accepted_rules_at timestamptz,
  created_at       timestamptz not null default now(),
  reviewed_at      timestamptz
);

create table if not exists public.events (
  id               uuid primary key default gen_random_uuid(),
  organiser_id     uuid not null references public.organisers (id) on delete cascade,
  org_name         text not null,                    -- copied from the organiser when posted
  is_tcq           boolean not null default false,   -- copied from the organiser when posted
  title            text not null check (char_length(title) between 2 and 100),
  event_date       date not null,
  end_date         date,                             -- last day of a multi-day event; null = one day
  area             text not null check (char_length(area) between 2 and 60),
  booking_url      text check (booking_url is null or booking_url ~ '^https://[^\s]+$'),
  rsvp_in_person   boolean not null default false,   -- no booking link needed
  rsvp_phone       text check (rsvp_phone is null or rsvp_phone ~ '^\+[1-9][0-9]{7,14}$'),   -- shown on the board
  posted_as        text check (posted_as in ('organiser', 'company', 'friend', 'shoutout')),   -- "Who are you?"; null on older events
  poster_path      text not null,
  thumb_path       text,                             -- small copy for the board; null = use the poster
  poster_w         int not null check (poster_w > 0),
  poster_h         int not null check (poster_h > 0),
  status           text not null default 'live' check (status in ('live', 'taken_down')),
  takedown_reason  text check (takedown_reason is null or char_length(takedown_reason) <= 200),
  views            int not null default 0,
  clicks           int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint events_end_date_check check (end_date is null or (end_date > event_date and end_date <= event_date + 365))
);

create index if not exists events_board_idx on public.events (status, event_date);
create index if not exists events_organiser_idx on public.events (organiser_id);

-- ── Helpers ──────────────────────────────────────────────────────────────────

-- Events stay up until midnight at the end of their day in India.
create or replace function public.today_ist() returns date
language sql stable as $$ select (now() at time zone 'Asia/Kolkata')::date $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from organisers where id = auth.uid() and role = 'admin' and status = 'approved')
$$;

create or replace function public.is_approved() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from organisers where id = auth.uid() and status = 'approved')
$$;

-- Whether an organiser is in good standing (readable inside public policies,
-- where the visitor can't see the organisers table itself).
create or replace function public.organiser_ok(org_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from organisers where id = org_id and status = 'approved')
$$;

-- ── Sign-up: every new auth user gets a pending organiser row ───────────────

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into organisers (id, org_name, email, phone, accepted_rules_at)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'org_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    -- An odd number is left out rather than blocking the sign-up.
    substring(new.raw_user_meta_data ->> 'phone' from '^\+[1-9][0-9]{7,14}$'),
    case when new.raw_user_meta_data ->> 'accepted_rules' = 'true' then now() end
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- ── Guards: what a non-admin may change ─────────────────────────────────────
-- These run as the calling role (not security definer) so current_user tells
-- an app user ('authenticated'/'anon') apart from the SQL editor or service role.

create or replace function public.guard_organiser_update() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') and not is_admin() then
    if new.status is distinct from old.status or new.role is distinct from old.role
       or new.is_tcq is distinct from old.is_tcq or new.email is distinct from old.email
       or new.id is distinct from old.id or new.accepted_rules_at is distinct from old.accepted_rules_at then
      raise exception 'Only an admin can change that';
    end if;
  end if;
  if new.status is distinct from old.status then
    new.reviewed_at := now();
  end if;
  return new;
end $$;

drop trigger if exists organisers_guard on public.organisers;
create trigger organisers_guard
  before update on public.organisers for each row execute function public.guard_organiser_update();

create or replace function public.prepare_event() returns trigger
language plpgsql set search_path = public as $$
declare
  org organisers;
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.organiser_id := auth.uid();
      new.status := 'live';
      new.takedown_reason := null;
      new.views := 0;
      new.clicks := 0;
    elsif not is_admin() then
      -- Owners edit the details; moderation fields and counters are not theirs to change.
      if new.status is distinct from old.status or new.takedown_reason is distinct from old.takedown_reason
         or new.organiser_id is distinct from old.organiser_id
         or new.views is distinct from old.views or new.clicks is distinct from old.clicks then
        raise exception 'Only an admin can change that';
      end if;
    end if;
  end if;

  select * into org from organisers where id = new.organiser_id;
  if tg_op = 'INSERT' then
    new.org_name := org.org_name;
    new.is_tcq := org.is_tcq;
  end if;
  if new.status = 'live' then
    new.takedown_reason := null;
  end if;
  -- A view or click bump is not an edit.
  if tg_op = 'INSERT' or (new.views = old.views and new.clicks = old.clicks) then
    new.updated_at := now();
  end if;
  return new;
end $$;

drop trigger if exists events_prepare on public.events;
create trigger events_prepare
  before insert or update on public.events for each row execute function public.prepare_event();

-- ── Row-level security ───────────────────────────────────────────────────────

alter table public.organisers enable row level security;
alter table public.events enable row level security;

drop policy if exists "organisers: read own or admin" on public.organisers;
create policy "organisers: read own or admin" on public.organisers
  for select to authenticated using (id = auth.uid() or is_admin());

drop policy if exists "organisers: update own or admin" on public.organisers;
create policy "organisers: update own or admin" on public.organisers
  for update to authenticated using (id = auth.uid() or is_admin()) with check (id = auth.uid() or is_admin());

drop policy if exists "events: public board" on public.events;
create policy "events: public board" on public.events
  for select to anon, authenticated
  using (status = 'live' and coalesce(end_date, event_date) >= today_ist() and organiser_ok(organiser_id));

drop policy if exists "events: read own" on public.events;
create policy "events: read own" on public.events
  for select to authenticated using (organiser_id = auth.uid());

drop policy if exists "events: admin reads all" on public.events;
create policy "events: admin reads all" on public.events
  for select to authenticated using (is_admin());

drop policy if exists "events: approved organisers post" on public.events;
create policy "events: approved organisers post" on public.events
  for insert to authenticated
  with check (organiser_id = auth.uid() and is_approved() and coalesce(end_date, event_date) >= today_ist());

drop policy if exists "events: owners edit" on public.events;
create policy "events: owners edit" on public.events
  for update to authenticated
  using (organiser_id = auth.uid() and is_approved())
  with check (organiser_id = auth.uid() and coalesce(end_date, event_date) >= today_ist());

drop policy if exists "events: admin edits" on public.events;
create policy "events: admin edits" on public.events
  for update to authenticated using (is_admin()) with check (is_admin());

drop policy if exists "events: owners or admin delete" on public.events;
create policy "events: owners or admin delete" on public.events
  for delete to authenticated using (organiser_id = auth.uid() or is_admin());

-- ── View and booking-click counters (callable by anyone, one row at a time) ──

create or replace function public.record_view(event_id uuid) returns void
language sql security definer set search_path = public as $$
  update events set views = views + 1
  where id = event_id and status = 'live' and coalesce(end_date, event_date) >= today_ist() and organiser_ok(organiser_id)
$$;

create or replace function public.record_click(event_id uuid) returns void
language sql security definer set search_path = public as $$
  update events set clicks = clicks + 1
  where id = event_id and status = 'live' and coalesce(end_date, event_date) >= today_ist() and organiser_ok(organiser_id)
$$;

grant execute on function public.record_view(uuid), public.record_click(uuid) to anon, authenticated;

-- The pinner with the most events on the board so far (at least two), for
-- the star. TCQ and admins don't count, nor do events that were taken down.
create or replace function public.top_contributor() returns table (id uuid, name text, pins bigint)
language sql stable security definer set search_path = public as $$
  select o.id, o.org_name, count(*)
  from organisers o join events e on e.organiser_id = o.id
  where o.status = 'approved' and o.role <> 'admin' and not o.is_tcq and e.status = 'live'
  group by o.id
  having count(*) >= 2
  order by count(*) desc, o.created_at
  limit 1
$$;

grant execute on function public.top_contributor() to anon, authenticated;

-- ── Poster images: a public bucket; organisers write only to their own folder ─

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('posters', 'posters', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "posters: approved organisers upload to own folder" on storage.objects;
create policy "posters: approved organisers upload to own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'posters' and (storage.foldername(name))[1] = auth.uid()::text and is_approved());

drop policy if exists "posters: owners or admin read" on storage.objects;
create policy "posters: owners or admin read" on storage.objects
  for select to authenticated
  using (bucket_id = 'posters' and ((storage.foldername(name))[1] = auth.uid()::text or is_admin()));

drop policy if exists "posters: owners or admin delete" on storage.objects;
create policy "posters: owners or admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'posters' and ((storage.foldername(name))[1] = auth.uid()::text or is_admin()));
