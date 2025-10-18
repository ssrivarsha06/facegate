-- Fix access logs RLS policy to prevent forgery
-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Anyone authenticated can insert logs" ON public.access;

-- Create a more restrictive policy that only allows logging for the authenticated user
-- or NULL user_id for failed login attempts where no user was identified
CREATE POLICY "Users can only log their own access attempts"
ON public.access
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid() OR user_id IS NULL
);