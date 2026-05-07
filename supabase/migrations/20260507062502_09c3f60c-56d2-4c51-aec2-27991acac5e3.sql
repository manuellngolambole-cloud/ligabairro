
-- Create arbitros table
CREATE TABLE public.arbitros (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT NOT NULL,
  telefone TEXT,
  foto_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.arbitros ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view arbitros"
ON public.arbitros FOR SELECT
USING (true);

CREATE POLICY "Admins can manage arbitros"
ON public.arbitros FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add arbitro_id to jogos
ALTER TABLE public.jogos ADD COLUMN arbitro_id UUID REFERENCES public.arbitros(id) ON DELETE SET NULL;
