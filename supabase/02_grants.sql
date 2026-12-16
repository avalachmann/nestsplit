-- NestSplit: let signed-in users use the tables.
-- Newer Supabase projects don't grant this automatically. The row-level security
-- rules in schema.sql still decide which rows each person can see or change.
-- Signed-out visitors (anon) get no access to any table.

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;
