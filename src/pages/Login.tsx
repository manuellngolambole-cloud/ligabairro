import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Trophy } from "lucide-react";
import { useAuth, resolveIdentifier } from "@/contexts/AuthContext";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const Login = () => {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const { setCampeonatoAtivoById } = useCampeonatoAtivo();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      toast({ title: "Preencha todos os campos", variant: "destructive" });
      return;
    }
    if (!resolveIdentifier(identifier)) {
      toast({ title: "Email ou telefone inválido", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { error } = await signIn(identifier, password);
    if (error) {
      setLoading(false);
      toast({ title: "Erro ao entrar", description: error.message, variant: "destructive" });
      return;
    }

    // Determine role + administrador de campeonato redirect
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const [{ data: roleRow }, { data: adminRow }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle(),
        supabase.from("admins_campeonato").select("campeonato_id").eq("user_id", user.id).limit(1).maybeSingle(),
      ]);
      setLoading(false);
      toast({ title: "Bem-vindo!" });
      if (roleRow?.role === "admin_campeonato" && (adminRow as any)?.campeonato_id) {
        await setCampeonatoAtivoById((adminRow as any).campeonato_id);
        navigate(`/liga/${(adminRow as any).campeonato_id}/dashboard`);
        return;
      }
      if (roleRow?.role === "superadmin") { navigate("/admin"); return; }
      navigate("/");
      return;
    }
    setLoading(false);
    navigate("/");
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-muted/30 px-4">
        <div className="w-full max-w-md">
          <div className="stat-card">
            <div className="mb-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary">
                <Trophy className="h-7 w-7 text-primary-foreground" />
              </div>
              <h1 className="font-heading text-2xl font-bold text-foreground">Entrar</h1>
              <p className="mt-1 text-sm text-muted-foreground">Acesse a área de gestão da Liga Bairro</p>
            </div>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div>
                <Label htmlFor="identifier">Email ou telefone</Label>
                <Input id="identifier" type="text" autoComplete="username" placeholder="seu@email.com ou +244 900 000 000" value={identifier} onChange={e => setIdentifier(e.target.value)} className="mt-1" required />
                <p className="mt-1 text-xs text-muted-foreground">Pode usar o seu email ou o seu contacto telefónico.</p>
              </div>
              <div>
                <Label htmlFor="password">Senha</Label>
                <Input id="password" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} className="mt-1" required minLength={6} />
              </div>
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? "A entrar..." : "Entrar"}
              </Button>
            </form>
            <p className="mt-6 text-center text-sm text-muted-foreground">
              Não tem conta?{" "}
              <Link to="/registo" className="font-medium text-primary hover:underline">Registar-se</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
