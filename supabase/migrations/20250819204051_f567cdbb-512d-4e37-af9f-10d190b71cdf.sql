-- Fix existing duplicate organizations and prevent future duplicates

-- First, let's rename one of the duplicate Simplexity organizations
-- We'll keep the older one (with email) and rename the newer one (without email)
UPDATE public.organizations 
SET name = 'Simplexity (2)'
WHERE id = 'ae9490d8-695b-4e57-b2e9-9eba1cacaf25' 
  AND email IS NULL;

-- Now add the unique constraint to prevent future duplicates
ALTER TABLE public.organizations 
ADD CONSTRAINT unique_organization_name UNIQUE (name);

-- Update the handle_new_user function to check for existing organization names
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  org_id UUID;
  existing_org_id TEXT;
  org_name TEXT;
  counter INTEGER := 1;
  final_org_name TEXT;
BEGIN
  -- Récupérer l'organization_id depuis les métadonnées
  existing_org_id := NEW.raw_user_meta_data->>'organization_id';
  
  -- Debug logging
  RAISE LOG 'handle_new_user: user_id=%, email=%, existing_org_id=%, metadata=%', 
    NEW.id, NEW.email, existing_org_id, NEW.raw_user_meta_data::text;
  
  -- Si un organization_id est fourni, l'utilisateur est ajouté par un admin
  IF existing_org_id IS NOT NULL AND existing_org_id != '' THEN
    BEGIN
      -- Convertir en UUID et vérifier que l'organisation existe
      org_id := existing_org_id::UUID;
      
      -- Vérifier que l'organisation existe
      IF NOT EXISTS (SELECT 1 FROM public.organizations WHERE id = org_id) THEN
        RAISE EXCEPTION 'Organisation non trouvée: %', org_id;
      END IF;
      
      RAISE LOG 'Ajout d''utilisateur à l''organisation existante: %', org_id;
    EXCEPTION WHEN OTHERS THEN
      RAISE LOG 'Erreur lors de la conversion organization_id: %, erreur: %', existing_org_id, SQLERRM;
      RAISE EXCEPTION 'ID d''organisation invalide: %', existing_org_id;
    END;
  ELSE
    -- Nouvel utilisateur qui s'inscrit - créer une nouvelle organisation
    RAISE LOG 'Création d''une nouvelle organisation pour l''utilisateur: %', NEW.id;
    
    -- Préparer le nom de l'organisation et gérer les doublons
    org_name := COALESCE(NEW.raw_user_meta_data->>'organization_name', 'Mon Organisation');
    final_org_name := org_name;
    
    -- Vérifier et résoudre les conflits de noms
    WHILE EXISTS (SELECT 1 FROM public.organizations WHERE name = final_org_name) LOOP
      counter := counter + 1;
      final_org_name := org_name || ' (' || counter || ')';
    END LOOP;
    
    INSERT INTO public.organizations (
      name, 
      address, 
      email, 
      phone, 
      website, 
      vat_number,
      status,
      plan,
      subscription_start,
      subscription_end
    )
    VALUES (
      final_org_name, -- Utiliser le nom unique
      NEW.raw_user_meta_data->>'organization_address',
      NEW.raw_user_meta_data->>'organization_email',
      NEW.raw_user_meta_data->>'organization_phone',
      NEW.raw_user_meta_data->>'organization_website',
      NEW.raw_user_meta_data->>'organization_vat_number',
      'pending', -- Statut par défaut pour validation par superadmin
      COALESCE(NEW.raw_user_meta_data->>'plan', 'essential'),
      NULL,
      NULL
    )
    RETURNING id INTO org_id;
    
    RAISE LOG 'Nouvelle organisation créée: % avec nom: %', org_id, final_org_name;
  END IF;

  -- Créer le profil utilisateur
  INSERT INTO public.profiles (
    user_id,
    organization_id,
    first_name,
    last_name,
    email,
    role
  ) VALUES (
    NEW.id,
    org_id,
    NEW.raw_user_meta_data->>'first_name',
    NEW.raw_user_meta_data->>'last_name',
    NEW.email,
    CASE 
      WHEN existing_org_id IS NOT NULL THEN 'user' 
      ELSE 'admin' 
    END
  );

  RAISE LOG 'Profil utilisateur créé pour: %', NEW.id;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE LOG 'Erreur dans handle_new_user: %', SQLERRM;
  -- En cas d'erreur, on laisse quand même l'utilisateur se créer
  -- mais on logue l'erreur pour déboguer
  RETURN NEW;
END;
$$;