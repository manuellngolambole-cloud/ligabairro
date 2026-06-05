
CREATE OR REPLACE FUNCTION public.is_delegado(_user_id uuid, _campeonato_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.delegados_campeonato
    WHERE user_id = _user_id AND campeonato_id = _campeonato_id
  ) OR EXISTS (
    SELECT 1 FROM public.campeonato_admins
    WHERE user_id = _user_id AND campeonato_id = _campeonato_id
  )
$$;
