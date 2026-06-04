
ALTER TABLE public.equipas
  ADD COLUMN IF NOT EXISTS logotipo_url text,
  ADD COLUMN IF NOT EXISTS municipio text,
  ADD COLUMN IF NOT EXISTS provincia text,
  ADD COLUMN IF NOT EXISTS ano_fundacao integer,
  ADD COLUMN IF NOT EXISTS presidente text,
  ADD COLUMN IF NOT EXISTS treinador text,
  ADD COLUMN IF NOT EXISTS capitao_nome text,
  ADD COLUMN IF NOT EXISTS campo text,
  ADD COLUMN IF NOT EXISTS contacto text,
  ADD COLUMN IF NOT EXISTS descricao text,
  ADD COLUMN IF NOT EXISTS cor_primaria text,
  ADD COLUMN IF NOT EXISTS cor_secundaria text,
  ADD COLUMN IF NOT EXISTS facebook_url text,
  ADD COLUMN IF NOT EXISTS instagram_url text;

ALTER TABLE public.campeonatos
  ADD COLUMN IF NOT EXISTS organizador text,
  ADD COLUMN IF NOT EXISTS edicao text;
