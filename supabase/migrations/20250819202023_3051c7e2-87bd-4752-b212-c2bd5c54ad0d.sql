-- Create email_log table to track sent emails and prevent duplicates
CREATE TABLE public.email_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL,
  template TEXT NOT NULL, -- 'welcome', 'tutorial', 'demo'
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  email_address TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'sent', -- 'sent', 'failed'
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  -- Ensure one email per user per template
  UNIQUE(user_id, template)
);

-- Enable RLS on email_log table
ALTER TABLE public.email_log ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for email_log table
CREATE POLICY "Users can view their organization's email logs" ON public.email_log
FOR SELECT
TO authenticated
USING (organization_id = get_user_organization_id());

CREATE POLICY "System can insert email logs" ON public.email_log
FOR INSERT
TO authenticated
WITH CHECK (true); -- Allow system to insert logs

-- Create indexes for better performance
CREATE INDEX idx_email_log_user_id ON public.email_log(user_id);
CREATE INDEX idx_email_log_template ON public.email_log(template);
CREATE INDEX idx_email_log_sent_at ON public.email_log(sent_at);
CREATE INDEX idx_email_log_organization_id ON public.email_log(organization_id);