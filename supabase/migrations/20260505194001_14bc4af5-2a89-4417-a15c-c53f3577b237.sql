
-- Create role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'delegado');

-- Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Anyone can view profiles" ON public.profiles FOR SELECT TO anon USING (true);

-- User roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function for role check
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Campeonatos table
CREATE TABLE public.campeonatos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  bairro TEXT NOT NULL,
  epoca TEXT NOT NULL DEFAULT '2025',
  estado TEXT NOT NULL DEFAULT 'ativo' CHECK (estado IN ('ativo', 'inativo')),
  cor_primaria TEXT NOT NULL DEFAULT '#1B8A4E',
  cor_secundaria TEXT NOT NULL DEFAULT '#FFD700',
  logotipo_url TEXT,
  patrocinadores TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.campeonatos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view campeonatos" ON public.campeonatos FOR SELECT USING (true);
CREATE POLICY "Admins can manage campeonatos" ON public.campeonatos FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Delegados campeonato (many-to-many)
CREATE TABLE public.delegados_campeonato (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  campeonato_id UUID REFERENCES public.campeonatos(id) ON DELETE CASCADE NOT NULL,
  UNIQUE (user_id, campeonato_id)
);

ALTER TABLE public.delegados_campeonato ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view delegados" ON public.delegados_campeonato FOR SELECT USING (true);
CREATE POLICY "Admins can manage delegados" ON public.delegados_campeonato FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Function to check if user is delegado of a campeonato
CREATE OR REPLACE FUNCTION public.is_delegado(_user_id UUID, _campeonato_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.delegados_campeonato WHERE user_id = _user_id AND campeonato_id = _campeonato_id
  )
$$;

-- Equipas table
CREATE TABLE public.equipas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  bairro TEXT NOT NULL,
  campeonato_id UUID REFERENCES public.campeonatos(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.equipas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view equipas" ON public.equipas FOR SELECT USING (true);
CREATE POLICY "Admins can manage equipas" ON public.equipas FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Delegados can manage equipas" ON public.equipas FOR ALL TO authenticated USING (public.is_delegado(auth.uid(), campeonato_id));

-- Jogadores table
CREATE TABLE public.jogadores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  numero INT NOT NULL,
  posicao TEXT NOT NULL DEFAULT 'Médio',
  equipa_id UUID REFERENCES public.equipas(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.jogadores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view jogadores" ON public.jogadores FOR SELECT USING (true);
CREATE POLICY "Admins can manage jogadores" ON public.jogadores FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Delegados can manage jogadores" ON public.jogadores
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.equipas e
      WHERE e.id = equipa_id AND public.is_delegado(auth.uid(), e.campeonato_id)
    )
  );

-- Jogos table
CREATE TABLE public.jogos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campeonato_id UUID REFERENCES public.campeonatos(id) ON DELETE CASCADE NOT NULL,
  equipa_casa_id UUID REFERENCES public.equipas(id) ON DELETE CASCADE NOT NULL,
  equipa_fora_id UUID REFERENCES public.equipas(id) ON DELETE CASCADE NOT NULL,
  data DATE NOT NULL,
  jornada INT NOT NULL DEFAULT 1,
  resultado_casa INT,
  resultado_fora INT,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'finalizado')),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.jogos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view jogos" ON public.jogos FOR SELECT USING (true);
CREATE POLICY "Admins can manage jogos" ON public.jogos FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Delegados can manage jogos" ON public.jogos FOR ALL TO authenticated USING (public.is_delegado(auth.uid(), campeonato_id));

-- Historico resultados (audit)
CREATE TABLE public.historico_resultados (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  jogo_id UUID REFERENCES public.jogos(id) ON DELETE CASCADE NOT NULL,
  resultado_antigo_casa INT,
  resultado_antigo_fora INT,
  resultado_novo_casa INT NOT NULL,
  resultado_novo_fora INT NOT NULL,
  alterado_por UUID REFERENCES auth.users(id) NOT NULL,
  justificacao TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.historico_resultados ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view historico" ON public.historico_resultados FOR SELECT USING (true);
CREATE POLICY "Authenticated can insert historico" ON public.historico_resultados FOR INSERT TO authenticated WITH CHECK (alterado_por = auth.uid());

-- Trigger to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, nome, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'nome', NEW.email), NEW.email);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Classificacao view (computed from jogos)
CREATE OR REPLACE VIEW public.classificacao AS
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
