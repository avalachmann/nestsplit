-- NestSplit database setup
-- Run this whole file once in Supabase: SQL Editor > New query > paste > Run.
-- It creates every table the app uses and the privacy rules (row-level security)
-- that make sure people only see data for groups they belong to.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- One profile per user account, holding the name other roommates see.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now()
);

-- A roommate group. Anyone with the invite code can join.
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  invite_code text not null unique
    default lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  created_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Who belongs to which group.
create table if not exists public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- A candidate apartment or house saved by the group.
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  address text not null default '',
  link text not null default '',
  notes text not null default '',
  rent numeric(10, 2) not null check (rent >= 0),          -- total monthly rent
  bedrooms int not null default 1 check (bedrooms between 1 and 10),
  bathrooms numeric(3, 1) not null default 1 check (bathrooms >= 0),
  utilities numeric(10, 2) not null default 0 check (utilities >= 0),  -- monthly estimate, total
  parking numeric(10, 2) not null default 0 check (parking >= 0),      -- monthly, total
  deposit numeric(10, 2) not null default 0 check (deposit >= 0),
  fees numeric(10, 2) not null default 0 check (fees >= 0),            -- one-time move-in fees
  lease_start date,
  lease_end date,
  lat double precision,
  lon double precision,
  distance_miles numeric(6, 2),                                         -- to campus
  split_method text not null default 'equal'
    check (split_method in ('equal', 'size', 'features', 'income')),
  bath_premium numeric(10, 2) not null default 50 check (bath_premium >= 0),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Rooms in a listing, each assigned to a roommate by name.
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  roommate_name text not null default '',
  sqft numeric(7, 1) check (sqft is null or sqft > 0),
  private_bath boolean not null default false,
  has_parking boolean not null default false,
  income numeric(12, 2) check (income is null or income >= 0),  -- optional, monthly
  created_at timestamptz not null default now()
);

-- One vote per member per listing, with an optional comment.
create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  comment text not null default '' check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (listing_id, user_id)
);

-- Private move-in savings for each member (use case 4). Only the owner can see it.
create table if not exists public.savings (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  current_savings numeric(12, 2) not null default 0 check (current_savings >= 0),
  monthly_savings numeric(12, 2) not null default 0 check (monthly_savings >= 0),
  updated_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index if not exists listings_group_idx on public.listings (group_id);
create index if not exists rooms_listing_idx on public.rooms (listing_id);
create index if not exists votes_listing_idx on public.votes (listing_id);
create index if not exists group_members_user_idx on public.group_members (user_id);

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------

-- True if the signed-in user belongs to the group.
create or replace function public.is_group_member(gid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.group_members
    where group_id = gid and user_id = auth.uid()
  );
$$;

-- True if the signed-in user belongs to the group that owns the listing.
create or replace function public.is_listing_member(lid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.listings l
    join public.group_members m on m.group_id = l.group_id
    where l.id = lid and m.user_id = auth.uid()
  );
$$;

-- True if the signed-in user shares at least one group with another user.
create or replace function public.shares_group_with(other uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.group_members a
    join public.group_members b on a.group_id = b.group_id
    where a.user_id = auth.uid() and b.user_id = other
  );
$$;

-- Create a group and add the creator as its first member, in one step.
create or replace function public.create_group(group_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  insert into public.groups (name, created_by)
  values (trim(group_name), auth.uid())
  returning id into new_id;
  insert into public.group_members (group_id, user_id) values (new_id, auth.uid());
  return new_id;
end;
$$;

-- Join a group with its invite code. Returns the group's id.
create or replace function public.join_group(code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  gid uuid;
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  select id into gid from public.groups where invite_code = lower(trim(code));
  if gid is null then
    raise exception 'Invite code not found';
  end if;
  insert into public.group_members (group_id, user_id)
  values (gid, auth.uid())
  on conflict do nothing;
  return gid;
end;
$$;

-- Show a group's name on the invite page before the user joins.
create or replace function public.group_name_for_invite(code text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select name from public.groups where invite_code = lower(trim(code));
$$;

-- Group-wide move-in status: each member is ready, not ready, or hasn't entered
-- savings. Reveals only the status, never the dollar amounts.
create or replace function public.group_readiness(gid uuid, needed numeric, by_date date)
returns table (user_id uuid, display_name text, status text)
language sql
stable
security definer
set search_path = public
as $$
  select m.user_id,
         coalesce(p.display_name, ''),
         case
           when s.user_id is null then 'unknown'
           when s.current_savings
                + s.monthly_savings * greatest(0, (by_date - current_date) / 30.0)
                >= needed then 'ready'
           else 'not_ready'
         end
  from public.group_members m
  left join public.profiles p on p.id = m.user_id
  left join public.savings s on s.group_id = m.group_id and s.user_id = m.user_id
  where m.group_id = gid and public.is_group_member(gid);
$$;

-- Make a profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep updated_at current.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists listings_touch on public.listings;
create trigger listings_touch before update on public.listings
  for each row execute function public.touch_updated_at();

drop trigger if exists votes_touch on public.votes;
create trigger votes_touch before update on public.votes
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Privacy rules (row-level security)
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.listings enable row level security;
alter table public.rooms enable row level security;
alter table public.votes enable row level security;
alter table public.savings enable row level security;

-- Profiles: see your own and your roommates'; edit only your own.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_group_with(id));
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Groups: members can see them; only the creator can rename or delete.
-- New groups are made through create_group().
drop policy if exists groups_select on public.groups;
create policy groups_select on public.groups for select to authenticated
  using (public.is_group_member(id));
drop policy if exists groups_update on public.groups;
create policy groups_update on public.groups for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid());
drop policy if exists groups_delete on public.groups;
create policy groups_delete on public.groups for delete to authenticated
  using (created_by = auth.uid());

-- Members: see who is in your groups; leave a group yourself.
-- Joining happens through join_group().
drop policy if exists members_select on public.group_members;
create policy members_select on public.group_members for select to authenticated
  using (public.is_group_member(group_id));
drop policy if exists members_delete on public.group_members;
create policy members_delete on public.group_members for delete to authenticated
  using (user_id = auth.uid());

-- Listings: any member can see, add, edit and archive; only the creator can delete.
drop policy if exists listings_select on public.listings;
create policy listings_select on public.listings for select to authenticated
  using (public.is_group_member(group_id));
drop policy if exists listings_insert on public.listings;
create policy listings_insert on public.listings for insert to authenticated
  with check (public.is_group_member(group_id) and created_by = auth.uid());
drop policy if exists listings_update on public.listings;
create policy listings_update on public.listings for update to authenticated
  using (public.is_group_member(group_id)) with check (public.is_group_member(group_id));
drop policy if exists listings_delete on public.listings;
create policy listings_delete on public.listings for delete to authenticated
  using (created_by = auth.uid());

-- Rooms: any member of the listing's group can manage them.
drop policy if exists rooms_all on public.rooms;
create policy rooms_all on public.rooms for all to authenticated
  using (public.is_listing_member(listing_id))
  with check (public.is_listing_member(listing_id));

-- Votes: members see all votes; each person adds, changes and deletes only their own.
drop policy if exists votes_select on public.votes;
create policy votes_select on public.votes for select to authenticated
  using (public.is_listing_member(listing_id));
drop policy if exists votes_insert on public.votes;
create policy votes_insert on public.votes for insert to authenticated
  with check (user_id = auth.uid() and public.is_listing_member(listing_id));
drop policy if exists votes_update on public.votes;
create policy votes_update on public.votes for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists votes_delete on public.votes;
create policy votes_delete on public.votes for delete to authenticated
  using (user_id = auth.uid());

-- Savings: private to their owner.
drop policy if exists savings_all on public.savings;
create policy savings_all on public.savings for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.is_group_member(group_id));

-- Let signed-in users call the helper functions.
grant execute on function public.create_group(text) to authenticated;
grant execute on function public.join_group(text) to authenticated;
grant execute on function public.group_name_for_invite(text) to authenticated;
grant execute on function public.group_readiness(uuid, numeric, date) to authenticated;

-- Let signed-in users use the tables (newer Supabase projects don't grant this
-- automatically). Row-level security above still limits which rows they reach.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;
