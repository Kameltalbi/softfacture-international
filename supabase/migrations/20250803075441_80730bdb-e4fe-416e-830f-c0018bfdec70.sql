-- Fix stock management functions with proper SQL syntax
DROP FUNCTION IF EXISTS public.validate_invoice_stock(uuid);
DROP FUNCTION IF EXISTS public.handle_invoice_stock_on_insert();
DROP FUNCTION IF EXISTS public.handle_invoice_stock_on_update();
DROP FUNCTION IF EXISTS public.validate_invoice_before_status_change();
DROP FUNCTION IF EXISTS public.handle_credit_note_stock();

-- Recréer la fonction get_user_organization_id manquante
CREATE OR REPLACE FUNCTION public.get_user_organization_id()
RETURNS UUID
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  org_id UUID;
BEGIN
  SELECT organization_id INTO org_id
  FROM public.profiles 
  WHERE user_id = auth.uid() 
  LIMIT 1;
  
  RETURN org_id;
END;
$$;

-- Créer les fonctions de gestion de stock
CREATE OR REPLACE FUNCTION public.handle_invoice_stock_on_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  invoice_item RECORD;
  current_stock INTEGER;
  new_stock INTEGER;
BEGIN
  -- Seulement pour les factures envoyées ou payées
  IF NEW.status IN ('sent', 'paid') THEN
    -- Parcourir tous les articles de la facture
    FOR invoice_item IN 
      SELECT 
        ii.product_id,
        ii.quantity,
        ii.description,
        p.track_stock,
        p.stock_quantity as current_stock_qty,
        p.name as product_name
      FROM public.invoice_items ii
      LEFT JOIN public.products p ON p.id = ii.product_id
      WHERE ii.invoice_id = NEW.id
      AND ii.product_id IS NOT NULL
    LOOP
      -- Vérifier si le produit a le suivi de stock activé
      IF invoice_item.track_stock = true THEN
        current_stock := COALESCE(invoice_item.current_stock_qty, 0);
        new_stock := current_stock - invoice_item.quantity;
        
        -- Empêcher le stock négatif selon les paramètres
        IF new_stock < 0 AND NOT COALESCE(
          (SELECT allow_negative_stock FROM public.global_settings WHERE organization_id = NEW.organization_id LIMIT 1),
          false
        ) THEN
          RAISE EXCEPTION 'Stock insuffisant pour le produit "%". Stock actuel: %, quantité demandée: %', 
            invoice_item.product_name, current_stock, invoice_item.quantity;
        END IF;
        
        -- Mettre à jour le stock
        UPDATE public.products
        SET stock_quantity = GREATEST(new_stock, 0),
            updated_at = now()
        WHERE id = invoice_item.product_id;
        
        -- Créer l'enregistrement de mouvement de stock
        INSERT INTO public.stock_movements (
          organization_id,
          product_id,
          movement_type,
          quantity,
          reference_type,
          reference_id,
          reason,
          notes,
          created_by
        ) VALUES (
          NEW.organization_id,
          invoice_item.product_id,
          'out',
          invoice_item.quantity,
          'invoice',
          NEW.id,
          'Vente facturée',
          format('Facture %s - %s', NEW.invoice_number, invoice_item.description),
          auth.uid()
        );
      END IF;
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_invoice_stock_on_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  invoice_item RECORD;
  current_stock INTEGER;
  new_stock INTEGER;
BEGIN
  -- Si la facture passe de envoyée/payée à annulée, restaurer le stock
  IF OLD.status IN ('sent', 'paid') AND NEW.status = 'cancelled' THEN
    FOR invoice_item IN 
      SELECT 
        ii.product_id,
        ii.quantity,
        ii.description,
        p.track_stock,
        p.stock_quantity as current_stock_qty
      FROM public.invoice_items ii
      LEFT JOIN public.products p ON p.id = ii.product_id
      WHERE ii.invoice_id = NEW.id
      AND ii.product_id IS NOT NULL
    LOOP
      IF invoice_item.track_stock = true THEN
        current_stock := COALESCE(invoice_item.current_stock_qty, 0);
        new_stock := current_stock + invoice_item.quantity;
        
        -- Restaurer le stock
        UPDATE public.products
        SET stock_quantity = new_stock,
            updated_at = now()
        WHERE id = invoice_item.product_id;
        
        -- Créer l'enregistrement de mouvement de stock
        INSERT INTO public.stock_movements (
          organization_id,
          product_id,
          movement_type,
          quantity,
          reference_type,
          reference_id,
          reason,
          notes,
          created_by
        ) VALUES (
          NEW.organization_id,
          invoice_item.product_id,
          'in',
          invoice_item.quantity,
          'invoice',
          NEW.id,
          'Annulation facture',
          format('Annulation facture %s - %s', NEW.invoice_number, invoice_item.description),
          auth.uid()
        );
      END IF;
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.validate_invoice_before_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  invoice_item RECORD;
  current_stock INTEGER;
  org_allows_negative BOOLEAN;
BEGIN
  -- Seulement valider quand on passe de unpaid à sent/paid
  IF OLD.status = 'unpaid' AND NEW.status IN ('sent', 'paid') THEN
    
    -- Récupérer le paramètre d'autorisation de stock négatif
    SELECT COALESCE(allow_negative_stock, false) INTO org_allows_negative
    FROM public.global_settings 
    WHERE organization_id = NEW.organization_id;
    
    -- Si le stock négatif est autorisé, pas de validation nécessaire
    IF org_allows_negative THEN
      RETURN NEW;
    END IF;
    
    -- Vérifier chaque article de la facture
    FOR invoice_item IN 
      SELECT 
        ii.product_id,
        ii.quantity,
        p.name as product_name,
        p.track_stock,
        p.stock_quantity
      FROM public.invoice_items ii
      LEFT JOIN public.products p ON p.id = ii.product_id
      WHERE ii.invoice_id = NEW.id
      AND ii.product_id IS NOT NULL
    LOOP
      IF invoice_item.track_stock = true THEN
        current_stock := COALESCE(invoice_item.stock_quantity, 0);
        
        IF current_stock < invoice_item.quantity THEN
          RAISE EXCEPTION 'Stock insuffisant pour le produit "%" (ID: %). Stock disponible: %, quantité demandée: %', 
            invoice_item.product_name, 
            invoice_item.product_id, 
            current_stock, 
            invoice_item.quantity;
        END IF;
      END IF;
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_credit_note_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  credit_item RECORD;
  current_stock INTEGER;
  new_stock INTEGER;
BEGIN
  -- Parcourir tous les articles de l'avoir
  FOR credit_item IN 
    SELECT 
      cni.product_id,
      cni.quantity,
      cni.description,
      p.track_stock,
      p.stock_quantity as current_stock_qty
    FROM public.credit_note_items cni
    LEFT JOIN public.products p ON p.id = cni.product_id
    WHERE cni.credit_note_id = NEW.id
    AND cni.product_id IS NOT NULL
  LOOP
    -- Vérifier si le produit a le suivi de stock activé
    IF credit_item.track_stock = true THEN
      current_stock := COALESCE(credit_item.current_stock_qty, 0);
      new_stock := current_stock + credit_item.quantity;
      
      -- Augmenter le stock
      UPDATE public.products
      SET stock_quantity = new_stock,
          updated_at = now()
      WHERE id = credit_item.product_id;
      
      -- Créer l'enregistrement de mouvement de stock
      INSERT INTO public.stock_movements (
        organization_id,
        product_id,
        movement_type,
        quantity,
        reference_type,
        reference_id,
        reason,
        notes,
        created_by
      ) VALUES (
        NEW.organization_id,
        credit_item.product_id,
        'in',
        credit_item.quantity,
        'credit_note',
        NEW.id,
        'Avoir créé',
        format('Avoir %s - %s', NEW.credit_note_number, credit_item.description),
        auth.uid()
      );
    END IF;
  END LOOP;
  
  RETURN NEW;
END;
$$;