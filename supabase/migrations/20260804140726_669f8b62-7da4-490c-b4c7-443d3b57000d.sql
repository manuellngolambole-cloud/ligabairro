-- 1. Participation table
CREATE TABLE public.campeonato_equipas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campeonato_id uuid NOT NULL REFERENCES public.campeonatos(id) ON DELETE CASCADE,
  equipa_id uuid NOT NULL REFERENCES public.equipas(id) ON DELETE CASCADE,
  grupo_id uuid REFERENCES public.grupos(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campeonato_id, equipa_id)
);

GRANT SELECT ON public.campeonato_equipas TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campeonato_equipas TO authenticated;
GRANT ALL ON public.campeonato_equipas TO service_role;

ALTER TABLE public.campeonato_equipas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "campeonato_equipas_select_all" ON public.campeonato_equipas
FOR SELECT USING (true);

CREATE POLICY "campeonato_equipas_admin_write" ON public.campeonato_equipas
FOR ALL TO authenticated
USING (
  public.has_role(auth.uid(), 'superadmin'::app_role)
  OR (public.is_admin(auth.uid(), campeonato_id) AND public.is_licenca_ativa(campeonato_id))
)
WITH CHECK (
  public.has_role(auth.uid(), 'superadmin'::app_role)
  OR (public.is_admin(auth.uid(), campeonato_id) AND public.is_licenca_ativa(campeonato_id))
);

CREATE TRIGGER trg_campeonato_equipas_updated_at
BEFORE UPDATE ON public.campeonato_equipas
FOR EACH ROW EXECUTE FUNCTION public.update_licencas_updated_at();

CREATE INDEX idx_campeonato_equipas_camp ON public.campeonato_equipas(campeonato_id);
CREATE INDEX idx_campeonato_equipas_equipa ON public.campeonato_equipas(equipa_id);

-- 2. Backfill existing memberships
INSERT INTO public.campeonato_equipas (campeonato_id, equipa_id, grupo_id)
SELECT e.campeonato_id, e.id, e.grupo_id
FROM public.equipas e
WHERE e.campeonato_id IS NOT NULL
ON CONFLICT DO NOTHING;

-- 3. Teams become global
ALTER TABLE public.equipas ALTER COLUMN campeonato_id DROP NOT NULL;

-- 4. Rebuild classificacao view on top of participations
CREATE OR REPLACE VIEW public.classificacao AS
WITH stats AS (
  SELECT
    e.id AS equipa_id,
    e.nome,
    e.bairro,
    ce.campeonato_id,
    ce.grupo_id,
    count(j.id) FILTER (WHERE j.status = 'finalizado') AS jogos,
    count(j.id) FILTER (WHERE j.status = 'finalizado' AND ((j.equipa_casa_id = e.id AND j.resultado_casa > j.resultado_fora) OR (j.equipa_fora_id = e.id AND j.resultado_fora > j.resultado_casa))) AS vitorias,
    count(j.id) FILTER (WHERE j.status = 'finalizado' AND j.resultado_casa = j.resultado_fora) AS empates,
    count(j.id) FILTER (WHERE j.status = 'finalizado' AND ((j.equipa_casa_id = e.id AND j.resultado_casa < j.resultado_fora) OR (j.equipa_fora_id = e.id AND j.resultado_fora < j.resultado_casa))) AS derrotas,
    COALESCE(sum(CASE
      WHEN j.status = 'finalizado' AND j.equipa_casa_id = e.id THEN j.resultado_casa
      WHEN j.status = 'finalizado' AND j.equipa_fora_id = e.id THEN j.resultado_fora
      ELSE 0 END), 0::bigint) AS golos_marcados,
    COALESCE(sum(CASE
      WHEN j.status = 'finalizado' AND j.equipa_casa_id = e.id THEN j.resultado_fora
      WHEN j.status = 'finalizado' AND j.equipa_fora_id = e.id THEN j.resultado_casa
      ELSE 0 END), 0::bigint) AS golos_sofridos
  FROM public.campeonato_equipas ce
  JOIN public.equipas e ON e.id = ce.equipa_id
  LEFT JOIN public.jogos j
    ON (j.equipa_casa_id = e.id OR j.equipa_fora_id = e.id)
   AND j.campeonato_id = ce.campeonato_id
   AND (j.fase_jogo IS NULL OR j.fase_jogo IN ('liga','grupos'))
   AND (
     ce.grupo_id IS NULL
     OR EXISTS (
       SELECT 1 FROM public.campeonato_equipas adv
       WHERE adv.campeonato_id = ce.campeonato_id
         AND adv.equipa_id = CASE WHEN j.equipa_casa_id = e.id THEN j.equipa_fora_id ELSE j.equipa_casa_id END
         AND adv.grupo_id = ce.grupo_id
     )
   )
  GROUP BY e.id, e.nome, e.bairro, ce.campeonato_id, ce.grupo_id
)
SELECT
  equipa_id, nome, bairro, campeonato_id, grupo_id,
  jogos, vitorias, empates, derrotas, golos_marcados, golos_sofridos,
  golos_marcados - golos_sofridos AS saldo_golos,
  vitorias * 3 + empates AS pontos
FROM stats
ORDER BY (vitorias * 3 + empates) DESC, (golos_marcados - golos_sofridos) DESC, golos_marcados DESC, nome;