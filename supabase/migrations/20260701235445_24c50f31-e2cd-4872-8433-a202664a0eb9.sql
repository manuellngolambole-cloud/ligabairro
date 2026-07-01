
-- 1) Expandir enum admin_tipo com novos níveis
ALTER TYPE public.admin_tipo ADD VALUE IF NOT EXISTS 'editor';
ALTER TYPE public.admin_tipo ADD VALUE IF NOT EXISTS 'arbitro';
ALTER TYPE public.admin_tipo ADD VALUE IF NOT EXISTS 'leitor';
