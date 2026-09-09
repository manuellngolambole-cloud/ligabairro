import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { CampeonatoAtivoProvider } from "@/contexts/CampeonatoAtivoContext";
import LigaScope from "@/components/LigaScope";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import ChampionshipsList from "./pages/ChampionshipsList";
import ChampionshipDetail from "./pages/ChampionshipDetail";
import Classificacao from "./pages/Classificacao";
import Login from "./pages/Login";
import Registo from "./pages/Registo";
import AdminDashboard from "./pages/AdminDashboard";
import AdminCampeonatoDashboard from "./pages/AdminCampeonatoDashboard";
import Calendario from "./pages/Calendario";
import Sobre from "./pages/Sobre";
import Artilharia from "./pages/Artilharia";
import Disciplinar from "./pages/Disciplinar";
import Bracket from "./pages/Bracket";
import EquipaProfile from "./pages/EquipaProfile";
import OAuthConsent from "./pages/OAuthConsent";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <CampeonatoAtivoProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/campeonatos" element={<ChampionshipsList />} />
              <Route path="/campeonatos/:id" element={<ChampionshipDetail />} />
              <Route path="/classificacao" element={<Classificacao />} />
              <Route path="/calendario" element={<Calendario />} />
              <Route path="/sobre" element={<Sobre />} />
              <Route path="/login" element={<Login />} />
              <Route path="/registo" element={<Registo />} />
              <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin-campeonato" element={<AdminCampeonatoDashboard />} />
              {/* Scoped routes per championship */}
              <Route path="/liga/:id" element={<LigaScope />}>
                <Route index element={<ChampionshipDetail />} />
                <Route path="dashboard" element={<AdminCampeonatoDashboard />} />
                <Route path="jogos" element={<Calendario />} />
                <Route path="classificacao" element={<Classificacao />} />
                <Route path="artilharia" element={<Artilharia />} />
                <Route path="disciplinar" element={<Disciplinar />} />
                <Route path="eliminatorias" element={<Bracket />} />
                <Route path="bracket" element={<Bracket />} />
                <Route path="fase-eliminatoria" element={<Bracket />} />
                <Route path="equipa/:equipaId" element={<EquipaProfile />} />
              </Route>
              <Route path="/campeonatos/:id/equipa/:equipaId" element={<EquipaProfile />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </CampeonatoAtivoProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
