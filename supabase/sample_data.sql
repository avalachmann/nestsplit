-- NestSplit sample data for the grading test account.
--
-- BEFORE RUNNING: change the two emails on the next lines to your test account
-- and your second (roommate) account. Then run the whole file in the SQL Editor.
--
-- It creates a group called "Pullman Fall 2027" owned by the test account, adds the
-- roommate, and fills it with listings, rooms, rent splits and votes. Running it
-- again replaces that group, so it is safe to re-run.

do $$
declare
  test_email     text := 'test@nestsplit.com';      -- <-- your test account
  roommate_email text := 'roommate@nestsplit.com';  -- <-- your second account

  owner_id uuid;
  mate_id  uuid;
  owner_name text;
  mate_name  text;
  gid uuid;
  l1 uuid; l2 uuid; l3 uuid; l4 uuid; l5 uuid;
begin
  select id into owner_id from auth.users where lower(email) = lower(test_email);
  select id into mate_id  from auth.users where lower(email) = lower(roommate_email);
  if owner_id is null then
    raise exception 'No account with email %. Fix test_email at the top.', test_email;
  end if;
  if mate_id is null then
    raise exception 'No account with email %. Fix roommate_email at the top.', roommate_email;
  end if;

  select coalesce(nullif(display_name, ''), 'Test User') into owner_name from public.profiles where id = owner_id;
  select coalesce(nullif(display_name, ''), 'Roommate')  into mate_name  from public.profiles where id = mate_id;

  -- Replace an earlier copy of the sample group.
  delete from public.groups where name = 'Pullman Fall 2027' and created_by = owner_id;

  insert into public.groups (name, created_by) values ('Pullman Fall 2027', owner_id)
  returning id into gid;
  insert into public.group_members (group_id, user_id) values (gid, owner_id), (gid, mate_id);

  -- 1. Close to campus, split by features (private bathroom premium).
  insert into public.listings (group_id, created_by, title, address, link, notes, rent, bedrooms,
    bathrooms, utilities, parking, deposit, fees, lease_start, lease_end, lat, lon, distance_miles,
    split_method, bath_premium, created_at)
  values (gid, owner_id, 'Colorado St townhouse', '1000 NE Colorado St, Pullman, WA', '',
    'Toured Nov 30. In-unit laundry, new carpet. One bedroom has its own bathroom.',
    2250, 3, 2, 180, 0, 1500, 150, '2027-08-01', '2028-07-31',
    46.7335240, -117.1664530, 0.24, 'features', 60, now() - interval '4 days')
  returning id into l1;
  insert into public.rooms (listing_id, roommate_name, sqft, private_bath, has_parking, income, created_at) values
    (l1, owner_name, 160, true,  false, null, now() - interval '3 days'),
    (l1, mate_name,  140, false, false, null, now() - interval '3 days' + interval '1 ms'),
    (l1, 'Jordan',   130, false, false, null, now() - interval '3 days' + interval '2 ms');
  insert into public.votes (listing_id, user_id, value, comment) values
    (l1, owner_id, 1, 'Walkable to campus and I''m happy to pay a bit more for the private bath.'),
    (l1, mate_id,  1, 'Laundry in the unit is a big plus. My top pick so far.');

  -- 2. House with a yard, split by room size, one parking spot.
  insert into public.listings (group_id, created_by, title, address, link, notes, rent, bedrooms,
    bathrooms, utilities, parking, deposit, fees, lease_start, lease_end, lat, lon, distance_miles,
    split_method, bath_premium, created_at)
  values (gid, mate_id, 'Maple St house with yard', '605 NE Maple St, Pullman, WA', '',
    'Big backyard and a driveway. Bedrooms are very different sizes.',
    2100, 3, 1.5, 220, 60, 2100, 100, '2027-08-15', '2028-08-14',
    46.7350617, -117.1735930, 0.58, 'size', 50, now() - interval '3 days')
  returning id into l2;
  insert into public.rooms (listing_id, roommate_name, sqft, private_bath, has_parking, income, created_at) values
    (l2, owner_name, 180, false, true,  null, now() - interval '2 days'),
    (l2, mate_name,  150, false, false, null, now() - interval '2 days' + interval '1 ms'),
    (l2, 'Jordan',   115, false, false, null, now() - interval '2 days' + interval '2 ms');
  insert into public.votes (listing_id, user_id, value, comment) values
    (l2, owner_id, 1, 'Love the yard. Splitting by size feels fair since my room is biggest.'),
    (l2, mate_id, -1, 'Only 1.5 bathrooms for three people could get rough.');

  -- 3. Cheapest rent, no rooms set up yet (shows the even-split estimate).
  insert into public.listings (group_id, created_by, title, address, link, notes, rent, bedrooms,
    bathrooms, utilities, parking, deposit, fees, lease_start, lease_end, lat, lon, distance_miles,
    split_method, bath_premium, created_at)
  values (gid, mate_id, 'Northwood Dr apartment', '1500 NE Northwood Dr, Pullman, WA', '',
    'Lowest rent we''ve found. On the bus route but a long walk.',
    1950, 3, 2, 150, 75, 950, 250, '2027-08-01', '2028-07-31',
    46.7433710, -117.1491090, 1.06, 'equal', 50, now() - interval '2 days')
  returning id into l3;
  insert into public.votes (listing_id, user_id, value, comment) values
    (l3, mate_id, 1, 'Cheapest option, but we''d need to take the bus.');

  -- 4. Farther away, split by income.
  insert into public.listings (group_id, created_by, title, address, link, notes, rent, bedrooms,
    bathrooms, utilities, parking, deposit, fees, lease_start, lease_end, lat, lon, distance_miles,
    split_method, bath_premium, created_at)
  values (gid, owner_id, 'Military Hill duplex', '300 NW Clay Ct, Pullman, WA', '',
    'Quiet street, two full bathrooms. Trying an income-based split since our jobs pay differently.',
    2400, 3, 2, 200, 0, 2400, 0, '2027-09-01', '2028-08-31',
    46.7525182, -117.1743902, 1.58, 'income', 50, now() - interval '1 day')
  returning id into l4;
  insert into public.rooms (listing_id, roommate_name, sqft, private_bath, has_parking, income, created_at) values
    (l4, owner_name, 150, false, false, 1800, now() - interval '1 day'),
    (l4, mate_name,  150, false, false, 1400, now() - interval '1 day' + interval '1 ms'),
    (l4, 'Jordan',   140, false, false, 1200, now() - interval '1 day' + interval '2 ms');
  insert into public.votes (listing_id, user_id, value, comment) values
    (l4, owner_id, -1, 'Too far to walk to class in the winter.');

  -- 5. Archived: no longer available.
  insert into public.listings (group_id, created_by, title, address, link, notes, rent, bedrooms,
    bathrooms, utilities, parking, deposit, fees, lease_start, lease_end, lat, lon, distance_miles,
    split_method, bath_premium, archived, created_at)
  values (gid, owner_id, 'Downtown loft', '460 SE Paradise St, Pullman, WA', '',
    'Landlord said it was leased to another group. Archived.',
    1800, 2, 1, 140, 0, 1800, 75, '2027-08-01', '2028-07-31',
    46.7288748, -117.1794140, 0.81, 'equal', 50, true, now() - interval '5 days')
  returning id into l5;

  -- Private move-in savings (use case 4). The test account is on track for the
  -- Colorado St townhouse; the roommate is a little short.
  insert into public.savings (group_id, user_id, current_savings, monthly_savings) values
    (gid, owner_id, 900, 250),
    (gid, mate_id,  300, 100);

  raise notice 'Sample group created for %', test_email;
end $$;
