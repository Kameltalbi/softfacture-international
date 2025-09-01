-- Fix RLS security issues for clients table
-- Remove duplicate RLS policies and ensure proper security

-- First, drop all existing RLS policies on clients table to clean up duplicates
DROP POLICY IF EXISTS "Users can create clients for their organization" ON public.clients;
DROP POLICY IF EXISTS "Users can create organization clients" ON public.clients;
DROP POLICY IF EXISTS "Users can delete clients from their organization" ON public.clients;
DROP POLICY IF EXISTS "Users can delete organization clients" ON public.clients;
DROP POLICY IF EXISTS "Users can delete their organization's clients" ON public.clients;
DROP POLICY IF EXISTS "Users can insert clients in their organization" ON public.clients;
DROP POLICY IF EXISTS "Users can update clients from their organization" ON public.clients;
DROP POLICY IF EXISTS "Users can update organization clients" ON public.clients;
DROP POLICY IF EXISTS "Users can update their organization's clients" ON public.clients;
DROP POLICY IF EXISTS "Users can view clients from their organization" ON public.clients;
DROP POLICY IF EXISTS "Users can view organization clients" ON public.clients;
DROP POLICY IF EXISTS "Users can view their organization's clients" ON public.clients;

-- Ensure RLS is enabled on clients table
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

-- Revoke all permissions for anonymous and public access
REVOKE ALL ON public.clients FROM anon;
REVOKE ALL ON public.clients FROM public;

-- Create clean, secure RLS policies for clients table
-- Only authenticated users can access clients from their organization

-- SELECT policy - users can only view clients from their organization
CREATE POLICY "secure_clients_select" ON public.clients
FOR SELECT
TO authenticated
USING (organization_id = get_user_organization_id());

-- INSERT policy - users can only create clients for their organization
CREATE POLICY "secure_clients_insert" ON public.clients
FOR INSERT
TO authenticated
WITH CHECK (organization_id = get_user_organization_id());

-- UPDATE policy - users can only update clients from their organization
CREATE POLICY "secure_clients_update" ON public.clients
FOR UPDATE
TO authenticated
USING (organization_id = get_user_organization_id())
WITH CHECK (organization_id = get_user_organization_id());

-- DELETE policy - users can only delete clients from their organization
CREATE POLICY "secure_clients_delete" ON public.clients
FOR DELETE
TO authenticated
USING (organization_id = get_user_organization_id());

-- Add additional security: Create function to validate user organization access
CREATE OR REPLACE FUNCTION public.get_user_organization_id()
RETURNS UUID
LANGUAGE SQL
STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT organization_id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1;
$$;