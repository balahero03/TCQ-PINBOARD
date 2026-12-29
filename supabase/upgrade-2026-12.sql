-- Run once in the Supabase SQL editor on a database that already exists, then
-- deploy the matching site straight away (the old site can't post after this).
-- Safe to run again.
--   1. contributors get a phone number
--   2. events get "Who are you?" and a small poster copy
--   3. the top contributor can be looked up for the star
--   4. DELETES these columns from events, with what is in them, for good:
--      event_time, venue, category, wing, description
begin;

alter table public.organisers add column if not exists phone text;
alter table public.organisers drop constraint if exists organisers_phone_check;
alter table public.organisers add constraint organisers_phone_check
  check (phone is null or phone ~ '^\+[1-9][0-9]{7,14}$');

alter table public.events add column if not exists thumb_path text;

alter table public.events add column if not exists posted_as text;
alter table public.events drop constraint if exists events_posted_as_check;
alter table public.events add constraint events_posted_as_check
  check (posted_as in ('organiser', 'company', 'friend', 'shoutout'));

-- Sign-up now saves the phone number.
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

-- Same as before, without the wing.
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

-- The contributor with the most events on the board so far (at least two), for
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

alter table public.events
  drop column if exists event_time,
  drop column if exists venue,
  drop column if exists category,
  drop column if exists wing,
  drop column if exists description;

commit;

-- Tell the API about the new columns straight away.
notify pgrst, 'reload schema';
