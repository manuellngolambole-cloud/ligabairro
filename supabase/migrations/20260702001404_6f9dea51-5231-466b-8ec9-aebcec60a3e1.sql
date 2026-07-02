
-- Consolidate to admins_campeonato as canonical table
-- 1. Add missing columns
ALTER TABLE public.admins_campeonato
  ADD COLUMN IF NOT EXISTS tipo public.admin_tipo NOT NULL DEFAULT 'auxiliar',
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- 2. Merge data from campeonato_admins (preserving tipo)
INSERT INTO public.admins_campeonato (user_id, campeonato_id, tipo, created_at)
SELECT ca.user_id, ca.campeonato_id, ca.tipo, ca.created_at
FROM public.campeonato_admins ca
ON CONFLICT DO NOTHING;

-- Update tipo for pre-existing rows if a campeonato_admins entry exists
UPDATE public.admins_campeonato ac
SET tipo = ca.tipo
FROM public.campeonato_admins ca
WHERE ac.user_id = ca.user_id AND ac.campeonato_id = ca.campeonato_id;

-- 3. Ensure unique constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'admins_campeonato_user_camp_uniq'
  ) THEN
    -- Deduplicate before adding unique
    DELETE FROM public.admins_campeonato a USING public.admins_campeonato b
    WHERE a.ctid < b.ctid AND a.user_id = b.user_id AND a.campeonato_id = b.campeonato_id;
    ALTER TABLE public.admins_campeonato
      ADD CONSTRAINT admins_campeonato_user_camp_uniq UNIQUE (user_id, campeonato_id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_admins_camp_camp ON public.admins_campeonato(campeonato_id);
CREATE INDEX IF NOT EXISTS idx_admins_camp_user ON public.admins_campeonato(user_id);

-- 4. Redefine functions to use admins_campeonato only
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid, _campeonato_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admins_campeonato
    WHERE user_id = _user_id AND campeonato_id = _campeonato_id
      AND tipo IN ('principal','auxiliar','editor')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_campeonato(_user_id uuid, _campeonato_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT public.is_admin(_user_id, _campeonato_id);
$$;

CREATE OR REPLACE FUNCTION public.get_admin_tipo(_user_id uuid, _campeonato_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT tipo::text FROM public.admins_campeonato
  WHERE user_id = _user_id AND campeonato_id = _campeonato_id LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.pode_registar_resultado(_user_id uuid, _campeonato_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admins_campeonato
    WHERE user_id = _user_id AND campeonato_id = _campeonato_id
      AND tipo IN ('principal','auxiliar','editor','arbitro')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_principal(_user_id uuid, _campeonato_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admins_campeonato
    WHERE user_id = _user_id AND campeonato_id = _campeonato_id AND tipo = 'principal'
  );
$$;

CREATE OR REPLACE FUNCTION public.enforce_single_admin_principal()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.tipo = 'principal' THEN
    UPDATE public.admins_campeonato
    SET tipo = 'auxiliar'
    WHERE campeonato_id = NEW.campeonato_id
      AND id <> NEW.id
      AND tipo = 'principal';
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.enforce_single_principal_por_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.tipo = 'principal' AND EXISTS (
    SELECT 1 FROM public.admins_campeonato
    WHERE user_id = NEW.user_id AND tipo = 'principal' AND id <> NEW.id
  ) THEN
    RAISE EXCEPTION 'Este utilizador já é Administrador Principal de outro campeonato';
  END IF;
  RETURN NEW;
END $$;

-- 5. Drop old campeonato_admins table (cascades its triggers/policies)
DROP TABLE IF EXISTS public.campeonato_admins CASCADE;

-- 6. Attach triggers to admins_campeonato
DROP TRIGGER IF EXISTS trg_enforce_single_principal ON public.admins_campeonato;
CREATE TRIGGER trg_enforce_single_principal
  BEFORE INSERT OR UPDATE OF tipo ON public.admins_campeonato
  FOR EACH ROW EXECUTE FUNCTION public.enforce_single_admin_principal();

DROP TRIGGER IF EXISTS trg_single_principal_por_user ON public.admins_campeonato;
CREATE TRIGGER trg_single_principal_por_user
  BEFORE INSERT OR UPDATE ON public.admins_campeonato
  FOR EACH ROW EXECUTE FUNCTION public.enforce_single_principal_por_user();

DROP TRIGGER IF EXISTS trg_admins_campeonato_updated_at ON public.admins_campeonato;
CREATE TRIGGER trg_admins_campeonato_updated_at
  BEFORE UPDATE ON public.admins_campeonato
  FOR EACH ROW EXECUTE FUNCTION public.update_licencas_updated_at();

-- 7. Replace RLS policies on admins_campeonato
DROP POLICY IF EXISTS "Admins can delete delegados" ON public.admins_campeonato;
DROP POLICY IF EXISTS "Admins can manage delegados" ON public.admins_campeonato;
DROP POLICY IF EXISTS "Admins can view delegados" ON public.admins_campeonato;
DROP POLICY IF EXISTS "Delegados podem ver os seus dados" ON public.admins_campeonato;

ALTER TABLE public.admins_campeonato ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins do campeonato podem ver"
  ON public.admins_campeonato FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(),'superadmin'::app_role)
    OR user_id = auth.uid()
    OR public.is_admin_campeonato(auth.uid(), campeonato_id)
  );

CREATE POLICY "Principal ou superadmin podem inserir"
  ON public.admins_campeonato FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(),'superadmin'::app_role)
    OR public.is_admin_principal(auth.uid(), campeonato_id)
  );

CREATE POLICY "Principal ou superadmin podem atualizar"
  ON public.admins_campeonato FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(),'superadmin'::app_role)
    OR public.is_admin_principal(auth.uid(), campeonato_id)
  )
  WITH CHECK (
    public.has_role(auth.uid(),'superadmin'::app_role)
    OR public.is_admin_principal(auth.uid(), campeonato_id)
  );

CREATE POLICY "Principal ou superadmin podem remover"
  ON public.admins_campeonato FOR DELETE TO authenticated
  USING (
    public.has_role(auth.uid(),'superadmin'::app_role)
    OR public.is_admin_principal(auth.uid(), campeonato_id)
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.admins_campeonato TO authenticated;
GRANT ALL ON public.admins_campeonato TO service_role;
