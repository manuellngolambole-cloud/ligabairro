import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useCreateArbitro, useUpdateArbitro, useDeleteArbitro, useCampeonatos } from "@/hooks/useDatabase";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

interface ArbitroFormProps {
  arbitro?: any;
  defaultCampeonatoId?: string;
  onClose: () => void;
}

const ArbitroForm = ({ arbitro, defaultCampeonatoId, onClose }: ArbitroFormProps) => {
  const [nome, setNome] = useState(arbitro?.nome ?? "");
  const [telefone, setTelefone] = useState(arbitro?.telefone ?? "");
  const [email, setEmail] = useState(arbitro?.email ?? "");
  const [fotoUrl, setFotoUrl] = useState(arbitro?.foto_url ?? "");
  const [campeonatoId, setCampeonatoId] = useState<string>(arbitro?.campeonato_id ?? defaultCampeonatoId ?? "");
  const [funcao, setFuncao] = useState<string>(arbitro?.funcao ?? "principal");
  const [estado, setEstado] = useState<string>(arbitro?.estado ?? "ativo");
  const { data: campeonatos = [] } = useCampeonatos();
  const create = useCreateArbitro();
  const update = useUpdateArbitro();
  const { toast } = useToast();
  const qc = useQueryClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      toast({ title: "Preencha o nome do árbitro", variant: "destructive" });
      return;
    }
    try {
      const payload = {
        nome,
        telefone: telefone || null,
        email: email || null,
        foto_url: fotoUrl || null,
        campeonato_id: campeonatoId && campeonatoId !== "none" ? campeonatoId : null,
        funcao,
        estado,
      };
      if (arbitro) {
        await update.mutateAsync({ id: arbitro.id, ...payload });
        toast({ title: "Árbitro atualizado!" });
      } else {
        const novo: any = await create.mutateAsync(payload);
        const alvo = defaultCampeonatoId || payload.campeonato_id;
        if (alvo && novo?.id) {
          await (supabase as any).from("campeonato_arbitros").upsert(
            { campeonato_id: alvo, arbitro_id: novo.id, funcao },
            { onConflict: "campeonato_id,arbitro_id" }
          );
          qc.invalidateQueries({ queryKey: ["campeonato_arbitros"] });
        }
        toast({ title: "Árbitro criado!" });
      }
      onClose();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-col items-start gap-4 sm:flex-row">
        <div>
          <Label className="text-xs">Foto</Label>
          <ImageUpload
            currentUrl={fotoUrl}
            folder="arbitros"
            onUploaded={setFotoUrl}
            onRemoved={() => setFotoUrl("")}
            label="Foto"
            className="mt-1"
          />
        </div>
        <div className="w-full flex-1 space-y-3">
          <div><Label>Nome</Label><Input value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome do árbitro" required className="mt-1" /></div>
          <div>
            <Label>Campeonato de origem (opcional)</Label>
            <Select value={campeonatoId || "none"} onValueChange={setCampeonatoId} disabled={!!defaultCampeonatoId && !arbitro}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Registo geral" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Registo geral (sem campeonato)</SelectItem>
                {campeonatos.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label>Telefone</Label><Input value={telefone} onChange={e => setTelefone(e.target.value)} placeholder="+244 9XX XXX XXX" className="mt-1" /></div>
        <div><Label>Email</Label><Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="arbitro@email.com" className="mt-1" /></div>
        <div>
          <Label>Função</Label>
          <Select value={funcao} onValueChange={setFuncao}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="principal">Árbitro Principal</SelectItem>
              <SelectItem value="auxiliar">Árbitro Auxiliar</SelectItem>
              <SelectItem value="quarto">4.º Árbitro</SelectItem>
              <SelectItem value="var">VAR</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Estado</Label>
          <Select value={estado} onValueChange={setEstado}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ativo">Ativo</SelectItem>
              <SelectItem value="inativo">Inativo</SelectItem>
              <SelectItem value="suspenso">Suspenso</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button type="submit" className="w-full" disabled={create.isPending || update.isPending}>
        {arbitro ? "Guardar" : "Criar Árbitro"}
      </Button>
    </form>
  );
};

export const ArbitroDialog = ({ arbitro, trigger, defaultCampeonatoId }: { arbitro?: any; trigger?: React.ReactNode; defaultCampeonatoId?: string }) => {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button size="sm" className="gap-2"><Plus className="h-4 w-4" /> Novo Árbitro</Button>}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-heading">{arbitro ? "Editar Árbitro" : "Novo Árbitro"}</DialogTitle></DialogHeader>
        <ArbitroForm arbitro={arbitro} defaultCampeonatoId={defaultCampeonatoId} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
};

export const EditArbitroButton = ({ arbitro }: { arbitro: any }) => (
  <ArbitroDialog arbitro={arbitro} trigger={<Button variant="ghost" size="icon"><Pencil className="h-4 w-4" /></Button>} />
);

export const DeleteArbitroButton = ({ id }: { id: string }) => {
  const del = useDeleteArbitro();
  const { toast } = useToast();
  return (
    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"
      onClick={async () => {
        if (confirm("Eliminar árbitro?")) {
          try { await del.mutateAsync(id); toast({ title: "Árbitro eliminado" }); }
          catch (err: any) { toast({ title: "Erro", description: err.message, variant: "destructive" }); }
        }
      }}>
      <Trash2 className="h-4 w-4" />
    </Button>
  );
};

export default ArbitroForm;
