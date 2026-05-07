import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useCreateArbitro, useUpdateArbitro, useDeleteArbitro } from "@/hooks/useDatabase";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import type { Database } from "@/integrations/supabase/types";

type Arbitro = Database["public"]["Tables"]["arbitros"]["Row"];

interface ArbitroFormProps {
  arbitro?: Arbitro;
  onClose: () => void;
}

const ArbitroForm = ({ arbitro, onClose }: ArbitroFormProps) => {
  const [nome, setNome] = useState(arbitro?.nome ?? "");
  const [telefone, setTelefone] = useState(arbitro?.telefone ?? "");
  const [fotoUrl, setFotoUrl] = useState(arbitro?.foto_url ?? "");
  const create = useCreateArbitro();
  const update = useUpdateArbitro();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      toast({ title: "Preencha o nome do árbitro", variant: "destructive" });
      return;
    }
    try {
      const payload = { nome, telefone: telefone || null, foto_url: fotoUrl || null };
      if (arbitro) {
        await update.mutateAsync({ id: arbitro.id, ...payload });
        toast({ title: "Árbitro atualizado!" });
      } else {
        await create.mutateAsync(payload);
        toast({ title: "Árbitro criado!" });
      }
      onClose();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-start gap-4">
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
        <div className="flex-1 space-y-3">
          <div><Label>Nome</Label><Input value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome do árbitro" required className="mt-1" /></div>
          <div><Label>Telefone</Label><Input value={telefone} onChange={e => setTelefone(e.target.value)} placeholder="+244 9XX XXX XXX" className="mt-1" /></div>
        </div>
      </div>
      <Button type="submit" className="w-full" disabled={create.isPending || update.isPending}>
        {arbitro ? "Guardar" : "Criar Árbitro"}
      </Button>
    </form>
  );
};

export const ArbitroDialog = ({ arbitro, trigger }: { arbitro?: Arbitro; trigger?: React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button size="sm" className="gap-2"><Plus className="h-4 w-4" /> Novo Árbitro</Button>}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-heading">{arbitro ? "Editar Árbitro" : "Novo Árbitro"}</DialogTitle></DialogHeader>
        <ArbitroForm arbitro={arbitro} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
};

export const EditArbitroButton = ({ arbitro }: { arbitro: Arbitro }) => (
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
