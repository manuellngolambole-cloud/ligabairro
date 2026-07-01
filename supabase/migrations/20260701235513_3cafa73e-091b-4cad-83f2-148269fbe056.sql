
-- Atualizar is_admin: apenas tipos com escrita geral
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid, _campeonato_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.campeonato_admins
    WHERE user_id = _user_id
      AND campeonato_id = _campeonato_id
      AND tipo IN ('principal','auxiliar','editor')
  )
  OR EXISTS (
    SELECT 1 FROM public.admins_campeonato
    WHERE user_id = _user_id AND campeonato_id = _campeonato_id
  );
$$;

-- Helper: papel do utilizador num campeonato
CREATE OR REPLACE FUNCTION public.get_admin_tipo(_user_id uuid, _campeonato_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT tipo::text FROM public.campeonato_admins
  WHERE user_id = _user_id AND campeonato_id = _campeonato_id
  LIMIT 1;
$$;

-- Helper: pode registar resultado (principal, auxiliar, editor, arbitro)
CREATE OR REPLACE FUNCTION public.pode_registar_resultado(_user_id uuid, _campeonato_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.campeonato_admins
    WHERE user_id = _user_id
      AND campeonato_id = _campeonato_id
      AND tipo IN ('principal','auxiliar','editor','arbitro')
  );
$$;

-- RPC registar_resultado_jogo aceita árbitro também
CREATE OR REPLACE FUNCTION public.registar_resultado_jogo(
  p_jogo_id uuid, p_arbitro_id uuid, p_resultado_casa integer, p_resultado_fora integer,
  p_golos jsonb, p_cartoes jsonb
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_camp uuid; v_casa uuid; v_fora uuid; rec jsonb;
BEGIN
  SELECT campeonato_id, equipa_casa_id, equipa_fora_id INTO v_camp, v_casa, v_fora
  FROM public.jogos WHERE id = p_jogo_id;
  IF v_camp IS NULL THEN RAISE EXCEPTION 'Jogo não encontrado'; END IF;

  IF NOT (
    public.has_role(auth.uid(),'superadmin'::app_role)
    OR (public.pode_registar_resultado(auth.uid(), v_camp) AND public.is_licenca_ativa(v_camp))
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
END $$;

-- Trigger: um utilizador só pode ser Principal de 1 campeonato
CREATE OR REPLACE FUNCTION public.enforce_single_principal_por_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.tipo = 'principal' AND EXISTS (
    SELECT 1 FROM public.campeonato_admins
    WHERE user_id = NEW.user_id
      AND tipo = 'principal'
      AND id <> NEW.id
  ) THEN
    RAISE EXCEPTION 'Este utilizador já é Administrador Principal de outro campeonato';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_single_principal_por_user ON public.campeonato_admins;
CREATE TRIGGER trg_single_principal_por_user
BEFORE INSERT OR UPDATE ON public.campeonato_admins
FOR EACH ROW EXECUTE FUNCTION public.enforce_single_principal_por_user();
