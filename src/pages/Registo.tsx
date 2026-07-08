import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Trophy } from "lucide-react";
import { useAuth, resolveIdentifier } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

const Registo = () => {
  const [nome, setNome] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { signUp, signIn } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !identifier.trim() || !password.trim()) {
      toast({ title: "Preencha todos os campos", variant: "destructive" });
      return;
    }
    if (!resolveIdentifier(identifier)) {
      toast({ title: "Informe um email ou telefone válido", variant: "destructive" });
      return;
    }
    if (password.length < 6) {
      toast({ title: "A senha deve ter pelo menos 6 caracteres", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { error } = await signUp(identifier, password, nome);
    if (error) {
      setLoading(false);
      toast({ title: "Erro no registo", description: error.message, variant: "destructive" });
      return;
    }
    // Auto sign-in — email confirmation is disabled server-side.
    const { error: signInError } = await signIn(identifier, password);
    setLoading(false);
    if (signInError) {
      toast({ title: "Conta criada!", description: "Faça login para continuar." });
      navigate("/login");
    } else {
      toast({ title: "Bem-vindo!", description: "Conta criada com sucesso." });
      navigate("/");
    }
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
              <h1 className="font-heading text-2xl font-bold text-foreground">Criar Conta</h1>
              <p className="mt-1 text-sm text-muted-foreground">Junte-se à Liga Bairro</p>
            </div>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div>
                <Label htmlFor="nome">Nome completo</Label>
                <Input id="nome" placeholder="Seu nome" value={nome} onChange={e => setNome(e.target.value)} className="mt-1" required />
              </div>
              <div>
                <Label htmlFor="identifier">Email ou telefone</Label>
                <Input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="seu@email.com ou +244 900 000 000"
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  className="mt-1"
                  required
                />
                <p className="mt-1 text-xs text-muted-foreground">O email não é obrigatório — pode registar-se apenas com telefone.</p>
              </div>
              <div>
                <Label htmlFor="password">Senha</Label>
                <Input id="password" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} className="mt-1" required minLength={6} />
              </div>
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? "A criar conta..." : "Registar"}
              </Button>
            </form>
            <p className="mt-6 text-center text-sm text-muted-foreground">
              Já tem conta?{" "}
              <Link to="/login" className="font-medium text-primary hover:underline">Entrar</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Registo;
