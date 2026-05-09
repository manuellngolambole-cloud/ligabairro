import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateEquipa, useUpdateEquipa, useDeleteEquipa } from "@/hooks/useDatabase";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type Equipa = Database["public"]["Tables"]["equipas"]["Row"];

interface EquipaFormProps {
  equipa?: Equipa;
  campeonatoId: string;
  onClose: () => void;
}

const EquipaForm = ({ equipa, campeonatoId, onClose }: EquipaFormProps) => {
  const [nome, setNome] = useState(equipa?.nome ?? "");
  const [bairro, setBairro] = useState(equipa?.bairro ?? "");
  const create = useCreateEquipa();
  const update = useUpdateEquipa();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !bairro.trim()) {
      toast({ title: "Preencha todos os campos", variant: "destructive" });
      return;
    }
    try {
      if (equipa) {
        await update.mutateAsync({ id: equipa.id, nome, bairro });
        toast({ title: "Equipa atualizada!" });
      } else {
        await create.mutateAsync({ nome, bairro, campeonato_id: campeonatoId });
        toast({ title: "Equipa criada!" });
      }
      onClose();
    } catch (err: any) {
      const isDup = err?.code === "23505" || /duplicate|unique/i.test(err?.message ?? "");
      toast({
        title: "Erro",
        description: isDup ? "Já existe uma equipa com este nome neste campeonato." : err.message,
        variant: "destructive",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div><Label>Nome da Equipa</Label><Input value={nome} onChange={e => setNome(e.target.value)} placeholder="Dragões do Bairro" required className="mt-1" /></div>
      <div><Label>Bairro</Label><Input value={bairro} onChange={e => setBairro(e.target.value)} placeholder="Sambizanga" required className="mt-1" /></div>
      <Button type="submit" className="w-full" disabled={create.isPending || update.isPending}>
        {equipa ? "Guardar" : "Criar Equipa"}
      </Button>
    </form>
  );
};

export const EquipaDialog = ({ equipa, campeonatoId, trigger }: { equipa?: Equipa; campeonatoId: string; trigger?: React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button size="sm" className="gap-2"><Plus className="h-4 w-4" /> Nova Equipa</Button>}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-heading">{equipa ? "Editar Equipa" : "Nova Equipa"}</DialogTitle></DialogHeader>
        <EquipaForm equipa={equipa} campeonatoId={campeonatoId} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
};

export const DeleteEquipaButton = ({ id }: { id: string }) => {
  const del = useDeleteEquipa();
  const { toast } = useToast();
  return (
    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={async () => {
      if (confirm("Eliminar esta equipa?")) {
        try { await del.mutateAsync(id); toast({ title: "Equipa eliminada" }); }
        catch (err: any) { toast({ title: "Erro", description: err.message, variant: "destructive" }); }
      }
    }}><Trash2 className="h-4 w-4" /></Button>
  );
};

export const EditEquipaButton = ({ equipa, campeonatoId }: { equipa: Equipa; campeonatoId: string }) => (
  <EquipaDialog equipa={equipa} campeonatoId={campeonatoId} trigger={<Button variant="ghost" size="icon"><Pencil className="h-4 w-4" /></Button>} />
);
