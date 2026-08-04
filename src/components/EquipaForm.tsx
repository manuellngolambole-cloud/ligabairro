import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useCreateEquipa, useUpdateEquipa, useDeleteEquipa } from "@/hooks/useDatabase";
import { useInscreverEquipas } from "@/hooks/useEquipasCampeonato";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import type { Database } from "@/integrations/supabase/types";

type Equipa = Database["public"]["Tables"]["equipas"]["Row"];

interface EquipaFormProps {
  equipa?: Equipa;
  /** Quando indicado, a equipa criada é logo inscrita nesta edição. */
  campeonatoId?: string;
  onClose: () => void;
}

const EquipaForm = ({ equipa, campeonatoId, onClose }: EquipaFormProps) => {
  const [form, setForm] = useState({
    nome: equipa?.nome ?? "",
    bairro: equipa?.bairro ?? "",
    municipio: (equipa as any)?.municipio ?? "",
    provincia: (equipa as any)?.provincia ?? "Luanda",
    ano_fundacao: (equipa as any)?.ano_fundacao ?? "",
    presidente: (equipa as any)?.presidente ?? "",
    treinador: (equipa as any)?.treinador ?? "",
    capitao_nome: (equipa as any)?.capitao_nome ?? "",
    campo: (equipa as any)?.campo ?? "",
    contacto: (equipa as any)?.contacto ?? "",
    descricao: (equipa as any)?.descricao ?? "",
    cor_primaria: (equipa as any)?.cor_primaria ?? "#1B8A4E",
    cor_secundaria: (equipa as any)?.cor_secundaria ?? "#FFD700",
    facebook_url: (equipa as any)?.facebook_url ?? "",
    instagram_url: (equipa as any)?.instagram_url ?? "",
    logotipo_url: (equipa as any)?.logotipo_url ?? "",
  });
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));
  const create = useCreateEquipa();
  const update = useUpdateEquipa();
  const inscrever = useInscreverEquipas();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nome.trim() || !form.bairro.trim()) {
      toast({ title: "Nome e bairro são obrigatórios", variant: "destructive" });
      return;
    }
    const payload: any = {
      ...form,
      ano_fundacao: form.ano_fundacao ? parseInt(String(form.ano_fundacao)) : null,
    };
    try {
      if (equipa) {
        await update.mutateAsync({ id: equipa.id, ...payload });
        toast({ title: "Equipa atualizada!" });
      } else {
        const nova: any = await create.mutateAsync({ ...payload, campeonato_id: null });
        if (campeonatoId && nova?.id) {
          await inscrever.mutateAsync({ campeonato_id: campeonatoId, equipa_ids: [nova.id] });
        }
        toast({ title: campeonatoId ? "Equipa criada e inscrita!" : "Equipa criada no sistema!" });
      }
      onClose();
    } catch (err: any) {
      const isDup = err?.code === "23505" || /duplicate|unique/i.test(err?.message ?? "");
      toast({
        title: "Erro",
        description: isDup ? "Já existe uma equipa com este nome." : err.message,
        variant: "destructive",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
      <div>
        <Label>Logotipo da equipa</Label>
        <div className="mt-2">
          <ImageUpload
            currentUrl={form.logotipo_url}
            folder="equipas"
            round
            onUploaded={(url) => set("logotipo_url", url)}
            onRemoved={() => set("logotipo_url", "")}
            label="Carregar logotipo"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label>Nome *</Label><Input value={form.nome} onChange={e => set("nome", e.target.value)} required /></div>
        <div><Label>Ano de fundação</Label><Input type="number" value={form.ano_fundacao} onChange={e => set("ano_fundacao", e.target.value)} placeholder="2010" /></div>
        <div><Label>Bairro *</Label><Input value={form.bairro} onChange={e => set("bairro", e.target.value)} required /></div>
        <div><Label>Município</Label><Input value={form.municipio} onChange={e => set("municipio", e.target.value)} /></div>
        <div><Label>Província</Label><Input value={form.provincia} onChange={e => set("provincia", e.target.value)} /></div>
        <div><Label>Campo onde joga</Label><Input value={form.campo} onChange={e => set("campo", e.target.value)} /></div>
        <div><Label>Presidente</Label><Input value={form.presidente} onChange={e => set("presidente", e.target.value)} /></div>
        <div><Label>Treinador</Label><Input value={form.treinador} onChange={e => set("treinador", e.target.value)} /></div>
        <div><Label>Capitão</Label><Input value={form.capitao_nome} onChange={e => set("capitao_nome", e.target.value)} /></div>
        <div><Label>Contacto</Label><Input value={form.contacto} onChange={e => set("contacto", e.target.value)} placeholder="+244 ..." /></div>
        <div><Label>Cor primária</Label><Input type="color" value={form.cor_primaria} onChange={e => set("cor_primaria", e.target.value)} /></div>
        <div><Label>Cor secundária</Label><Input type="color" value={form.cor_secundaria} onChange={e => set("cor_secundaria", e.target.value)} /></div>
        <div><Label>Facebook</Label><Input value={form.facebook_url} onChange={e => set("facebook_url", e.target.value)} placeholder="https://facebook.com/..." /></div>
        <div><Label>Instagram</Label><Input value={form.instagram_url} onChange={e => set("instagram_url", e.target.value)} placeholder="https://instagram.com/..." /></div>
      </div>

      <div>
        <Label>Descrição da equipa</Label>
        <Textarea value={form.descricao} onChange={e => set("descricao", e.target.value)} rows={3} placeholder="História, conquistas, identidade..." />
      </div>

      <Button type="submit" className="w-full" disabled={create.isPending || update.isPending}>
        {equipa ? "Guardar alterações" : "Criar Equipa"}
      </Button>
    </form>
  );
};

export const EquipaDialog = ({ equipa, campeonatoId, trigger }: { equipa?: Equipa; campeonatoId?: string; trigger?: React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button size="sm" className="gap-2"><Plus className="h-4 w-4" /> Nova Equipa</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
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

export const EditEquipaButton = ({ equipa, campeonatoId }: { equipa: Equipa; campeonatoId?: string }) => (
  <EquipaDialog equipa={equipa} campeonatoId={campeonatoId} trigger={<Button variant="ghost" size="icon"><Pencil className="h-4 w-4" /></Button>} />
);
