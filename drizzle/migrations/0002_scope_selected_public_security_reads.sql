CREATE OR REPLACE VIEW public.campeonatos_publicos
WITH (security_barrier = true)
AS
SELECT
  id,
  nome,
  bairro,
  epoca,
  estado,
  cor_primaria,
  cor_secundaria,
  logotipo_url,
  patrocinadores,
  created_at,
  updated_at,
  tipo_competicao,
  descricao,
  num_equipas,
  num_grupos,
  equipas_por_grupo,
  qualificados_por_grupo,
  fase_inicial_eliminatoria,
  desempate_eliminatoria,
  criterios_desempate,
  ida_e_volta,
  organizador,
  edicao
FROM public.campeonatos;
REVOKE ALL ON public.campeonatos_publicos FROM PUBLIC;
GRANT SELECT ON public.campeonatos_publicos TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view campeonatos" ON public.campeonatos;

DROP POLICY IF EXISTS "Admins manage equipas" ON public.equipas;
DROP POLICY IF EXISTS "Anyone can view equipas" ON public.equipas;
CREATE POLICY "Public can view enrolled teams"
ON public.equipas FOR SELECT TO anon
USING (
  EXISTS (
    SELECT 1 FROM public.campeonato_equipas ce
    WHERE ce.equipa_id = equipas.id
  )
);
CREATE POLICY "Authenticated can view enrolled teams and admin directory"
ON public.equipas FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.campeonato_equipas ce
    WHERE ce.equipa_id = equipas.id
  )
  OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR EXISTS (
    SELECT 1 FROM public.admins_campeonato ac
    WHERE ac.user_id = (SELECT auth.uid())
  )
  OR (SELECT public.is_admin((SELECT auth.uid()), equipas.campeonato_id))
);
CREATE POLICY "Admins insert equipas"
ON public.equipas FOR INSERT TO authenticated
WITH CHECK (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (
    (SELECT public.is_admin((SELECT auth.uid()), equipas.campeonato_id))
    AND (SELECT public.is_licenca_ativa(equipas.campeonato_id))
  )
);
CREATE POLICY "Admins update equipas"
ON public.equipas FOR UPDATE TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (SELECT public.is_admin((SELECT auth.uid()), equipas.campeonato_id))
)
WITH CHECK (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (
    (SELECT public.is_admin((SELECT auth.uid()), equipas.campeonato_id))
    AND (SELECT public.is_licenca_ativa(equipas.campeonato_id))
  )
);
CREATE POLICY "Admins delete equipas"
ON public.equipas FOR DELETE TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (SELECT public.is_admin((SELECT auth.uid()), equipas.campeonato_id))
);

DROP POLICY IF EXISTS "Admins manage jogadores" ON public.jogadores;
DROP POLICY IF EXISTS "Anyone can view jogadores" ON public.jogadores;
CREATE POLICY "Public can view registered players"
ON public.jogadores FOR SELECT TO anon
USING (
  EXISTS (
    SELECT 1 FROM public.campeonato_jogadores cj
    WHERE cj.jogador_id = jogadores.id
      AND cj.equipa_id = jogadores.equipa_id
  )
);
CREATE POLICY "Authenticated can view registered players and admin directory"
ON public.jogadores FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.campeonato_jogadores cj
    WHERE cj.jogador_id = jogadores.id
      AND cj.equipa_id = jogadores.equipa_id
  )
  OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR EXISTS (
    SELECT 1 FROM public.admins_campeonato ac
    WHERE ac.user_id = (SELECT auth.uid())
  )
  OR EXISTS (
    SELECT 1 FROM public.equipas e
    WHERE e.id = jogadores.equipa_id
      AND (SELECT public.is_admin((SELECT auth.uid()), e.campeonato_id))
  )
);
CREATE POLICY "Admins insert jogadores"
ON public.jogadores FOR INSERT TO authenticated
WITH CHECK (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR EXISTS (
    SELECT 1 FROM public.equipas e
    WHERE e.id = jogadores.equipa_id
      AND (SELECT public.is_admin((SELECT auth.uid()), e.campeonato_id))
      AND (SELECT public.is_licenca_ativa(e.campeonato_id))
  )
);
CREATE POLICY "Admins update jogadores"
ON public.jogadores FOR UPDATE TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR EXISTS (
    SELECT 1 FROM public.equipas e
    WHERE e.id = jogadores.equipa_id
      AND (SELECT public.is_admin((SELECT auth.uid()), e.campeonato_id))
  )
)
WITH CHECK (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR EXISTS (
    SELECT 1 FROM public.equipas e
    WHERE e.id = jogadores.equipa_id
      AND (SELECT public.is_admin((SELECT auth.uid()), e.campeonato_id))
      AND (SELECT public.is_licenca_ativa(e.campeonato_id))
  )
);
CREATE POLICY "Admins delete jogadores"
ON public.jogadores FOR DELETE TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR EXISTS (
    SELECT 1 FROM public.equipas e
    WHERE e.id = jogadores.equipa_id
      AND (SELECT public.is_admin((SELECT auth.uid()), e.campeonato_id))
  )
);

CREATE INDEX IF NOT EXISTS idx_campeonato_jogadores_jogador_equipa
ON public.campeonato_jogadores (jogador_id, equipa_id);

DROP POLICY IF EXISTS "Admins manage golos" ON public.golos;
DROP POLICY IF EXISTS "Anyone can view golos" ON public.golos;
CREATE POLICY "Public can view goals from completed matches"
ON public.golos FOR SELECT TO anon
USING (
  EXISTS (
    SELECT 1 FROM public.jogos j
    WHERE j.id = golos.jogo_id
      AND j.campeonato_id = golos.campeonato_id
      AND j.resultado_casa IS NOT NULL
      AND j.resultado_fora IS NOT NULL
  )
);
CREATE POLICY "Authenticated can view completed goals or administer"
ON public.golos FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.jogos j
    WHERE j.id = golos.jogo_id
      AND j.campeonato_id = golos.campeonato_id
      AND j.resultado_casa IS NOT NULL
      AND j.resultado_fora IS NOT NULL
  )
  OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (SELECT public.is_admin((SELECT auth.uid()), golos.campeonato_id))
);
CREATE POLICY "Admins insert golos"
ON public.golos FOR INSERT TO authenticated
WITH CHECK (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (
    (SELECT public.is_admin((SELECT auth.uid()), golos.campeonato_id))
    AND (SELECT public.is_licenca_ativa(golos.campeonato_id))
  )
);
CREATE POLICY "Admins update golos"
ON public.golos FOR UPDATE TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (SELECT public.is_admin((SELECT auth.uid()), golos.campeonato_id))
)
WITH CHECK (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (
    (SELECT public.is_admin((SELECT auth.uid()), golos.campeonato_id))
    AND (SELECT public.is_licenca_ativa(golos.campeonato_id))
  )
);
CREATE POLICY "Admins delete golos"
ON public.golos FOR DELETE TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (SELECT public.is_admin((SELECT auth.uid()), golos.campeonato_id))
);

DROP POLICY IF EXISTS "Admins manage cartoes" ON public.cartoes;
DROP POLICY IF EXISTS "Anyone can view cartoes" ON public.cartoes;
CREATE POLICY "Public can view cards from completed matches"
ON public.cartoes FOR SELECT TO anon
USING (
  EXISTS (
    SELECT 1 FROM public.jogos j
    WHERE j.id = cartoes.jogo_id
      AND j.campeonato_id = cartoes.campeonato_id
      AND j.resultado_casa IS NOT NULL
      AND j.resultado_fora IS NOT NULL
  )
);
CREATE POLICY "Authenticated can view completed cards or administer"
ON public.cartoes FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.jogos j
    WHERE j.id = cartoes.jogo_id
      AND j.campeonato_id = cartoes.campeonato_id
      AND j.resultado_casa IS NOT NULL
      AND j.resultado_fora IS NOT NULL
  )
  OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (SELECT public.is_admin((SELECT auth.uid()), cartoes.campeonato_id))
);
CREATE POLICY "Admins insert cartoes"
ON public.cartoes FOR INSERT TO authenticated
WITH CHECK (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (
    (SELECT public.is_admin((SELECT auth.uid()), cartoes.campeonato_id))
    AND (SELECT public.is_licenca_ativa(cartoes.campeonato_id))
  )
);
CREATE POLICY "Admins update cartoes"
ON public.cartoes FOR UPDATE TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (SELECT public.is_admin((SELECT auth.uid()), cartoes.campeonato_id))
)
WITH CHECK (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (
    (SELECT public.is_admin((SELECT auth.uid()), cartoes.campeonato_id))
    AND (SELECT public.is_licenca_ativa(cartoes.campeonato_id))
  )
);
CREATE POLICY "Admins delete cartoes"
ON public.cartoes FOR DELETE TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (SELECT public.is_admin((SELECT auth.uid()), cartoes.campeonato_id))
);

DROP POLICY IF EXISTS "Admins manage suspensoes" ON public.suspensoes;
DROP POLICY IF EXISTS "Anyone can view suspensoes" ON public.suspensoes;
CREATE POLICY "Public can view active registered suspensions"
ON public.suspensoes FOR SELECT TO anon
USING (
  ativa
  AND EXISTS (
    SELECT 1 FROM public.campeonato_jogadores cj
    WHERE cj.jogador_id = suspensoes.jogador_id
      AND cj.campeonato_id = suspensoes.campeonato_id
  )
);
CREATE POLICY "Authenticated can view active suspensions or administer"
ON public.suspensoes FOR SELECT TO authenticated
USING (
  (
    ativa
    AND EXISTS (
      SELECT 1 FROM public.campeonato_jogadores cj
      WHERE cj.jogador_id = suspensoes.jogador_id
        AND cj.campeonato_id = suspensoes.campeonato_id
    )
  )
  OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (SELECT public.is_admin((SELECT auth.uid()), suspensoes.campeonato_id))
);
CREATE POLICY "Admins insert suspensoes"
ON public.suspensoes FOR INSERT TO authenticated
WITH CHECK (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (
    (SELECT public.is_admin((SELECT auth.uid()), suspensoes.campeonato_id))
    AND (SELECT public.is_licenca_ativa(suspensoes.campeonato_id))
  )
);
CREATE POLICY "Admins update suspensoes"
ON public.suspensoes FOR UPDATE TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (SELECT public.is_admin((SELECT auth.uid()), suspensoes.campeonato_id))
)
WITH CHECK (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (
    (SELECT public.is_admin((SELECT auth.uid()), suspensoes.campeonato_id))
    AND (SELECT public.is_licenca_ativa(suspensoes.campeonato_id))
  )
);
CREATE POLICY "Admins delete suspensoes"
ON public.suspensoes FOR DELETE TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'superadmin'::public.app_role))
  OR (SELECT public.is_admin((SELECT auth.uid()), suspensoes.campeonato_id))
);