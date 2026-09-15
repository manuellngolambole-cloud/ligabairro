import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Trophy, Menu, X, LogOut, MapPin, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, role, signOut } = useAuth();
  const { campeonatoAtivo, clear } = useCampeonatoAtivo();

  const ligaBase = campeonatoAtivo ? `/liga/${campeonatoAtivo.id}` : null;

  const tipo = (campeonatoAtivo as any)?.tipo_competicao;
  const showBracket = tipo === "eliminatoria_direta" || tipo === "grupos_eliminatorias";

  const links = ligaBase
    ? [
        { to: "/", label: "Início" },
        { to: ligaBase, label: "Campeonato" },
        { to: `${ligaBase}/classificacao`, label: "Classificação" },
        { to: `${ligaBase}/jogos`, label: "Calendário" },
        ...(showBracket ? [{ to: `${ligaBase}/eliminatorias`, label: "Eliminatórias" }] : []),
        { to: `${ligaBase}/artilharia`, label: "Artilharia" },
        { to: `${ligaBase}/disciplinar`, label: "Disciplinar" },
        { to: "/sobre", label: "Sobre" },
      ]
    : [
        { to: "/", label: "Início" },
        { to: "/campeonatos", label: "Campeonatos" },
        { to: "/classificacao", label: "Classificação" },
        { to: "/calendario", label: "Calendário" },
        { to: "/sobre", label: "Sobre" },
      ];

  if (user && (role === "superadmin" || role === "admin_campeonato")) {
    const dashTo = role === "superadmin" ? "/admin" : (ligaBase ? `${ligaBase}/dashboard` : "/admin-campeonato");
    links.push({ to: dashTo, label: "Dashboard" });
  }

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = async () => {
    clear();
    await signOut();
    navigate("/");
  };

  const handleTrocar = () => {
    clear();
    navigate("/campeonatos");
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-lg">
      <div className="container flex h-16 items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary sm:h-10 sm:w-10">
            <Trophy className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="max-w-[130px] truncate font-heading text-base font-bold tracking-wider text-foreground sm:max-w-none sm:text-xl">
            LIGA BAIRRO
          </span>
        </Link>

        {campeonatoAtivo && (
          <div className="hidden lg:flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-3 py-1.5">
            {campeonatoAtivo.logotipo_url && (
              <img src={campeonatoAtivo.logotipo_url} alt="" className="h-6 w-6 rounded-full object-cover" />
            )}
            <div className="flex flex-col leading-tight">
              <span className="text-xs font-bold text-foreground">{campeonatoAtivo.nome}</span>
              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                <MapPin className="h-2.5 w-2.5" /> {campeonatoAtivo.bairro} • {campeonatoAtivo.epoca}
              </span>
            </div>
            {role === "superadmin" && (
              <Button variant="ghost" size="icon" className="h-6 w-6 ml-1" onClick={handleTrocar} title="Trocar Campeonato">
                <RefreshCw className="h-3 w-3" />
              </Button>
            )}
          </div>
        )}

        <div className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link key={link.to} to={link.to}>
              <Button variant={isActive(link.to) ? "default" : "ghost"} size="sm" className="font-medium">
                {link.label}
              </Button>
            </Link>
          ))}
          {user ? (
            <Button variant="outline" size="sm" className="ml-4 gap-2" onClick={handleLogout}>
              <LogOut className="h-4 w-4" /> Sair
            </Button>
          ) : (
            <Link to="/login" className="ml-4">
              <Button variant="outline" size="sm">Entrar</Button>
            </Link>
          )}
        </div>

        <button className="shrink-0 p-1 md:hidden" aria-label="Menu" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-background p-4 md:hidden max-h-[calc(100vh-4rem)] overflow-y-auto">
          <div className="flex flex-col gap-2">
            {campeonatoAtivo && (
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 mb-2">
                <p className="text-sm font-bold text-foreground">{campeonatoAtivo.nome}</p>
                <p className="text-xs text-muted-foreground">{campeonatoAtivo.bairro} • {campeonatoAtivo.epoca}</p>
                {role === "superadmin" && (
                  <Button variant="outline" size="sm" className="mt-2 w-full gap-2" onClick={() => { handleTrocar(); setMobileOpen(false); }}>
                    <RefreshCw className="h-3 w-3" /> Trocar Campeonato
                  </Button>
                )}
              </div>
            )}
            {links.map((link) => (
              <Link key={link.to} to={link.to} onClick={() => setMobileOpen(false)}>
                <Button variant={isActive(link.to) ? "default" : "ghost"} className="w-full justify-start">
                  {link.label}
                </Button>
              </Link>
            ))}
            {user ? (
              <Button variant="outline" className="w-full gap-2" onClick={handleLogout}>
                <LogOut className="h-4 w-4" /> Sair
              </Button>
            ) : (
              <Link to="/login" onClick={() => setMobileOpen(false)}>
                <Button variant="outline" className="w-full">Entrar</Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
