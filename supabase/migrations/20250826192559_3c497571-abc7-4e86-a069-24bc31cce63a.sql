-- Corriger la fonction validate_status_transitions pour permettre les paiements partiels
CREATE OR REPLACE FUNCTION public.validate_status_transitions()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
    -- Seulement pour les mises à jour
    IF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
        
        -- Transitions autorisées selon le tableau (statuts français et anglais)
        CASE OLD.status
            WHEN 'unpaid', 'non payée' THEN
                -- unpaid/non payée → sent, paid, cancelled, partially_paid
                IF NEW.status NOT IN ('sent', 'paid', 'cancelled', 'non payée', 'partiellement payée', 'partially_paid') THEN
                    RAISE EXCEPTION 'Invalid status transition: % → %. Allowed: sent, paid, cancelled, partially_paid', 
                        OLD.status, NEW.status;
                END IF;
                
            WHEN 'sent' THEN
                -- sent → paid, partially_paid
                IF NEW.status NOT IN ('paid', 'partiellement payée', 'partially_paid') THEN
                    RAISE EXCEPTION 'Invalid status transition: % → %. Allowed: paid, partially_paid', 
                        OLD.status, NEW.status;
                END IF;
                
            WHEN 'paid' THEN
                -- paid → aucune transition autorisée
                RAISE EXCEPTION 'Invalid status transition: % → %. No transitions allowed from paid status', 
                    OLD.status, NEW.status;
                
            WHEN 'cancelled' THEN
                -- cancelled → unpaid seulement (réactivation)
                IF NEW.status NOT IN ('unpaid', 'non payée') THEN
                    RAISE EXCEPTION 'Invalid status transition: % → %. Allowed: unpaid only (reactivation)', 
                        OLD.status, NEW.status;
                END IF;

            WHEN 'partiellement payée', 'partially_paid' THEN
                -- partiellement payée → paid, non payée
                IF NEW.status NOT IN ('paid', 'non payée', 'unpaid') THEN
                    RAISE EXCEPTION 'Invalid status transition: % → %. Allowed: paid, unpaid', 
                        OLD.status, NEW.status;
                END IF;
                
            ELSE
                -- Pour tous les autres statuts non reconnus, permettre la transition
                RAISE NOTICE 'Unknown status: %, allowing transition to %', OLD.status, NEW.status;
        END CASE;
        
        RAISE NOTICE '✅ Transition de statut validée: % → %', OLD.status, NEW.status;
    END IF;
    
    RETURN NEW;
END;
$function$;