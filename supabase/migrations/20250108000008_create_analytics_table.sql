-- Migration pour créer la table analytics et les fonctions associées
-- Table pour stocker les événements analytics

CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  event_name TEXT NOT NULL,
  page_url TEXT,
  page_title TEXT,
  user_agent TEXT,
  ip_address INET,
  referrer TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  event_data JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_analytics_events_organization_id ON public.analytics_events(organization_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_event_type ON public.analytics_events(event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at ON public.analytics_events(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_id ON public.analytics_events(user_id);

-- RLS Policies
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- Superadmin peut voir toutes les données analytics
CREATE POLICY "Superadmin can view all analytics" ON public.analytics_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() 
      AND role = 'superadmin'
    )
  );

-- Tous les utilisateurs peuvent insérer des événements
CREATE POLICY "Users can insert analytics events" ON public.analytics_events
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid()
    )
  );

-- Fonction pour obtenir les statistiques analytics
CREATE OR REPLACE FUNCTION get_analytics_stats(
  start_date DATE DEFAULT CURRENT_DATE - INTERVAL '30 days',
  end_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  total_visits BIGINT,
  unique_visitors BIGINT,
  trial_signups BIGINT,
  paid_signups BIGINT,
  plan_purchases BIGINT,
  conversion_rate NUMERIC,
  trial_to_paid_rate NUMERIC,
  plan_purchase_rate NUMERIC
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  WITH stats AS (
    SELECT
      -- Total visits (page views)
      COUNT(*) as total_visits,
      
      -- Unique visitors
      COUNT(DISTINCT user_id) as unique_visitors,
      
      -- Trial signups
      COUNT(*) FILTER (WHERE event_name = 'trial_signup') as trial_signups,
      
      -- Paid signups
      COUNT(*) FILTER (WHERE event_name = 'paid_signup') as paid_signups,
      
      -- Plan purchases
      COUNT(*) FILTER (WHERE event_name = 'plan_purchase') as plan_purchases
    FROM public.analytics_events
    WHERE created_at::DATE BETWEEN start_date AND end_date
      AND event_type IN ('page_view', 'trial_signup', 'paid_signup', 'plan_purchase')
  )
  SELECT
    s.total_visits,
    s.unique_visitors,
    s.trial_signups,
    s.paid_signups,
    s.plan_purchases,
    CASE 
      WHEN s.total_visits > 0 THEN 
        ROUND((s.trial_signups::NUMERIC / s.total_visits * 100), 2)
      ELSE 0 
    END as conversion_rate,
    CASE 
      WHEN s.trial_signups > 0 THEN 
        ROUND((s.paid_signups::NUMERIC / s.trial_signups * 100), 2)
      ELSE 0 
    END as trial_to_paid_rate,
    CASE 
      WHEN s.total_visits > 0 THEN 
        ROUND((s.plan_purchases::NUMERIC / s.total_visits * 100), 2)
      ELSE 0 
    END as plan_purchase_rate
  FROM stats s;
END;
$$;

-- Fonction pour obtenir les visites par jour
CREATE OR REPLACE FUNCTION get_daily_visits(
  start_date DATE DEFAULT CURRENT_DATE - INTERVAL '30 days',
  end_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  visit_date DATE,
  visits BIGINT,
  unique_visitors BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    created_at::DATE as visit_date,
    COUNT(*) as visits,
    COUNT(DISTINCT user_id) as unique_visitors
  FROM public.analytics_events
  WHERE created_at::DATE BETWEEN start_date AND end_date
    AND event_type = 'page_view'
  GROUP BY created_at::DATE
  ORDER BY visit_date;
END;
$$;

-- Fonction pour obtenir les pages les plus visitées
CREATE OR REPLACE FUNCTION get_top_pages(
  start_date DATE DEFAULT CURRENT_DATE - INTERVAL '30 days',
  end_date DATE DEFAULT CURRENT_DATE,
  limit_count INTEGER DEFAULT 10
)
RETURNS TABLE (
  page_url TEXT,
  visits BIGINT,
  unique_visitors BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    ae.page_url,
    COUNT(*) as visits,
    COUNT(DISTINCT ae.user_id) as unique_visitors
  FROM public.analytics_events ae
  WHERE ae.created_at::DATE BETWEEN start_date AND end_date
    AND ae.event_type = 'page_view'
    AND ae.page_url IS NOT NULL
  GROUP BY ae.page_url
  ORDER BY visits DESC
  LIMIT limit_count;
END;
$$;

-- Fonction pour insérer un événement analytics
CREATE OR REPLACE FUNCTION insert_analytics_event(
  p_event_type TEXT,
  p_event_name TEXT,
  p_page_url TEXT DEFAULT NULL,
  p_page_title TEXT DEFAULT NULL,
  p_event_data JSONB DEFAULT '{}'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  event_id UUID;
  current_user_id UUID;
  current_org_id UUID;
BEGIN
  -- Obtenir l'utilisateur actuel
  current_user_id := auth.uid();
  
  -- Obtenir l'organisation de l'utilisateur
  SELECT organization_id INTO current_org_id
  FROM public.profiles
  WHERE user_id = current_user_id;
  
  -- Insérer l'événement
  INSERT INTO public.analytics_events (
    organization_id,
    user_id,
    event_type,
    event_name,
    page_url,
    page_title,
    user_agent,
    ip_address,
    event_data
  ) VALUES (
    current_org_id,
    current_user_id,
    p_event_type,
    p_event_name,
    p_page_url,
    p_page_title,
    current_setting('request.headers')::json->>'user-agent',
    inet_client_addr(),
    p_event_data
  )
  RETURNING id INTO event_id;
  
  RETURN event_id;
END;
$$; 