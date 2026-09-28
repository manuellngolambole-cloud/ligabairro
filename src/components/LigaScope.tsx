import { useEffect } from "react";
import { useParams, Outlet } from "react-router-dom";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";

/** Wrapper for /liga/:id/* routes — sets the active championship from the URL. */
const LigaScope = () => {
  const { id } = useParams();
  const { campeonatoAtivo, setCampeonatoAtivoById } = useCampeonatoAtivo();

  useEffect(() => {
    if (id && campeonatoAtivo?.id !== id) {
      setCampeonatoAtivoById(id);
    }
  }, [id, campeonatoAtivo?.id]);

  if (!id) return null;

  return <Outlet />;
};

export default LigaScope;
