-- Update the user role to admin for ssrivarsha06@gmail.com
UPDATE public.user_roles 
SET role = 'admin'::app_role 
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'ssrivarsha06@gmail.com');