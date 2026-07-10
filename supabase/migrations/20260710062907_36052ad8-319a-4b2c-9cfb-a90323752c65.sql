
-- Expand arbitros to be scoped by championship with contact + status
ALTER TABLE public.arbitros
  ADD COLUMN IF NOT EXISTS campeonato_id uuid REFERENCES public.campeonatos(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS funcao text DEFAULT 'principal',
  ADD COLUMN IF NOT EXISTS estado text NOT NULL DEFAULT 'ativo',
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_arbitros_campeonato ON public.arbitros(campeonato_id);

DROP TRIGGER IF EXISTS trg_arbitros_updated_at ON public.arbitros;
CREATE TRIGGER trg_arbitros_updated_at
BEFORE UPDATE ON public.arbitros
FOR EACH ROW EXECUTE FUNCTION public.update_licencas_updated_at();
