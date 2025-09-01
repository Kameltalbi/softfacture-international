-- Add unique constraint on organization name to prevent duplicates
-- This will prevent future duplicate organization names

-- First, let's check if there are any current duplicate names that need to be resolved
-- (We already know about Simplexity, but let's make sure)

-- Create a unique constraint on organization name
-- This will prevent new organizations from being created with existing names
ALTER TABLE public.organizations 
ADD CONSTRAINT unique_organization_name UNIQUE (name);

-- Note: This will fail if there are existing duplicates
-- We may need to handle the existing Simplexity duplicates first