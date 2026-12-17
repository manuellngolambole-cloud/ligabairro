import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Campeonato = Database["public"]["Tables"]["campeonatos"]["Row"];

const STORAGE_KEY = "liga_bairro_campeonato_ativo";

interface CampeonatoAtivoContextType {
  campeonatoAtivo: Campeonato | null;
  loading: boolean;
  setCampeonatoAtivo: (c: Campeonato | null) => void;
  setCampeonatoAtivoById: (id: string) => Promise<void>;
  clear: () => void;
}

const Ctx = createContext<CampeonatoAtivoContextType | undefined>(undefined);

function hexToHsl(hex: string): string | null {
  const m = hex.replace("#", "").match(/^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
  if (!m) return null;
  const r = parseInt(m[1], 16) / 255;
  const g = parseInt(m[2], 16) / 255;
  const b = parseInt(m[3], 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0; const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)); break;
      case g: h = ((b - r) / d + 2); break;
      case b: h = ((r - g) / d + 4); break;
    }
    h *= 60;
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export const CampeonatoAtivoProvider = ({ children }: { children: ReactNode }) => {
  const [campeonatoAtivo, setState] = useState<Campeonato | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = localStorage.getItem(STORAGE_KEY);
    if (!id) { setLoading(false); return; }
    supabase.from("campeonatos_publicos").select("*").eq("id", id).maybeSingle().then(({ data }) => {
      if (data) setState(data as Campeonato);
      else localStorage.removeItem(STORAGE_KEY);
      setLoading(false);
    });
  }, []);

  // Apply theme color
  useEffect(() => {
    const root = document.documentElement;
    if (campeonatoAtivo?.cor_primaria) {
      const hsl = hexToHsl(campeonatoAtivo.cor_primaria);
      if (hsl) root.style.setProperty("--primary", hsl);
    } else {
      root.style.removeProperty("--primary");
    }
  }, [campeonatoAtivo?.cor_primaria]);

  const setCampeonatoAtivo = (c: Campeonato | null) => {
    setState(c);
    if (c) localStorage.setItem(STORAGE_KEY, c.id);
    else localStorage.removeItem(STORAGE_KEY);
  };

  const setCampeonatoAtivoById = async (id: string) => {
    if (campeonatoAtivo?.id === id) return;
    const { data } = await supabase.from("campeonatos_publicos").select("*").eq("id", id).maybeSingle();
    if (data) setCampeonatoAtivo(data as Campeonato);
  };

  const clear = () => setCampeonatoAtivo(null);

  return (
    <Ctx.Provider value={{ campeonatoAtivo, loading, setCampeonatoAtivo, setCampeonatoAtivoById, clear }}>
      {children}
    </Ctx.Provider>
  );
};

export const useCampeonatoAtivo = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCampeonatoAtivo must be used within CampeonatoAtivoProvider");
  return v;
};
