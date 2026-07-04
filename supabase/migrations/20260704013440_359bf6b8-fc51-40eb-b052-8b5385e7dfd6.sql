
CREATE OR REPLACE VIEW public.classificacao AS
WITH stats AS (
  SELECT e.id AS equipa_id,
    e.nome,
    e.bairro,
    e.campeonato_id,
    count(j.id) FILTER (WHERE j.status = 'finalizado') AS jogos,
    count(j.id) FILTER (WHERE j.status = 'finalizado' AND ((j.equipa_casa_id = e.id AND j.resultado_casa > j.resultado_fora) OR (j.equipa_fora_id = e.id AND j.resultado_fora > j.resultado_casa))) AS vitorias,
    count(j.id) FILTER (WHERE j.status = 'finalizado' AND j.resultado_casa = j.resultado_fora) AS empates,
    count(j.id) FILTER (WHERE j.status = 'finalizado' AND ((j.equipa_casa_id = e.id AND j.resultado_casa < j.resultado_fora) OR (j.equipa_fora_id = e.id AND j.resultado_fora < j.resultado_casa))) AS derrotas,
    COALESCE(sum(CASE
      WHEN j.status = 'finalizado' AND j.equipa_casa_id = e.id THEN j.resultado_casa
      WHEN j.status = 'finalizado' AND j.equipa_fora_id = e.id THEN j.resultado_fora
      ELSE 0 END), 0) AS golos_marcados,
    COALESCE(sum(CASE
      WHEN j.status = 'finalizado' AND j.equipa_casa_id = e.id THEN j.resultado_fora
      WHEN j.status = 'finalizado' AND j.equipa_fora_id = e.id THEN j.resultado_casa
      ELSE 0 END), 0) AS golos_sofridos
  FROM public.equipas e
  LEFT JOIN public.jogos j
    ON (j.equipa_casa_id = e.id OR j.equipa_fora_id = e.id)
    AND (j.fase_jogo IS NULL OR j.fase_jogo = 'grupos')
  GROUP BY e.id, e.nome, e.bairro, e.campeonato_id
)
SELECT equipa_id, nome, bairro, campeonato_id, jogos, vitorias, empates, derrotas,
  golos_marcados, golos_sofridos,
  golos_marcados - golos_sofridos AS saldo_golos,
  vitorias * 3 + empates AS pontos
FROM stats;
