-- 1) Padronizar nomenclatura de fases
UPDATE public.jogos SET fase_jogo = 'meias' WHERE fase_jogo = 'semis';
UPDATE public.jogos SET fase_jogo = '16avos' WHERE fase_jogo = 'dezasseis';

ALTER TABLE public.jogos DROP CONSTRAINT IF EXISTS jogos_fase_jogo_check;
ALTER TABLE public.jogos ADD CONSTRAINT jogos_fase_jogo_check
  CHECK (fase_jogo IS NULL OR fase_jogo = ANY (ARRAY[
    'liga','grupos','32avos','16avos','oitavas','quartos','meias','3lugar','final'
  ]));

-- Campeonatos: fase inicial eliminatória usa a mesma nomenclatura
UPDATE public.campeonatos SET fase_inicial_eliminatoria = 'meias' WHERE fase_inicial_eliminatoria = 'semis';
UPDATE public.campeonatos SET fase_inicial_eliminatoria = '16avos' WHERE fase_inicial_eliminatoria = 'dezasseis';

-- 2) Classificação por grupo, apenas fase de liga/grupos
DROP VIEW IF EXISTS public.classificacao;
CREATE VIEW public.classificacao
WITH (security_invoker = true) AS
WITH stats AS (
  SELECT
    e.id AS equipa_id,
    e.nome,
    e.bairro,
    e.campeonato_id,
    e.grupo_id,
    count(j.id) FILTER (WHERE j.status = 'finalizado') AS jogos,
    count(j.id) FILTER (WHERE j.status = 'finalizado' AND ((j.equipa_casa_id = e.id AND j.resultado_casa > j.resultado_fora) OR (j.equipa_fora_id = e.id AND j.resultado_fora > j.resultado_casa))) AS vitorias,
    count(j.id) FILTER (WHERE j.status = 'finalizado' AND j.resultado_casa = j.resultado_fora) AS empates,
    count(j.id) FILTER (WHERE j.status = 'finalizado' AND ((j.equipa_casa_id = e.id AND j.resultado_casa < j.resultado_fora) OR (j.equipa_fora_id = e.id AND j.resultado_fora < j.resultado_casa))) AS derrotas,
    COALESCE(sum(CASE WHEN j.status = 'finalizado' AND j.equipa_casa_id = e.id THEN j.resultado_casa
                      WHEN j.status = 'finalizado' AND j.equipa_fora_id = e.id THEN j.resultado_fora
                      ELSE 0 END), 0::bigint) AS golos_marcados,
    COALESCE(sum(CASE WHEN j.status = 'finalizado' AND j.equipa_casa_id = e.id THEN j.resultado_fora
                      WHEN j.status = 'finalizado' AND j.equipa_fora_id = e.id THEN j.resultado_casa
                      ELSE 0 END), 0::bigint) AS golos_sofridos
  FROM public.equipas e
  LEFT JOIN public.jogos j
    ON (j.equipa_casa_id = e.id OR j.equipa_fora_id = e.id)
   AND j.campeonato_id = e.campeonato_id
   AND (j.fase_jogo IS NULL OR j.fase_jogo IN ('liga','grupos'))
   AND (
     e.grupo_id IS NULL
     OR EXISTS (
       SELECT 1 FROM public.equipas adv
       WHERE adv.id = CASE WHEN j.equipa_casa_id = e.id THEN j.equipa_fora_id ELSE j.equipa_casa_id END
         AND adv.grupo_id = e.grupo_id
     )
   )
  GROUP BY e.id, e.nome, e.bairro, e.campeonato_id, e.grupo_id
)
SELECT
  equipa_id, nome, bairro, campeonato_id, grupo_id,
  jogos, vitorias, empates, derrotas, golos_marcados, golos_sofridos,
  (golos_marcados - golos_sofridos) AS saldo_golos,
  (vitorias * 3 + empates) AS pontos
FROM stats
ORDER BY (vitorias * 3 + empates) DESC, (golos_marcados - golos_sofridos) DESC, golos_marcados DESC, nome;

GRANT SELECT ON public.classificacao TO anon, authenticated;
GRANT ALL ON public.classificacao TO service_role;

-- 3) Árbitros: administradores do campeonato podem gerir os seus
DROP POLICY IF EXISTS "Admins can manage arbitros" ON public.arbitros;
CREATE POLICY "Superadmin manages arbitros" ON public.arbitros
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'superadmin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'superadmin'::app_role));

CREATE POLICY "Campeonato admins manage arbitros" ON public.arbitros
  FOR ALL TO authenticated
  USING (campeonato_id IS NOT NULL AND public.is_admin(auth.uid(), campeonato_id))
  WITH CHECK (
    campeonato_id IS NOT NULL
    AND public.is_admin(auth.uid(), campeonato_id)
    AND public.is_licenca_ativa(campeonato_id)
  );

-- 4) Leitura pública das imagens no bucket público de media
DROP POLICY IF EXISTS "Public can read media" ON storage.objects;
CREATE POLICY "Public can read media" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'media');