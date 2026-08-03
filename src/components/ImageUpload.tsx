import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Upload, X, Loader2 } from "lucide-react";

const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

interface ImageUploadProps {
  currentUrl?: string | null;
  folder: string;
  onUploaded: (url: string) => void;
  onRemoved?: () => void;
  label?: string;
  className?: string;
  round?: boolean;
}

const ImageUpload = ({ currentUrl, folder, onUploaded, onRemoved, label = "Carregar imagem", className = "", round = false }: ImageUploadProps) => {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(currentUrl ?? null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Mantém a pré-visualização sincronizada quando o formulário é reutilizado
  // para outro registo (editar equipa/jogador/árbitro diferente).
  useEffect(() => {
    setPreview(currentUrl ?? null);
  }, [currentUrl]);

  const handleFile = async (file: File) => {
    const type = file.type.toLowerCase();
    if (!ALLOWED_TYPES.includes(type)) {
      toast({ title: "Formato inválido", description: "Use JPG, JPEG, PNG ou WebP", variant: "destructive" });
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (file.size > MAX_SIZE) {
      toast({ title: "Ficheiro muito grande", description: "Máximo 5MB", variant: "destructive" });
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setUploading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        toast({ title: "Sessão expirada", description: "Inicie sessão novamente para carregar imagens.", variant: "destructive" });
        return;
      }

      const ext = EXT_BY_TYPE[type] ?? "jpg";
      const path = `${folder}/${crypto.randomUUID()}.${ext}`;

      const { error } = await supabase.storage
        .from("media")
        .upload(path, file, { upsert: true, contentType: file.type, cacheControl: "3600" });

      if (error) {
        toast({ title: "Erro no upload", description: error.message, variant: "destructive" });
        return;
      }

      const { data } = supabase.storage.from("media").getPublicUrl(path);
      const publicUrl = data.publicUrl;
      setPreview(publicUrl);
      onUploaded(publicUrl);
      toast({ title: "Imagem carregada!", description: "Não esqueça de guardar o formulário." });
    } catch (e: any) {
      toast({ title: "Erro no upload", description: e?.message ?? "Tente novamente", variant: "destructive" });
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleRemove = () => {
    setPreview(null);
    onRemoved?.();
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className={className}>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
      />
      {preview ? (
        <div className="relative inline-block">
          <img
            src={preview}
            alt="Pré-visualização da imagem carregada"
            className={`h-20 w-20 object-cover border border-border ${round ? "rounded-full" : "rounded-lg"}`}
          />
          <button
            type="button"
            onClick={handleRemove}
            aria-label="Remover imagem"
            className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-xs"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : (
        <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => inputRef.current?.click()} className="gap-2">
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {uploading ? "A carregar..." : label}
        </Button>
      )}
    </div>
  );
};

export default ImageUpload;
