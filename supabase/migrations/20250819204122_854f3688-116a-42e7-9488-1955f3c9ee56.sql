-- Fix the duplicate organizations manually
-- Rename the newer organization (the one without email)
UPDATE public.organizations 
SET name = 'Simplexity (2)'
WHERE id = 'ae9490d8-695b-4e57-b2e9-9eba1cacaf25';

-- Verify the update worked
SELECT id, name, email FROM organizations WHERE name LIKE 'Simplexity%';