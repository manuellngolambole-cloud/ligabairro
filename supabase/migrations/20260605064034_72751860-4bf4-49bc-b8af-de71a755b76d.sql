
-- Enum tipo de admin
DO $$ BEGIN
  CREATE TYPE public.admin_tipo AS ENUM ('principal','auxiliar');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Tabela
CREATE TABLE IF NOT EXISTS public.campeonato_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campeonato_id uuid NOT NULL REFERENCES public.campeonatos(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  tipo public.admin_tipo NOT NULL DEFAULT 'auxiliar',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campeonato_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_camp_admins_camp ON public.campeonato_admins(campeonato_id);
CREATE INDEX IF NOT EXISTS idx_camp_admins_user ON public.campeonato_admins(user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.campeonato_admins TO authenticated;
GRANT ALL ON public.campeonato_admins TO service_role;

ALTER TABLE public.campeonato_admins ENABLE ROW LEVEL SECURITY;

-- Funções helper
CREATE OR REPLACE FUNCTION public.is_admin_campeonato(_user_id uuid, _campeonato_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.campeonato_admins
    WHERE user_id = _user_id AND campeonato_id = _campeonato_id
  )
$$;

CREATE OR REPLACE FUNCTION public.is_admin_principal(_user_id uuid, _campeonato_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.campeonato_admins
    WHERE user_id = _user_id AND campeonato_id = _campeonato_id AND tipo = 'principal'
  )
$$;

-- Garantir um único principal por campeonato
CREATE OR REPLACE FUNCTION public.enforce_single_admin_principal()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.tipo = 'principal' THEN
    UPDATE public.campeonato_admins
    SET tipo = 'auxiliar'
    WHERE campeonato_id = NEW.campeonato_id
      AND id <> NEW.id
      AND tipo = 'principal';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_enforce_single_principal ON public.campeonato_admins;
CREATE TRIGGER trg_enforce_single_principal
  BEFORE INSERT OR UPDATE OF tipo ON public.campeonato_admins
  FOR EACH ROW EXECUTE FUNCTION public.enforce_single_admin_principal();

REVOKE EXECUTE ON FUNCTION public.enforce_single_admin_principal() FROM PUBLIC, anon, authenticated;

-- RLS policies
CREATE POLICY "Admins do campeonato podem ver"
  ON public.campeonato_admins FOR SELECT
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'superadmin')
    OR user_id = auth.uid()
    OR public.is_admin_campeonato(auth.uid(), campeonato_id)
  );

CREATE POLICY "Principal ou superadmin podem inserir"
  ON public.campeonato_admins FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'superadmin')
    OR public.is_admin_principal(auth.uid(), campeonato_id)
  );

CREATE POLICY "Principal ou superadmin podem atualizar"
  ON public.campeonato_admins FOR UPDATE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'superadmin')
    OR public.is_admin_principal(auth.uid(), campeonato_id)
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'superadmin')
    OR public.is_admin_principal(auth.uid(), campeonato_id)
  );

CREATE POLICY "Principal ou superadmin podem remover"
  ON public.campeonato_admins FOR DELETE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'superadmin')
    OR public.is_admin_principal(auth.uid(), campeonato_id)
  );

-- Migrar delegados existentes para principal
INSERT INTO public.campeonato_admins (campeonato_id, user_id, tipo)
SELECT campeonato_id, user_id, 'principal'::public.admin_tipo
FROM public.delegados_campeonato
ON CONFLICT (campeonato_id, user_id) DO NOTHING;
