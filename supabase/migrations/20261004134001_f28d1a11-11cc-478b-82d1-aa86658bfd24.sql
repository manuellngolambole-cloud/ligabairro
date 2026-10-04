CREATE TABLE public.campeonato_arbitros (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campeonato_id uuid NOT NULL REFERENCES public.campeonatos(id) ON DELETE CASCADE,
  arbitro_id uuid NOT NULL REFERENCES public.arbitros(id) ON DELETE CASCADE,
  funcao text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campeonato_id, arbitro_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campeonato_arbitros TO authenticated;
GRANT ALL ON public.campeonato_arbitros TO service_role;
ALTER TABLE public.campeonato_arbitros ENABLE ROW LEVEL SECURITY;
CREATE POLICY campeonato_arbitros_select ON public.campeonato_arbitros FOR SELECT TO authenticated USING (true);
CREATE POLICY campeonato_arbitros_write ON public.campeonato_arbitros FOR ALL TO authenticated
  USING (has_role(auth.uid(),'superadmin'::app_role) OR (is_admin(auth.uid(), campeonato_id) AND is_licenca_ativa(campeonato_id)))
  WITH CHECK (has_role(auth.uid(),'superadmin'::app_role) OR (is_admin(auth.uid(), campeonato_id) AND is_licenca_ativa(campeonato_id)));
CREATE TRIGGER trg_campeonato_arbitros_updated_at BEFORE UPDATE ON public.campeonato_arbitros
  FOR EACH ROW EXECUTE FUNCTION public.update_licencas_updated_at();

CREATE TABLE public.campeonato_jogadores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campeonato_id uuid NOT NULL REFERENCES public.campeonatos(id) ON DELETE CASCADE,
  jogador_id uuid NOT NULL REFERENCES public.jogadores(id) ON DELETE CASCADE,
  equipa_id uuid NOT NULL REFERENCES public.equipas(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campeonato_id, jogador_id)
);
GRANT SELECT ON public.campeonato_jogadores TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campeonato_jogadores TO authenticated;
GRANT ALL ON public.campeonato_jogadores TO service_role;
ALTER TABLE public.campeonato_jogadores ENABLE ROW LEVEL SECURITY;
CREATE POLICY campeonato_jogadores_select ON public.campeonato_jogadores FOR SELECT USING (true);
CREATE POLICY campeonato_jogadores_write ON public.campeonato_jogadores FOR ALL TO authenticated
  USING (has_role(auth.uid(),'superadmin'::app_role) OR (is_admin(auth.uid(), campeonato_id) AND is_licenca_ativa(campeonato_id)))
  WITH CHECK (has_role(auth.uid(),'superadmin'::app_role) OR (is_admin(auth.uid(), campeonato_id) AND is_licenca_ativa(campeonato_id)));
CREATE TRIGGER trg_campeonato_jogadores_updated_at BEFORE UPDATE ON public.campeonato_jogadores
  FOR EACH ROW EXECUTE FUNCTION public.update_licencas_updated_at();

INSERT INTO public.campeonato_arbitros (campeonato_id, arbitro_id, funcao)
SELECT campeonato_id, id, funcao FROM public.arbitros WHERE campeonato_id IS NOT NULL
ON CONFLICT DO NOTHING;

INSERT INTO public.campeonato_jogadores (campeonato_id, jogador_id, equipa_id)
SELECT ce.campeonato_id, j.id, j.equipa_id FROM public.jogadores j
JOIN public.campeonato_equipas ce ON ce.equipa_id = j.equipa_id
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.eliminar_campeonato(p_campeonato_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'superadmin'::app_role) THEN
    RAISE EXCEPTION 'Apenas o SuperAdministrador pode eliminar campeonatos';
  END IF;
  DELETE FROM public.historico_resultados WHERE jogo_id IN (SELECT id FROM public.jogos WHERE campeonato_id = p_campeonato_id);
  DELETE FROM public.suspensoes WHERE campeonato_id = p_campeonato_id;
  DELETE FROM public.cartoes WHERE campeonato_id = p_campeonato_id;
  DELETE FROM public.golos WHERE campeonato_id = p_campeonato_id;
  DELETE FROM public.jogos WHERE campeonato_id = p_campeonato_id;
  DELETE FROM public.campeonato_jogadores WHERE campeonato_id = p_campeonato_id;
  DELETE FROM public.campeonato_arbitros WHERE campeonato_id = p_campeonato_id;
  DELETE FROM public.campeonato_equipas WHERE campeonato_id = p_campeonato_id;
  UPDATE public.equipas SET campeonato_id = NULL, grupo_id = NULL WHERE campeonato_id = p_campeonato_id
    OR grupo_id IN (SELECT id FROM public.grupos WHERE campeonato_id = p_campeonato_id);
  UPDATE public.arbitros SET campeonato_id = NULL WHERE campeonato_id = p_campeonato_id;
  DELETE FROM public.grupos WHERE campeonato_id = p_campeonato_id;
  DELETE FROM public.licencas WHERE campeonato_id = p_campeonato_id;
  DELETE FROM public.admins_campeonato WHERE campeonato_id = p_campeonato_id;
  DELETE FROM public.campeonatos WHERE id = p_campeonato_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.eliminar_campeonato(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.eliminar_campeonato(uuid) TO authenticated;