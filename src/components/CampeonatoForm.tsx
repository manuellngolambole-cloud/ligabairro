import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateCampeonato, useUpdateCampeonato, useDeleteCampeonato } from "@/hooks/useDatabase";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import type { Database } from "@/integrations/supabase/types";

type Campeonato = Database["public"]["Tables"]["campeonatos"]["Row"];

const CORES = ["#1B8A4E", "#2563EB", "#DC2626", "#7C3AED", "#D97706", "#0891B2", "#E11D48"];

interface CampeonatoFormProps {
  campeonato?: Campeonato;
  onClose: () => void;
}

const CampeonatoForm = ({ campeonato, onClose }: CampeonatoFormProps) => {
  const [nome, setNome] = useState(campeonato?.nome ?? "");
  const [bairro, setBairro] = useState(campeonato?.bairro ?? "");
  const [epoca, setEpoca] = useState(campeonato?.epoca ?? String(new Date().getFullYear()));
  const [estado, setEstado] = useState(campeonato?.estado ?? "ativo");
  const [corPrimaria, setCorPrimaria] = useState(campeonato?.cor_primaria ?? "#1B8A4E");
  const [corSecundaria, setCorSecundaria] = useState(campeonato?.cor_secundaria ?? "#FFD700");
  const [logotipoUrl, setLogotipoUrl] = useState(campeonato?.logotipo_url ?? "");
  const [patrocinadores, setPatrocinadores] = useState(campeonato?.patrocinadores ?? "");
  const create = useCreateCampeonato();
  const update = useUpdateCampeonato();
  const { user } = useAuth();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !bairro.trim()) {
      toast({ title: "Preencha nome e bairro", variant: "destructive" });
      return;
    }
    try {
      const payload = {
        nome, bairro, epoca, estado,
        cor_primaria: corPrimaria,
        cor_secundaria: corSecundaria,
        logotipo_url: logotipoUrl || null,
        patrocinadores: patrocinadores || null,
      };
      if (campeonato) {
        await update.mutateAsync({ id: campeonato.id, ...payload });
        toast({ title: "Campeonato atualizado!" });
      } else {
        await create.mutateAsync({ ...payload, created_by: user?.id });
        toast({ title: "Campeonato criado!" });
      }
      onClose();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
      <div className="flex items-start gap-4">
        <div>
          <Label className="text-xs">Logotipo</Label>
          <ImageUpload
            currentUrl={logotipoUrl}
            folder="campeonatos/logos"
            onUploaded={setLogotipoUrl}
            onRemoved={() => setLogotipoUrl("")}
            label="Logo"
            className="mt-1"
          />
        </div>
        <div className="flex-1 space-y-3">
          <div><Label>Nome</Label><Input value={nome} onChange={e => setNome(e.target.value)} placeholder={`Liga do Bairro ${new Date().getFullYear()}`} required className="mt-1" /></div>
          <div><Label>Bairro</Label><Input value={bairro} onChange={e => setBairro(e.target.value)} placeholder="Sambizanga" required className="mt-1" /></div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div><Label>Época</Label><Input value={epoca} onChange={e => setEpoca(e.target.value)} className="mt-1" /></div>
        <div>
          <Label>Estado</Label>
          <Select value={estado} onValueChange={setEstado}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ativo">Ativo</SelectItem>
              <SelectItem value="inativo">Inativo</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <Label>Cor Primária</Label>
        <div className="mt-1 flex gap-2">
          {CORES.map(c => (
            <button key={c} type="button" className={`h-8 w-8 rounded-full border-2 transition-all ${corPrimaria === c ? "border-foreground scale-110" : "border-transparent"}`} style={{ backgroundColor: c }} onClick={() => setCorPrimaria(c)} />
          ))}
        </div>
      </div>
      <div>
        <Label>Patrocinadores (texto ou URLs separados por vírgula)</Label>
        <Input value={patrocinadores} onChange={e => setPatrocinadores(e.target.value)} placeholder="Marca A, Marca B" className="mt-1" />
      </div>
      <Button type="submit" className="w-full" disabled={create.isPending || update.isPending}>
        {campeonato ? "Guardar" : "Criar Campeonato"}
      </Button>
    </form>
  );
};

export const CampeonatoDialog = ({ campeonato, trigger }: { campeonato?: Campeonato; trigger?: React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" className="gap-2">
            <Plus className="h-4 w-4" /> Novo Campeonato
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-heading">{campeonato ? "Editar Campeonato" : "Novo Campeonato"}</DialogTitle>
        </DialogHeader>
        <CampeonatoForm campeonato={campeonato} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
};

export const DeleteCampeonatoButton = ({ id }: { id: string }) => {
  const del = useDeleteCampeonato();
  const { toast } = useToast();
  return (
    <Button
      variant="ghost"
      size="icon"
      className="text-destructive hover:text-destructive"
      onClick={async () => {
        if (confirm("Tem certeza que deseja eliminar este campeonato?")) {
          try {
            await del.mutateAsync(id);
            toast({ title: "Campeonato eliminado" });
          } catch (err: any) {
            toast({ title: "Erro", description: err.message, variant: "destructive" });
          }
        }
      }}
    >
      <Trash2 className="h-4 w-4" />
    </Button>
  );
};

export const EditCampeonatoButton = ({ campeonato }: { campeonato: Campeonato }) => (
  <CampeonatoDialog
    campeonato={campeonato}
    trigger={<Button variant="ghost" size="icon"><Pencil className="h-4 w-4" /></Button>}
  />
);
