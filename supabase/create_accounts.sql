-- Run once in Supabase → SQL Editor, after schema.sql.
-- Change the passwords first (at least 6 characters).
select public.create_app_user('stanley', 'CHANGE-ME-1', 'student', 'Stanley');
select public.create_app_user('thomas',  'CHANGE-ME-2', 'tutor',   'Thomas');

-- Later, to reset a password:
-- select public.set_app_password('stanley', 'new-password');
