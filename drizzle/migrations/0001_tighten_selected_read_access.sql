DROP POLICY IF EXISTS "Publico ve estado licenca" ON public.licencas;

DROP POLICY IF EXISTS "Anyone can view historico" ON public.historico_resultados;
CREATE POLICY "Campeonato admins can view historico"
ON public.historico_resultados
FOR SELECT
TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR EXISTS (
    SELECT 1
    FROM public.jogos j
    WHERE j.id = historico_resultados.jogo_id
      AND (SELECT public.is_admin((SELECT auth.uid()), j.campeonato_id))
  )
);

DROP POLICY IF EXISTS "Authenticated can view arbitros" ON public.arbitros;
CREATE POLICY "Admins can view assigned arbitros"
ON public.arbitros
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.campeonato_arbitros ca
    WHERE ca.arbitro_id = arbitros.id
      AND (SELECT public.is_admin((SELECT auth.uid()), ca.campeonato_id))
  )
);

CREATE OR REPLACE VIEW public.arbitros_publicos
WITH (security_barrier = true)
AS
SELECT
  a.id,
  a.nome,
  a.foto_url,
  a.funcao,
  a.estado,
  a.campeonato_id,
  a.created_at,
  ca.campeonato_id AS edicao_id,
  ca.funcao AS funcao_na_edicao
FROM public.arbitros a
LEFT JOIN public.campeonato_arbitros ca ON ca.arbitro_id = a.id;
REVOKE ALL ON public.arbitros_publicos FROM PUBLIC;
GRANT SELECT ON public.arbitros_publicos TO anon, authenticated;

DROP POLICY IF EXISTS "campeonato_jogadores_select" ON public.campeonato_jogadores;
CREATE POLICY "Public can view valid championship player registrations"
ON public.campeonato_jogadores
FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.campeonato_equipas ce
    WHERE ce.campeonato_id = campeonato_jogadores.campeonato_id
      AND ce.equipa_id = campeonato_jogadores.equipa_id
  )
);

DROP POLICY IF EXISTS "Authenticated users can upload media" ON storage.objects;
CREATE POLICY "Authenticated users can upload owned media"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'media'
  AND owner_id = (SELECT auth.uid()::text)
);