-- Make an account the admin. First sign up on the site with this email
-- (pinboard.tcqindia.com/signup), then run this in the Supabase SQL editor,
-- with your email in place of the one below.
update public.organisers
set role = 'admin', status = 'approved', is_tcq = true
where email = 'thecuriosityquotient@gmail.com';
