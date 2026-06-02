
-- 1. Campeonatos: novos campos
ALTER TABLE public.campeonatos
  ADD COLUMN IF NOT EXISTS tipo_competicao text NOT NULL DEFAULT 'liga_corrida'
    CHECK (tipo_competicao IN ('liga_corrida','grupos_eliminatorias','eliminatoria_direta')),
  ADD COLUMN IF NOT EXISTS descricao text,
  ADD COLUMN IF NOT EXISTS num_equipas integer,
  ADD COLUMN IF NOT EXISTS num_grupos integer,
  ADD COLUMN IF NOT EXISTS equipas_por_grupo integer,
  ADD COLUMN IF NOT EXISTS qualificados_por_grupo integer DEFAULT 2,
  ADD COLUMN IF NOT EXISTS fase_inicial_eliminatoria text
    CHECK (fase_inicial_eliminatoria IN ('32avos','16avos','oitavas','quartos','semis','final')),
  ADD COLUMN IF NOT EXISTS desempate_eliminatoria text DEFAULT 'penaltis'
    CHECK (desempate_eliminatoria IN ('penaltis','prolongamento_penaltis','repeticao')),
  ADD COLUMN IF NOT EXISTS criterios_desempate jsonb
    DEFAULT '["pontos","saldo","golos_marcados","confronto_direto","cartoes","sorteio"]'::jsonb,
  ADD COLUMN IF NOT EXISTS ida_e_volta boolean NOT NULL DEFAULT true;

-- 2. Tabela grupos
CREATE TABLE IF NOT EXISTS public.grupos (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  campeonato_id uuid NOT NULL,
  nome text NOT NULL,
  ordem integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campeonato_id, nome)
);

GRANT SELECT ON public.grupos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.grupos TO authenticated;
GRANT ALL ON public.grupos TO service_role;

ALTER TABLE public.grupos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view grupos" ON public.grupos FOR SELECT USING (true);
CREATE POLICY "Admins manage grupos" ON public.grupos FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin'::app_role))
  WITH CHECK (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Delegados manage grupos" ON public.grupos FOR ALL TO authenticated
  USING (is_delegado(auth.uid(), campeonato_id))
  WITH CHECK (is_delegado(auth.uid(), campeonato_id));

-- 3. Equipas: grupo
ALTER TABLE public.equipas
  ADD COLUMN IF NOT EXISTS grupo_id uuid REFERENCES public.grupos(id) ON DELETE SET NULL;

-- 4. Jogos: novos campos
ALTER TABLE public.jogos
  ADD COLUMN IF NOT EXISTS fase_jogo text
    CHECK (fase_jogo IN ('grupos','32avos','16avos','oitavas','quartos','semis','3lugar','final')),
  ADD COLUMN IF NOT EXISTS hora time,
  ADD COLUMN IF NOT EXISTS campo text,
  ADD COLUMN IF NOT EXISTS bracket_slot integer,
  ADD COLUMN IF NOT EXISTS penaltis_casa integer,
  ADD COLUMN IF NOT EXISTS penaltis_fora integer;

-- 5. Trigger: equipa não pode jogar contra ela própria
CREATE OR REPLACE FUNCTION public.validar_equipas_diferentes()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.equipa_casa_id = NEW.equipa_fora_id THEN
    RAISE EXCEPTION 'Uma equipa não pode jogar contra ela própria';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_validar_equipas_diferentes ON public.jogos;
CREATE TRIGGER trg_validar_equipas_diferentes
  BEFORE INSERT OR UPDATE ON public.jogos
  FOR EACH ROW EXECUTE FUNCTION public.validar_equipas_diferentes();

-- 6. Trigger: bloquear alterações sensíveis ao campeonato após existir jogo
CREATE OR REPLACE FUNCTION public.bloquear_alteracoes_estruturais()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_tem_jogos boolean;
BEGIN
  SELECT EXISTS(SELECT 1 FROM public.jogos WHERE campeonato_id = NEW.id) INTO v_tem_jogos;
  IF v_tem_jogos THEN
    IF NEW.tipo_competicao IS DISTINCT FROM OLD.tipo_competicao THEN
      RAISE EXCEPTION 'Não é possível alterar o tipo de competição depois de existirem jogos';
    END IF;
    IF NEW.num_grupos IS DISTINCT FROM OLD.num_grupos THEN
      RAISE EXCEPTION 'Não é possível alterar o número de grupos depois de existirem jogos';
    END IF;
    IF NEW.qualificados_por_grupo IS DISTINCT FROM OLD.qualificados_por_grupo THEN
      RAISE EXCEPTION 'Não é possível alterar os qualificados por grupo depois de existirem jogos';
    END IF;
    IF NEW.fase_inicial_eliminatoria IS DISTINCT FROM OLD.fase_inicial_eliminatoria THEN
      RAISE EXCEPTION 'Não é possível alterar a fase inicial eliminatória depois de existirem jogos';
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_bloquear_alteracoes_estruturais ON public.campeonatos;
CREATE TRIGGER trg_bloquear_alteracoes_estruturais
  BEFORE UPDATE ON public.campeonatos
  FOR EACH ROW EXECUTE FUNCTION public.bloquear_alteracoes_estruturais();
