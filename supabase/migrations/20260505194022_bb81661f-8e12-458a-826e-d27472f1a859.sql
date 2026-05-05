
-- Revoke public execute on security definer functions
REVOKE EXECUTE ON FUNCTION public.has_role FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_delegado FROM anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user FROM anon, authenticated;

-- Recreate view with security invoker
DROP VIEW IF EXISTS public.classificacao;

CREATE VIEW public.classificacao WITH (security_invoker = on) AS
WITH stats AS (
  SELECT
    e.id AS equipa_id,
    e.nome,
    e.bairro,
    e.campeonato_id,
    COUNT(j.id) FILTER (WHERE j.status = 'finalizado') AS jogos,
    COUNT(j.id) FILTER (WHERE j.status = 'finalizado' AND (
      (j.equipa_casa_id = e.id AND j.resultado_casa > j.resultado_fora) OR
      (j.equipa_fora_id = e.id AND j.resultado_fora > j.resultado_casa)
    )) AS vitorias,
    COUNT(j.id) FILTER (WHERE j.status = 'finalizado' AND j.resultado_casa = j.resultado_fora) AS empates,
    COUNT(j.id) FILTER (WHERE j.status = 'finalizado' AND (
      (j.equipa_casa_id = e.id AND j.resultado_casa < j.resultado_fora) OR
      (j.equipa_fora_id = e.id AND j.resultado_fora < j.resultado_casa)
    )) AS derrotas,
    COALESCE(SUM(CASE WHEN j.status = 'finalizado' AND j.equipa_casa_id = e.id THEN j.resultado_casa
                      WHEN j.status = 'finalizado' AND j.equipa_fora_id = e.id THEN j.resultado_fora
                      ELSE 0 END), 0) AS golos_marcados,
    COALESCE(SUM(CASE WHEN j.status = 'finalizado' AND j.equipa_casa_id = e.id THEN j.resultado_fora
                      WHEN j.status = 'finalizado' AND j.equipa_fora_id = e.id THEN j.resultado_casa
                      ELSE 0 END), 0) AS golos_sofridos
  FROM public.equipas e
  LEFT JOIN public.jogos j ON (j.equipa_casa_id = e.id OR j.equipa_fora_id = e.id)
  GROUP BY e.id, e.nome, e.bairro, e.campeonato_id
)
SELECT
  equipa_id,
  nome,
  bairro,
  campeonato_id,
  jogos,
  vitorias,
  empates,
  derrotas,
  golos_marcados,
  golos_sofridos,
  (golos_marcados - golos_sofridos) AS saldo_golos,
  (vitorias * 3 + empates) AS pontos
FROM stats;
