-- Allow admins to view all profiles
CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Allow admins to delete delegados
CREATE POLICY "Admins can delete delegados"
ON public.delegados_campeonato
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));