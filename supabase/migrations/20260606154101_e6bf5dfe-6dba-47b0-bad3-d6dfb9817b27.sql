
-- ============ 1. LICENCAS TABLE ============
CREATE TABLE IF NOT EXISTS public.licencas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campeonato_id uuid NOT NULL REFERENCES public.campeonatos(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data_inicio date NOT NULL DEFAULT CURRENT_DATE,
  data_fim date NOT NULL,
  status text NOT NULL DEFAULT 'ativa' CHECK (status IN ('ativa','suspensa','cancelada','expirada')),
  plano text NOT NULL DEFAULT 'basico' CHECK (plano IN ('basico','standard','premium')),
  max_admins integer NOT NULL DEFAULT 2,
  max_equipas integer NOT NULL DEFAULT 16,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.licencas TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.licencas TO authenticated;
GRANT ALL ON public.licencas TO service_role;

ALTER TABLE public.licencas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Publico ve estado licenca" ON public.licencas;
CREATE POLICY "Publico ve estado licenca" ON public.licencas
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Superadmin gere licencas" ON public.licencas;
CREATE POLICY "Superadmin gere licencas" ON public.licencas
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'superadmin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'superadmin'::app_role));

CREATE OR REPLACE FUNCTION public.update_licencas_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DROP TRIGGER IF EXISTS trg_licencas_updated_at ON public.licencas;
CREATE TRIGGER trg_licencas_updated_at BEFORE UPDATE ON public.licencas
  FOR EACH ROW EXECUTE FUNCTION public.update_licencas_updated_at();

-- ============ 2. IS_LICENCA_ATIVA ============
CREATE OR REPLACE FUNCTION public.is_licenca_ativa(_campeonato_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.licencas
    WHERE campeonato_id = _campeonato_id
      AND status = 'ativa'
      AND CURRENT_DATE BETWEEN data_inicio AND data_fim
  )
$$;
GRANT EXECUTE ON FUNCTION public.is_licenca_ativa(uuid) TO anon, authenticated;

-- ============ 3. UNIFY is_admin ============
DROP FUNCTION IF EXISTS public.is_admin(uuid, uuid) CASCADE;

CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid, _campeonato_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.campeonato_admins
    WHERE user_id = _user_id AND campeonato_id = _campeonato_id
  )
  OR EXISTS (
    SELECT 1 FROM public.admins_campeonato
    WHERE user_id = _user_id AND campeonato_id = _campeonato_id
  );
$$;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid, uuid) TO anon, authenticated;

-- Drop ALL existing write policies (both Delegados and Admins variants) on these tables
DROP POLICY IF EXISTS "Delegados can manage equipas" ON public.equipas;
DROP POLICY IF EXISTS "Admins can manage equipas" ON public.equipas;
DROP POLICY IF EXISTS "Delegados can manage jogadores" ON public.jogadores;
DROP POLICY IF EXISTS "Admins can manage jogadores" ON public.jogadores;
DROP POLICY IF EXISTS "Delegados can manage jogos" ON public.jogos;
DROP POLICY IF EXISTS "Admins can manage jogos" ON public.jogos;
DROP POLICY IF EXISTS "Delegados manage golos" ON public.golos;
DROP POLICY IF EXISTS "Admins manage golos" ON public.golos;
DROP POLICY IF EXISTS "Delegados manage cartoes" ON public.cartoes;
DROP POLICY IF EXISTS "Admins manage cartoes" ON public.cartoes;
DROP POLICY IF EXISTS "Delegados manage suspensoes" ON public.suspensoes;
DROP POLICY IF EXISTS "Admins manage suspensoes" ON public.suspensoes;
DROP POLICY IF EXISTS "Delegados manage grupos" ON public.grupos;
DROP POLICY IF EXISTS "Admins manage grupos" ON public.grupos;
DROP POLICY IF EXISTS "Admins or delegados can insert historico" ON public.historico_resultados;

CREATE POLICY "Admins manage equipas" ON public.equipas
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'superadmin'::app_role) OR public.is_admin(auth.uid(), campeonato_id))
  WITH CHECK (public.has_role(auth.uid(),'superadmin'::app_role)
    OR (public.is_admin(auth.uid(), campeonato_id) AND public.is_licenca_ativa(campeonato_id)));

CREATE POLICY "Admins manage jogadores" ON public.jogadores
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'superadmin'::app_role)
    OR EXISTS (SELECT 1 FROM public.equipas e WHERE e.id = jogadores.equipa_id AND public.is_admin(auth.uid(), e.campeonato_id)))
  WITH CHECK (public.has_role(auth.uid(),'superadmin'::app_role)
    OR EXISTS (SELECT 1 FROM public.equipas e WHERE e.id = jogadores.equipa_id
      AND public.is_admin(auth.uid(), e.campeonato_id) AND public.is_licenca_ativa(e.campeonato_id)));

CREATE POLICY "Admins manage jogos" ON public.jogos
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'superadmin'::app_role) OR public.is_admin(auth.uid(), campeonato_id))
  WITH CHECK (public.has_role(auth.uid(),'superadmin'::app_role)
    OR (public.is_admin(auth.uid(), campeonato_id) AND public.is_licenca_ativa(campeonato_id)));

CREATE POLICY "Admins manage golos" ON public.golos
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'superadmin'::app_role) OR public.is_admin(auth.uid(), campeonato_id))
  WITH CHECK (public.has_role(auth.uid(),'superadmin'::app_role)
    OR (public.is_admin(auth.uid(), campeonato_id) AND public.is_licenca_ativa(campeonato_id)));

CREATE POLICY "Admins manage cartoes" ON public.cartoes
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'superadmin'::app_role) OR public.is_admin(auth.uid(), campeonato_id))
  WITH CHECK (public.has_role(auth.uid(),'superadmin'::app_role)
    OR (public.is_admin(auth.uid(), campeonato_id) AND public.is_licenca_ativa(campeonato_id)));

CREATE POLICY "Admins manage suspensoes" ON public.suspensoes
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'superadmin'::app_role) OR public.is_admin(auth.uid(), campeonato_id))
  WITH CHECK (public.has_role(auth.uid(),'superadmin'::app_role)
    OR (public.is_admin(auth.uid(), campeonato_id) AND public.is_licenca_ativa(campeonato_id)));

CREATE POLICY "Admins manage grupos" ON public.grupos
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'superadmin'::app_role) OR public.is_admin(auth.uid(), campeonato_id))
  WITH CHECK (public.has_role(auth.uid(),'superadmin'::app_role)
    OR (public.is_admin(auth.uid(), campeonato_id) AND public.is_licenca_ativa(campeonato_id)));

CREATE POLICY "Admins can insert historico" ON public.historico_resultados
  FOR INSERT TO authenticated
  WITH CHECK (
    alterado_por = auth.uid()
    AND (public.has_role(auth.uid(),'superadmin'::app_role)
      OR EXISTS (SELECT 1 FROM public.jogos j WHERE j.id = historico_resultados.jogo_id
        AND public.is_admin(auth.uid(), j.campeonato_id) AND public.is_licenca_ativa(j.campeonato_id)))
  );

-- Update is_admin_campeonato/is_delegado dependent functions before drop
-- is_delegado was calling is_admin_campeonato; keep is_admin_campeonato as alias to is_admin
CREATE OR REPLACE FUNCTION public.is_admin_campeonato(_user_id uuid, _campeonato_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_admin(_user_id, _campeonato_id);
$$;

DROP FUNCTION IF EXISTS public.is_delegado(uuid, uuid);

-- ============ 5. Fix RPC ============
CREATE OR REPLACE FUNCTION public.registar_resultado_jogo(p_jogo_id uuid, p_arbitro_id uuid, p_resultado_casa integer, p_resultado_fora integer, p_golos jsonb, p_cartoes jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
DECLARE
  v_camp uuid; v_casa uuid; v_fora uuid; rec jsonb;
BEGIN
  SELECT campeonato_id, equipa_casa_id, equipa_fora_id INTO v_camp, v_casa, v_fora
  FROM public.jogos WHERE id = p_jogo_id;
  IF v_camp IS NULL THEN RAISE EXCEPTION 'Jogo não encontrado'; END IF;

  IF NOT (
    public.has_role(auth.uid(),'superadmin'::app_role)
    OR (public.is_admin(auth.uid(), v_camp) AND public.is_licenca_ativa(v_camp))
  ) THEN
    RAISE EXCEPTION 'Sem permissão ou licença expirada';
  END IF;

  IF p_arbitro_id IS NULL THEN RAISE EXCEPTION 'Árbitro é obrigatório'; END IF;

  DELETE FROM public.golos WHERE jogo_id = p_jogo_id;
  DELETE FROM public.cartoes WHERE jogo_id = p_jogo_id;
  DELETE FROM public.suspensoes WHERE jogo_origem_id = p_jogo_id;

  FOR rec IN SELECT * FROM jsonb_array_elements(COALESCE(p_golos,'[]'::jsonb)) LOOP
    INSERT INTO public.golos (jogo_id, jogador_id, equipa_id, campeonato_id, minuto, tipo)
    VALUES (p_jogo_id, NULLIF(rec->>'jogador_id','')::uuid, (rec->>'equipa_id')::uuid, v_camp,
      NULLIF(rec->>'minuto','')::int, COALESCE(rec->>'tipo','normal'));
  END LOOP;

  FOR rec IN SELECT * FROM jsonb_array_elements(COALESCE(p_cartoes,'[]'::jsonb)) LOOP
    INSERT INTO public.cartoes (jogo_id, jogador_id, equipa_id, campeonato_id, tipo, minuto)
    VALUES (p_jogo_id, (rec->>'jogador_id')::uuid, (rec->>'equipa_id')::uuid, v_camp,
      rec->>'tipo', NULLIF(rec->>'minuto','')::int);
  END LOOP;

  UPDATE public.jogos
  SET arbitro_id = p_arbitro_id, resultado_casa = p_resultado_casa, resultado_fora = p_resultado_fora,
      status = 'finalizado', updated_at = now()
  WHERE id = p_jogo_id;
END $function$;
