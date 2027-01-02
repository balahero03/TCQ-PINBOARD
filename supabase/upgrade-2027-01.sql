-- Run once in the Supabase SQL editor BEFORE deploying the matching site.
-- It only adds things: nothing is deleted, and the old site keeps working.
-- Safe to run again.
--   1. events can run over several days (end_date) and stay up until the last
--   2. events can say "RSVP in person" and give an RSVP phone number
begin;

alter table public.events
  add column if not exists end_date date,
  add column if not exists rsvp_in_person boolean not null default false,
  add column if not exists rsvp_phone text;

alter table public.events drop constraint if exists events_end_date_check;
alter table public.events add constraint events_end_date_check
  check (end_date is null or (end_date > event_date and end_date <= event_date + 365));
alter table public.events drop constraint if exists events_rsvp_phone_check;
alter table public.events add constraint events_rsvp_phone_check
  check (rsvp_phone is null or rsvp_phone ~ '^\+[1-9][0-9]{7,14}$');

-- The same rules as before, going by an event's last day.
drop policy if exists "events: public board" on public.events;
create policy "events: public board" on public.events
  for select to anon, authenticated
  using (status = 'live' and coalesce(end_date, event_date) >= today_ist() and organiser_ok(organiser_id));

drop policy if exists "events: approved organisers post" on public.events;
create policy "events: approved organisers post" on public.events
  for insert to authenticated
  with check (organiser_id = auth.uid() and is_approved() and coalesce(end_date, event_date) >= today_ist());

drop policy if exists "events: owners edit" on public.events;
create policy "events: owners edit" on public.events
  for update to authenticated
  using (organiser_id = auth.uid() and is_approved())
  with check (organiser_id = auth.uid() and coalesce(end_date, event_date) >= today_ist());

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

commit;

-- Tell the API about the new columns straight away.
notify pgrst, 'reload schema';
