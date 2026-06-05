DROP POLICY IF EXISTS "Authenticated can insert historico" ON public.historico_resultados;

CREATE POLICY "Admins or delegados can insert historico"
ON public.historico_resultados
FOR INSERT
TO authenticated
WITH CHECK (
  alterado_por = auth.uid()
  AND (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR EXISTS (
      SELECT 1 FROM public.jogos j
      WHERE j.id = historico_resultados.jogo_id
        AND public.is_delegado(auth.uid(), j.campeonato_id)
    )
  )
);