import { Trophy } from "lucide-react";

const Footer = () => (
  <footer className="border-t border-border bg-muted/50 py-12">
    <div className="container">
      <div className="flex flex-col items-center gap-4 md:flex-row md:justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <Trophy className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-heading text-lg font-bold tracking-wider text-foreground">LIGA BAIRRO</span>
        </div>
        <p className="text-center text-sm text-muted-foreground md:text-left">
          © 2025 Liga Bairro — Futebol de rua, Luanda, Angola
        </p>
        <p className="text-center text-xs text-muted-foreground md:text-left">
          Desenvolvido por Adilson Bravo
        </p>
      </div>
    </div>
  </footer>
);

export default Footer;
