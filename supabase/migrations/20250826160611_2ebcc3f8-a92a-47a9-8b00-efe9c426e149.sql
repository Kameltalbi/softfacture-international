-- Corriger la fonction de validation des transitions de statut en ajoutant la clause ELSE manquante
CREATE OR REPLACE FUNCTION validate_status_transitions()
RETURNS TRIGGER AS $$
BEGIN
    -- Seulement pour les mises à jour
    IF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
        
        -- 3.1 Transitions autorisées selon le tableau (statuts français et anglais)
        CASE OLD.status
            WHEN 'unpaid', 'non payée' THEN
                -- unpaid/non payée → sent, paid, cancelled
                IF NEW.status NOT IN ('sent', 'paid', 'cancelled', 'non payée', 'partiellement payée') THEN
                    RAISE EXCEPTION 'Invalid status transition: % → %. Allowed: sent, paid, cancelled', 
                        OLD.status, NEW.status;
                END IF;
                
            WHEN 'sent' THEN
                -- sent → paid seulement
                IF NEW.status NOT IN ('paid', 'partiellement payée') THEN
                    RAISE EXCEPTION 'Invalid status transition: % → %. Allowed: paid only', 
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

            WHEN 'partiellement payée' THEN
                -- partiellement payée → paid, non payée
                IF NEW.status NOT IN ('paid', 'non payée') THEN
                    RAISE EXCEPTION 'Invalid status transition: % → %. Allowed: paid, non payée', 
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
$$ LANGUAGE plpgsql;