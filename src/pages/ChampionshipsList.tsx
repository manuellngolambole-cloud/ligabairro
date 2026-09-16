import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonatos } from "@/hooks/useDatabase";
import { useAuth } from "@/contexts/AuthContext";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";
import { EditCampeonatoButton, DeleteCampeonatoButton } from "@/components/CampeonatoForm";
import { CampeonatoWizardDialog } from "@/components/CampeonatoWizard";
import { MapPin } from "lucide-react";
import SearchInput from "@/components/SearchInput";

const ChampionshipsList = () => {
  const { data: campeonatos, isLoading } = useCampeonatos();
  const { role } = useAuth();
  const { setCampeonatoAtivo } = useCampeonatoAtivo();
  const navigate = useNavigate();
  const isAdmin = role === "superadmin";
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!campeonatos) return [];
    if (!search) return campeonatos;
    const q = search.toLowerCase();
    return campeonatos.filter(c => c.nome.toLowerCase().includes(q) || c.bairro.toLowerCase().includes(q));
  }, [campeonatos, search]);

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="hero-gradient py-8 sm:py-16">
        <div className="container flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-3xl font-bold text-primary-foreground sm:text-4xl md:text-5xl">Campeonatos</h1>
            <p className="mt-2 text-primary-foreground/70">Todos os torneios de futebol de rua em Luanda</p>
          </div>
          {isAdmin && <CampeonatoWizardDialog />}
        </div>
      </div>
      <div className="container py-6 sm:py-12">
        <SearchInput placeholder="Pesquisar campeonatos..." onSearch={setSearch} className="mb-4 max-w-md sm:mb-6" />
        {isLoading ? (
          <p className="text-center text-muted-foreground">A carregar...</p>
        ) : !filtered.length ? (
          <p className="text-center text-muted-foreground">Nenhum campeonato encontrado.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {filtered.map((c) => (
              <div key={c.id} className="stat-card group overflow-hidden border-t-4 p-3 transition-all sm:p-4" style={{ borderTopColor: c.cor_primaria }}>
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {c.logotipo_url && <img src={c.logotipo_url} alt="" className="h-8 w-8 rounded object-cover" />}
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.estado === "ativo" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                      {c.estado === "ativo" ? "● Ativo" : "Inativo"}
                    </span>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-1">
                      <EditCampeonatoButton campeonato={c} />
                      <DeleteCampeonatoButton id={c.id} />
                    </div>
                  )}
                </div>
                <button
                  onClick={() => { setCampeonatoAtivo(c); navigate(`/liga/${c.id}`); }}
                  className="text-left w-full"
                >
                  <h3 className="mb-1 font-heading text-xl font-bold text-foreground group-hover:text-primary transition-colors">{c.nome}</h3>
                </button>
                <div className="mb-2 flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" /> {c.bairro} • {c.epoca}
                </div>
                {c.patrocinadores && (
                  <p className="text-xs text-muted-foreground/70">Patrocinadores: {c.patrocinadores}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default ChampionshipsList;
