import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useCreateJogador, useUpdateJogador, useDeleteJogador } from "@/hooks/useDatabase";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import type { Database } from "@/integrations/supabase/types";

type Jogador = Database["public"]["Tables"]["jogadores"]["Row"];
type Equipa = Database["public"]["Tables"]["equipas"]["Row"];

const POSICOES = ["Guarda-redes", "Defesa", "Médio", "Avançado"];

interface JogadorFormProps {
  jogador?: Jogador;
  equipas: Equipa[];
  defaultEquipaId?: string;
  onClose: () => void;
}

const JogadorForm = ({ jogador, equipas, defaultEquipaId, onClose }: JogadorFormProps) => {
  const [nome, setNome] = useState(jogador?.nome ?? "");
  const [numero, setNumero] = useState(jogador?.numero?.toString() ?? "");
  const [posicao, setPosicao] = useState(jogador?.posicao ?? "Médio");
  const [equipaId, setEquipaId] = useState(jogador?.equipa_id ?? defaultEquipaId ?? "");
  const [isCapitao, setIsCapitao] = useState(jogador?.is_capitao ?? false);
  const [fotoUrl, setFotoUrl] = useState(jogador?.foto_url ?? "");
  const create = useCreateJogador();
  const update = useUpdateJogador();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !numero || !equipaId) {
      toast({ title: "Preencha todos os campos", variant: "destructive" });
      return;
    }
    try {
      if (jogador) {
        await update.mutateAsync({ id: jogador.id, nome, numero: parseInt(numero), posicao, equipa_id: equipaId, is_capitao: isCapitao, foto_url: fotoUrl || null });
        toast({ title: "Jogador atualizado!" });
      } else {
        await create.mutateAsync({ nome, numero: parseInt(numero), posicao, equipa_id: equipaId, is_capitao: isCapitao, foto_url: fotoUrl || null });
        toast({ title: "Jogador criado!" });
      }
      onClose();
    } catch (err: any) {
      const isDup = err?.code === "23505" || /duplicate|unique/i.test(err?.message ?? "");
      toast({
        title: "Erro",
        description: isDup ? "Já existe um jogador com este número nesta equipa." : err.message,
        variant: "destructive",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-4">
        <ImageUpload
          currentUrl={fotoUrl}
          folder="jogadores"
          onUploaded={setFotoUrl}
          onRemoved={() => setFotoUrl("")}
          label="Foto"
          round
        />
        <div className="flex-1">
          <Label>Nome</Label>
          <Input value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome do jogador" required className="mt-1" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div><Label>Número</Label><Input type="number" value={numero} onChange={e => setNumero(e.target.value)} placeholder="10" required className="mt-1" min={00} max={999} /></div>
        <div>
          <Label>Posição</Label>
          <Select value={posicao} onValueChange={setPosicao}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{POSICOES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <Label>Equipa</Label>
        <Select value={equipaId} onValueChange={setEquipaId}>
          <SelectTrigger className="mt-1"><SelectValue placeholder="Selecione equipa" /></SelectTrigger>
          <SelectContent>{equipas.map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="flex items-center space-x-2">
        <Checkbox id="capitao" checked={isCapitao} onCheckedChange={(c) => setIsCapitao(!!c)} />
        <label htmlFor="capitao" className="text-sm font-medium leading-none cursor-pointer">Capitão</label>
      </div>
      <Button type="submit" className="w-full" disabled={create.isPending || update.isPending}>
        {jogador ? "Guardar" : "Criar Jogador"}
      </Button>
    </form>
  );
};

export const JogadorDialog = ({ jogador, equipas, defaultEquipaId, trigger }: { jogador?: Jogador; equipas: Equipa[]; defaultEquipaId?: string; trigger?: React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button size="sm" className="gap-2"><Plus className="h-4 w-4" /> Novo Jogador</Button>}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-heading">{jogador ? "Editar Jogador" : "Novo Jogador"}</DialogTitle></DialogHeader>
        <JogadorForm jogador={jogador} equipas={equipas} defaultEquipaId={defaultEquipaId} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
};

export const DeleteJogadorButton = ({ id }: { id: string }) => {
  const del = useDeleteJogador();
  const { toast } = useToast();
  return (
    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={async () => {
      if (confirm("Eliminar este jogador?")) {
        try { await del.mutateAsync(id); toast({ title: "Jogador eliminado" }); }
        catch (err: any) { toast({ title: "Erro", description: err.message, variant: "destructive" }); }
      }
    }}><Trash2 className="h-4 w-4" /></Button>
  );
};

export const EditJogadorButton = ({ jogador, equipas }: { jogador: Jogador; equipas: Equipa[] }) => (
  <JogadorDialog jogador={jogador} equipas={equipas} trigger={<Button variant="ghost" size="icon"><Pencil className="h-4 w-4" /></Button>} />
);
