
-- ===== TABELAS =====
CREATE TABLE IF NOT EXISTS public.golos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  jogo_id uuid NOT NULL REFERENCES public.jogos(id) ON DELETE CASCADE,
  jogador_id uuid REFERENCES public.jogadores(id) ON DELETE SET NULL,
  equipa_id uuid NOT NULL REFERENCES public.equipas(id) ON DELETE CASCADE,
  campeonato_id uuid NOT NULL REFERENCES public.campeonatos(id) ON DELETE CASCADE,
  minuto integer,
  tipo text NOT NULL DEFAULT 'normal' CHECK (tipo IN ('normal','autogolo','penalti')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_golos_jogo ON public.golos(jogo_id);
CREATE INDEX IF NOT EXISTS idx_golos_jogador ON public.golos(jogador_id);
CREATE INDEX IF NOT EXISTS idx_golos_camp ON public.golos(campeonato_id);

CREATE TABLE IF NOT EXISTS public.cartoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  jogo_id uuid NOT NULL REFERENCES public.jogos(id) ON DELETE CASCADE,
  jogador_id uuid NOT NULL REFERENCES public.jogadores(id) ON DELETE CASCADE,
  equipa_id uuid NOT NULL REFERENCES public.equipas(id) ON DELETE CASCADE,
  campeonato_id uuid NOT NULL REFERENCES public.campeonatos(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('amarelo','vermelho')),
  minuto integer,
  automatico boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cartoes_jogo ON public.cartoes(jogo_id);
CREATE INDEX IF NOT EXISTS idx_cartoes_jogador ON public.cartoes(jogador_id);
CREATE INDEX IF NOT EXISTS idx_cartoes_camp ON public.cartoes(campeonato_id);

CREATE TABLE IF NOT EXISTS public.suspensoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  jogador_id uuid NOT NULL REFERENCES public.jogadores(id) ON DELETE CASCADE,
  campeonato_id uuid NOT NULL REFERENCES public.campeonatos(id) ON DELETE CASCADE,
  jogos_suspensao integer NOT NULL DEFAULT 1,
  jogos_cumpridos integer NOT NULL DEFAULT 0,
  motivo text NOT NULL,
  ativa boolean NOT NULL DEFAULT true,
  jogo_origem_id uuid REFERENCES public.jogos(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_susp_jogador ON public.suspensoes(jogador_id);
CREATE INDEX IF NOT EXISTS idx_susp_camp ON public.suspensoes(campeonato_id);

ALTER TABLE public.golos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cartoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suspensoes ENABLE ROW LEVEL SECURITY;

-- RLS golos
CREATE POLICY "Anyone can view golos" ON public.golos FOR SELECT USING (true);
CREATE POLICY "Admins manage golos" ON public.golos FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Delegados manage golos" ON public.golos FOR ALL TO authenticated USING (is_delegado(auth.uid(), campeonato_id)) WITH CHECK (is_delegado(auth.uid(), campeonato_id));

CREATE POLICY "Anyone can view cartoes" ON public.cartoes FOR SELECT USING (true);
CREATE POLICY "Admins manage cartoes" ON public.cartoes FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Delegados manage cartoes" ON public.cartoes FOR ALL TO authenticated USING (is_delegado(auth.uid(), campeonato_id)) WITH CHECK (is_delegado(auth.uid(), campeonato_id));

CREATE POLICY "Anyone can view suspensoes" ON public.suspensoes FOR SELECT USING (true);
CREATE POLICY "Admins manage suspensoes" ON public.suspensoes FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Delegados manage suspensoes" ON public.suspensoes FOR ALL TO authenticated USING (is_delegado(auth.uid(), campeonato_id)) WITH CHECK (is_delegado(auth.uid(), campeonato_id));

-- ===== TRIGGER: capitão único =====
CREATE OR REPLACE FUNCTION public.enforce_single_capitao()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.is_capitao = true THEN
    UPDATE public.jogadores SET is_capitao = false
    WHERE equipa_id = NEW.equipa_id AND id <> NEW.id AND is_capitao = true;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_single_capitao ON public.jogadores;
CREATE TRIGGER trg_single_capitao AFTER INSERT OR UPDATE OF is_capitao ON public.jogadores
FOR EACH ROW EXECUTE FUNCTION public.enforce_single_capitao();

-- ===== ARTILHARIA VIEW =====
CREATE OR REPLACE VIEW public.artilharia AS
SELECT
  g.campeonato_id,
  g.jogador_id,
  j.nome AS jogador_nome,
  j.numero,
  j.equipa_id,
  e.nome AS equipa_nome,
  COUNT(*) FILTER (WHERE g.tipo <> 'autogolo') AS golos
FROM public.golos g
JOIN public.jogadores j ON j.id = g.jogador_id
JOIN public.equipas e ON e.id = j.equipa_id
WHERE g.tipo <> 'autogolo' AND g.jogador_id IS NOT NULL
GROUP BY g.campeonato_id, g.jogador_id, j.nome, j.numero, j.equipa_id, e.nome;

-- ===== TRIGGER: validar marcadores ao finalizar jogo =====
CREATE OR REPLACE FUNCTION public.validar_marcadores_jogo()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  golos_casa int;
  golos_fora int;
BEGIN
  IF NEW.status = 'finalizado' AND NEW.resultado_casa IS NOT NULL AND NEW.resultado_fora IS NOT NULL THEN
    -- Golos para equipa casa: golos normais/penalti da equipa casa + autogolos da equipa fora
    SELECT
      COUNT(*) FILTER (WHERE g.equipa_id = NEW.equipa_casa_id AND g.tipo <> 'autogolo')
      + COUNT(*) FILTER (WHERE g.equipa_id = NEW.equipa_fora_id AND g.tipo = 'autogolo'),
      COUNT(*) FILTER (WHERE g.equipa_id = NEW.equipa_fora_id AND g.tipo <> 'autogolo')
      + COUNT(*) FILTER (WHERE g.equipa_id = NEW.equipa_casa_id AND g.tipo = 'autogolo')
    INTO golos_casa, golos_fora
    FROM public.golos g WHERE g.jogo_id = NEW.id;

    IF golos_casa <> NEW.resultado_casa OR golos_fora <> NEW.resultado_fora THEN
      RAISE EXCEPTION 'Marcadores não correspondem ao resultado: casa=%/% fora=%/%',
        golos_casa, NEW.resultado_casa, golos_fora, NEW.resultado_fora;
    END IF;

    IF NEW.arbitro_id IS NULL THEN
      RAISE EXCEPTION 'Árbitro é obrigatório para finalizar o jogo';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_validar_marcadores ON public.jogos;
CREATE CONSTRAINT TRIGGER trg_validar_marcadores
AFTER INSERT OR UPDATE ON public.jogos
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION public.validar_marcadores_jogo();

-- ===== TRIGGER: histórico automático de resultados =====
CREATE OR REPLACE FUNCTION public.gravar_historico_resultado()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (OLD.resultado_casa IS DISTINCT FROM NEW.resultado_casa
      OR OLD.resultado_fora IS DISTINCT FROM NEW.resultado_fora)
     AND OLD.resultado_casa IS NOT NULL THEN
    INSERT INTO public.historico_resultados
      (jogo_id, resultado_antigo_casa, resultado_antigo_fora, resultado_novo_casa, resultado_novo_fora, alterado_por)
    VALUES (NEW.id, OLD.resultado_casa, OLD.resultado_fora,
            COALESCE(NEW.resultado_casa,0), COALESCE(NEW.resultado_fora,0),
            COALESCE(auth.uid(), NEW.created_by));
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_historico_resultado ON public.jogos;
CREATE TRIGGER trg_historico_resultado AFTER UPDATE ON public.jogos
FOR EACH ROW EXECUTE FUNCTION public.gravar_historico_resultado();

-- ===== TRIGGER: lógica disciplinar de cartões =====
CREATE OR REPLACE FUNCTION public.processar_cartao()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  amarelos_jogo int;
  amarelos_camp int;
BEGIN
  -- Vermelho direto -> suspensão de 1 jogo
  IF NEW.tipo = 'vermelho' AND NEW.automatico = false THEN
    INSERT INTO public.suspensoes (jogador_id, campeonato_id, motivo, jogos_suspensao, jogo_origem_id)
    VALUES (NEW.jogador_id, NEW.campeonato_id, 'Cartão vermelho direto', 1, NEW.jogo_id);
  END IF;

  -- 2 amarelos no mesmo jogo -> vermelho automático
  IF NEW.tipo = 'amarelo' THEN
    SELECT COUNT(*) INTO amarelos_jogo FROM public.cartoes
    WHERE jogo_id = NEW.jogo_id AND jogador_id = NEW.jogador_id AND tipo = 'amarelo';
    IF amarelos_jogo >= 2 THEN
      INSERT INTO public.cartoes (jogo_id, jogador_id, equipa_id, campeonato_id, tipo, minuto, automatico)
      VALUES (NEW.jogo_id, NEW.jogador_id, NEW.equipa_id, NEW.campeonato_id, 'vermelho', NEW.minuto, true);
      INSERT INTO public.suspensoes (jogador_id, campeonato_id, motivo, jogos_suspensao, jogo_origem_id)
      VALUES (NEW.jogador_id, NEW.campeonato_id, 'Dois amarelos no mesmo jogo', 1, NEW.jogo_id);
    END IF;

    -- 3 amarelos acumulados no campeonato (sem suspensão pendente já gerada por isso)
    SELECT COUNT(*) INTO amarelos_camp FROM public.cartoes
    WHERE jogador_id = NEW.jogador_id AND campeonato_id = NEW.campeonato_id AND tipo = 'amarelo';
    IF amarelos_camp > 0 AND amarelos_camp % 3 = 0 THEN
      INSERT INTO public.suspensoes (jogador_id, campeonato_id, motivo, jogos_suspensao, jogo_origem_id)
      VALUES (NEW.jogador_id, NEW.campeonato_id, 'Acúmulo de 3 cartões amarelos', 1, NEW.jogo_id);
    END IF;
  END IF;

  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_processar_cartao ON public.cartoes;
CREATE TRIGGER trg_processar_cartao AFTER INSERT ON public.cartoes
FOR EACH ROW EXECUTE FUNCTION public.processar_cartao();

-- ===== RPC: registar resultado de jogo (transação completa) =====
CREATE OR REPLACE FUNCTION public.registar_resultado_jogo(
  p_jogo_id uuid,
  p_arbitro_id uuid,
  p_resultado_casa int,
  p_resultado_fora int,
  p_golos jsonb,   -- [{jogador_id, equipa_id, minuto, tipo}]
  p_cartoes jsonb  -- [{jogador_id, equipa_id, tipo, minuto}]
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_camp uuid;
  v_casa uuid;
  v_fora uuid;
  rec jsonb;
BEGIN
  SELECT campeonato_id, equipa_casa_id, equipa_fora_id INTO v_camp, v_casa, v_fora
  FROM public.jogos WHERE id = p_jogo_id;
  IF v_camp IS NULL THEN RAISE EXCEPTION 'Jogo não encontrado'; END IF;

  -- Permissão
  IF NOT (has_role(auth.uid(),'admin'::app_role) OR is_delegado(auth.uid(), v_camp)) THEN
    RAISE EXCEPTION 'Sem permissão para registar resultado';
  END IF;

  IF p_arbitro_id IS NULL THEN RAISE EXCEPTION 'Árbitro é obrigatório'; END IF;

  -- Limpar dados antigos do jogo
  DELETE FROM public.golos WHERE jogo_id = p_jogo_id;
  DELETE FROM public.cartoes WHERE jogo_id = p_jogo_id;
  DELETE FROM public.suspensoes WHERE jogo_origem_id = p_jogo_id;

  -- Inserir golos
  FOR rec IN SELECT * FROM jsonb_array_elements(COALESCE(p_golos,'[]'::jsonb)) LOOP
    INSERT INTO public.golos (jogo_id, jogador_id, equipa_id, campeonato_id, minuto, tipo)
    VALUES (
      p_jogo_id,
      NULLIF(rec->>'jogador_id','')::uuid,
      (rec->>'equipa_id')::uuid,
      v_camp,
      NULLIF(rec->>'minuto','')::int,
      COALESCE(rec->>'tipo','normal')
    );
  END LOOP;

  -- Inserir cartões
  FOR rec IN SELECT * FROM jsonb_array_elements(COALESCE(p_cartoes,'[]'::jsonb)) LOOP
    INSERT INTO public.cartoes (jogo_id, jogador_id, equipa_id, campeonato_id, tipo, minuto)
    VALUES (
      p_jogo_id,
      (rec->>'jogador_id')::uuid,
      (rec->>'equipa_id')::uuid,
      v_camp,
      rec->>'tipo',
      NULLIF(rec->>'minuto','')::int
    );
  END LOOP;

  -- Atualizar jogo (trigger validar_marcadores executa no commit)
  UPDATE public.jogos
  SET arbitro_id = p_arbitro_id,
      resultado_casa = p_resultado_casa,
      resultado_fora = p_resultado_fora,
      status = 'finalizado',
      updated_at = now()
  WHERE id = p_jogo_id;
END $$;

-- ===== UNIQUE equipas (case-insensitive) =====
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'equipas_camp_nome_unique') THEN
    CREATE UNIQUE INDEX equipas_camp_nome_unique ON public.equipas (campeonato_id, lower(nome));
  END IF;
END $$;
