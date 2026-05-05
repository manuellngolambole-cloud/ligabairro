import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { mockChampionships } from "@/data/mockData";
import { Trophy, MapPin, Users, Calendar } from "lucide-react";

const ChampionshipsList = () => (
  <div className="min-h-screen">
    <Navbar />
    <div className="hero-gradient py-16">
      <div className="container">
        <h1 className="font-heading text-4xl font-bold text-primary-foreground md:text-5xl">
          Campeonatos
        </h1>
        <p className="mt-2 text-primary-foreground/70">Todos os torneios de futebol de rua em Luanda</p>
      </div>
    </div>
    <div className="container py-12">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {mockChampionships.map((c) => (
          <Link key={c.id} to={`/campeonatos/${c.id}`}>
            <div className="stat-card group overflow-hidden border-t-4 transition-all" style={{ borderTopColor: c.corPrimaria }}>
              <div className="mb-4 flex items-center justify-between">
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.estado === "ativo" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                  {c.estado === "ativo" ? "● Ativo" : "Inativo"}
                </span>
                <span className="text-xs text-muted-foreground">{c.epoca}</span>
              </div>
              <h3 className="mb-1 font-heading text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                {c.name}
              </h3>
              <div className="mb-4 flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />
                {c.bairro}
              </div>
              <div className="flex gap-6 border-t border-border pt-4 text-sm">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Users className="h-4 w-4" />
                  {c.totalEquipas}
                </span>
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  {c.totalJogos} jogos
                </span>
              </div>
              {c.delegadoNome && (
                <p className="mt-3 text-xs text-muted-foreground">Delegado: {c.delegadoNome}</p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
    <Footer />
  </div>
);

export default ChampionshipsList;
