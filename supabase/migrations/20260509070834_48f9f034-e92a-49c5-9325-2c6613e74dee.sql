ALTER TABLE public.equipas
  ADD CONSTRAINT equipas_campeonato_nome_unique UNIQUE (campeonato_id, nome);
ALTER TABLE public.jogadores
  ADD CONSTRAINT jogadores_equipa_numero_unique UNIQUE (equipa_id, numero);