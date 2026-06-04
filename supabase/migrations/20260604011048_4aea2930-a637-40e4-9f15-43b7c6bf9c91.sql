
-- 1. profiles: remove anon SELECT
DROP POLICY IF EXISTS "Anyone can view profiles" ON public.profiles;

-- 2. arbitros: restrict SELECT to authenticated
DROP POLICY IF EXISTS "Anyone can view arbitros" ON public.arbitros;
CREATE POLICY "Authenticated can view arbitros"
  ON public.arbitros FOR SELECT
  TO authenticated
  USING (true);

-- 3. delegados_campeonato: remove public SELECT (admin + self policies remain)
DROP POLICY IF EXISTS "Anyone can view delegados" ON public.delegados_campeonato;
CREATE POLICY "Admins can view delegados"
  ON public.delegados_campeonato FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 4. Storage: tighten media bucket policies
DROP POLICY IF EXISTS "Anyone can view media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update media" ON storage.objects;

CREATE POLICY "Owners or admins can delete media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'media'
    AND (
      has_role(auth.uid(), 'admin'::app_role)
      OR owner = auth.uid()
    )
  );

CREATE POLICY "Owners or admins can update media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'media'
    AND (
      has_role(auth.uid(), 'admin'::app_role)
      OR owner = auth.uid()
    )
  );

-- 5. Revoke EXECUTE on SECURITY DEFINER trigger/internal functions from anon and authenticated.
-- Triggers run as table owner regardless; revoking does not break them.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.enforce_single_capitao() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.processar_cartao() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.gravar_historico_resultado() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.validar_marcadores_jogo() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.bloquear_alteracoes_estruturais() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.validar_equipas_diferentes() FROM anon, authenticated, PUBLIC;

-- has_role / is_delegado are SECURITY DEFINER helpers used inside RLS policies; they
-- must remain callable by the roles that hit those policies. Keep grants but make explicit.
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_delegado(uuid, uuid) TO anon, authenticated;

-- registar_resultado_jogo RPC: only authenticated users (it does internal permission checks)
REVOKE EXECUTE ON FUNCTION public.registar_resultado_jogo(uuid, uuid, integer, integer, jsonb, jsonb) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.registar_resultado_jogo(uuid, uuid, integer, integer, jsonb, jsonb) TO authenticated;
