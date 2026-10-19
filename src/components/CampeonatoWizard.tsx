import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useCreateCampeonato } from "@/hooks/useDatabase";
import { useCreateGrupos } from "@/hooks/useGrupos";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Plus, ChevronLeft, ChevronRight, Check } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import { EquipaDialog } from "@/components/EquipaForm";
import { useEquipasGlobais, useInscreverEquipas } from "@/hooks/useEquipasCampeonato";

const CORES = ["#1B8A4E", "#2563EB", "#DC2626", "#7C3AED", "#D97706", "#0891B2", "#E11D48"];
const FASES = [
  { v: "32avos", l: "32 Avos de Final" },
  { v: "16avos", l: "16 Avos de Final" },
  { v: "oitavas", l: "Oitavos de Final" },
  { v: "quartos", l: "Quartos de Final" },
  { v: "meias", l: "Meias-Finais" },
  { v: "final", l: "Final" },
];
const CRITERIOS_DEFAULT = ["pontos", "saldo", "golos_marcados", "confronto_direto", "cartoes", "sorteio"];
const CRITERIOS_LABEL: Record<string, string> = {
  pontos: "Pontos",
  saldo: "Saldo de golos",
  golos_marcados: "Golos marcados",
  confronto_direto: "Confronto direto",
  cartoes: "Menor número de cartões",
  sorteio: "Sorteio",
};

type Tipo = "liga_corrida" | "grupos_eliminatorias" | "eliminatoria_direta";

interface Props { onClose: () => void; }

const Stepper = ({ step, total }: { step: number; total: number }) => (
  <div className="flex items-center gap-1 mb-4">
    {Array.from({ length: total }).map((_, i) => (
      <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-muted"}`} />
    ))}
  </div>
);

const CampeonatoWizard = ({ onClose }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const create = useCreateCampeonato();
  const createGrupos = useCreateGrupos();

  const [step, setStep] = useState(0);
  // P1
  const [nome, setNome] = useState("");
  const [bairro, setBairro] = useState("");
  const [epoca, setEpoca] = useState(String(new Date().getFullYear()));
  const [descricao, setDescricao] = useState("");
  const [logotipoUrl, setLogotipoUrl] = useState("");
  const [corPrimaria, setCorPrimaria] = useState("#1B8A4E");
  const [corSecundaria, setCorSecundaria] = useState("#FFD700");
  // P2
  const [tipo, setTipo] = useState<Tipo>("liga_corrida");
  // P3
  const [numEquipas, setNumEquipas] = useState(8);
  const [equipasSeleccionadas, setEquipasSeleccionadas] = useState<string[]>([]);
  const [buscaEquipa, setBuscaEquipa] = useState("");
  // P4 (grupos)
  const [numGrupos, setNumGrupos] = useState(2);
  const [equipasPorGrupo, setEquipasPorGrupo] = useState(4);
  const [qualificadosPorGrupo, setQualificadosPorGrupo] = useState(2);
  // P5 (eliminatórias)
  const [faseInicial, setFaseInicial] = useState("quartos");
  const [desempate, setDesempate] = useState("penaltis");
  // P6
  const [criterios, setCriterios] = useState<string[]>(CRITERIOS_DEFAULT);
  // P7
  const [idaEVolta, setIdaEVolta] = useState(true);
  const [gerarCalendario, setGerarCalendario] = useState<"auto" | "manual">("auto");

  const { data: todasEquipas = [] } = useEquipasGlobais();
  const inscrever = useInscreverEquipas();
  const equipasDisponiveis = useMemo(
    () => (todasEquipas as any[]).filter((e) => e.nome?.toLowerCase().includes(buscaEquipa.toLowerCase())),
    [todasEquipas, buscaEquipa]
  );

  const totalSteps = 8;
  const showGruposStep = tipo === "grupos_eliminatorias";
  const showElimStep = tipo !== "liga_corrida";

  const next = () => {
    // skip irrelevant steps
    let s = step + 1;
    if (s === 3 && !showGruposStep) s++;
    if (s === 4 && !showElimStep) s++;
    setStep(Math.min(s, totalSteps - 1));
  };
  const prev = () => {
    let s = step - 1;
    if (s === 4 && !showElimStep) s--;
    if (s === 3 && !showGruposStep) s--;
    setStep(Math.max(s, 0));
  };

  const validateStep = (): string | null => {
    if (step === 0) {
      if (!nome.trim()) return "Indique o nome do campeonato";
      if (!bairro.trim()) return "Indique o bairro";
    }
    if (step === 2) {
      if (numEquipas < 2) return "Mínimo de 2 equipas";
    }
    if (step === 3 && showGruposStep) {
      if (numGrupos < 1) return "Pelo menos 1 grupo";
      if (numGrupos * equipasPorGrupo !== numEquipas)
        return `Grupos × equipas por grupo (${numGrupos * equipasPorGrupo}) deve igualar total de equipas (${numEquipas})`;
      if (qualificadosPorGrupo < 1 || qualificadosPorGrupo > equipasPorGrupo)
        return "Qualificados por grupo inválido";
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep();
    if (err) { toast({ title: err, variant: "destructive" }); return; }
    if (step === totalSteps - 1) return handleSubmit();
    next();
  };

  const handleSubmit = async () => {
    try {
      const payload: any = {
        nome, bairro, epoca, estado: "ativo",
        descricao: descricao || null,
        cor_primaria: corPrimaria,
        cor_secundaria: corSecundaria,
        logotipo_url: logotipoUrl || null,
        tipo_competicao: tipo,
        num_equipas: numEquipas,
        ida_e_volta: idaEVolta,
        criterios_desempate: criterios,
        desempate_eliminatoria: desempate,
        created_by: user?.id,
      };
      if (showGruposStep) {
        payload.num_grupos = numGrupos;
        payload.equipas_por_grupo = equipasPorGrupo;
        payload.qualificados_por_grupo = qualificadosPorGrupo;
      }
      if (showElimStep) payload.fase_inicial_eliminatoria = faseInicial;


      const camp = await create.mutateAsync(payload);

      if (showGruposStep && camp?.id) {
        const rows = Array.from({ length: numGrupos }).map((_, i) => ({
          campeonato_id: camp.id,
          nome: `Grupo ${String.fromCharCode(65 + i)}`,
          ordem: i,
        }));
        await createGrupos.mutateAsync(rows);
      }
      if (camp?.id && equipasSeleccionadas.length > 0) {
        await inscrever.mutateAsync({ campeonato_id: camp.id, equipa_ids: equipasSeleccionadas });
      }
      toast({ title: "Campeonato criado!", description: equipasSeleccionadas.length ? `${equipasSeleccionadas.length} equipas inscritas.` : "Inscreva as equipas no separador Participantes." });
      onClose();
    } catch (e: any) {
      toast({ title: "Erro", description: e.message, variant: "destructive" });
    }
  };

  const moveCriterio = (idx: number, dir: -1 | 1) => {
    const arr = [...criterios];
    const j = idx + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[idx], arr[j]] = [arr[j], arr[idx]];
    setCriterios(arr);
  };

  const stepTitle = [
    "Informações gerais",
    "Formato da competição",
    "Equipas participantes",
    "Grupos",
    "Eliminatórias",
    "Critérios de desempate",
    "Calendário",
    "Resumo",
  ][step];

  return (
    <div className="space-y-4">
      <Stepper step={step} total={totalSteps} />
      <div className="text-sm font-medium text-muted-foreground">Passo {step + 1} de {totalSteps}</div>
      <h3 className="font-heading text-lg">{stepTitle}</h3>

      <div className="max-h-[55vh] overflow-y-auto pr-1 space-y-3">
        {step === 0 && (
          <>
            <div className="flex items-start gap-4">
              <div>
                <Label className="text-xs">Logo</Label>
                <ImageUpload currentUrl={logotipoUrl} folder="campeonatos/logos" onUploaded={setLogotipoUrl} onRemoved={() => setLogotipoUrl("")} label="Logo" className="mt-1" />
              </div>
              <div className="flex-1 space-y-3">
                <div><Label>Nome</Label><Input value={nome} onChange={e => setNome(e.target.value)} className="mt-1" /></div>
                <div><Label>Bairro</Label><Input value={bairro} onChange={e => setBairro(e.target.value)} className="mt-1" /></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Época</Label><Input value={epoca} onChange={e => setEpoca(e.target.value)} className="mt-1" /></div>
            </div>
            <div><Label>Descrição</Label><Textarea value={descricao} onChange={e => setDescricao(e.target.value)} className="mt-1" rows={3} /></div>
            <div>
              <Label>Cor Principal</Label>
              <div className="mt-1 flex gap-2">
                {CORES.map(c => (
                  <button key={c} type="button" className={`h-8 w-8 rounded-full border-2 ${corPrimaria === c ? "border-foreground scale-110" : "border-transparent"}`} style={{ backgroundColor: c }} onClick={() => setCorPrimaria(c)} />
                ))}
              </div>
            </div>
          </>
        )}

        {step === 1 && (
          <RadioGroup value={tipo} onValueChange={v => setTipo(v as Tipo)} className="space-y-2">
            {[
              { v: "liga_corrida", l: "Liga Corrida", d: "Todos contra todos" },
              { v: "grupos_eliminatorias", l: "Fase de Grupos + Eliminatórias", d: "Grupos seguidos de eliminatória" },
              { v: "eliminatoria_direta", l: "Eliminatória Direta", d: "Mata-mata desde o início" },
            ].map(o => (
              <label key={o.v} className="flex items-start gap-3 p-3 rounded-lg border cursor-pointer hover:bg-accent">
                <RadioGroupItem value={o.v} className="mt-1" />
                <div>
                  <div className="font-medium">{o.l}</div>
                  <div className="text-sm text-muted-foreground">{o.d}</div>
                </div>
              </label>
            ))}
          </RadioGroup>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <Label>Número total de equipas desta edição</Label>
              <Input type="number" min={2} value={numEquipas} onChange={e => setNumEquipas(parseInt(e.target.value) || 0)} className="mt-1" />
            </div>
            <div>
              <div className="flex items-center justify-between gap-2">
                <Label>Equipas do sistema ({equipasSeleccionadas.length}/{numEquipas} selecionadas)</Label>
                <EquipaDialog trigger={<Button type="button" variant="outline" size="sm">Nova equipa</Button>} />
              </div>
              <Input
                value={buscaEquipa}
                onChange={e => setBuscaEquipa(e.target.value)}
                placeholder="Pesquisar equipas..."
                className="mt-2"
              />
              <div className="mt-2 max-h-56 space-y-1 overflow-y-auto rounded-lg border border-border p-2">
                {equipasDisponiveis.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    Nenhuma equipa encontrada. Crie equipas no sistema para as inscrever nesta edição.
                  </p>
                ) : equipasDisponiveis.map((e: any) => {
                  const checked = equipasSeleccionadas.includes(e.id);
                  return (
                    <button
                      type="button"
                      key={e.id}
                      onClick={() => setEquipasSeleccionadas(prev => checked ? prev.filter(x => x !== e.id) : [...prev, e.id])}
                      className={`flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors ${checked ? "bg-primary/10 text-foreground" : "hover:bg-muted"}`}
                    >
                      <span className={`h-4 w-4 shrink-0 rounded border ${checked ? "border-primary bg-primary" : "border-border"}`} />
                      <span className="truncate font-medium">{e.nome}</span>
                      <span className="ml-auto truncate text-xs text-muted-foreground">{e.bairro}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                As equipas pertencem ao sistema e podem participar em várias edições. Pode inscrever ou remover equipas depois, no separador Participantes.
              </p>
            </div>
          </div>
        )}

        {step === 3 && showGruposStep && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Número de grupos</Label><Input type="number" min={1} value={numGrupos} onChange={e => setNumGrupos(parseInt(e.target.value) || 0)} className="mt-1" /></div>
              <div><Label>Equipas por grupo</Label><Input type="number" min={2} value={equipasPorGrupo} onChange={e => setEquipasPorGrupo(parseInt(e.target.value) || 0)} className="mt-1" /></div>
            </div>
            <div><Label>Qualificados por grupo</Label><Input type="number" min={1} max={equipasPorGrupo} value={qualificadosPorGrupo} onChange={e => setQualificadosPorGrupo(parseInt(e.target.value) || 0)} className="mt-1" /></div>
            <div className="text-sm text-muted-foreground">
              Total: {numGrupos * equipasPorGrupo} equipas (alvo: {numEquipas})
            </div>
          </div>
        )}

        {step === 4 && showElimStep && (
          <div className="space-y-3">
            <div>
              <Label>Fase inicial das eliminatórias</Label>
              <Select value={faseInicial} onValueChange={setFaseInicial}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{FASES.map(f => <SelectItem key={f.v} value={f.v}>{f.l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Em caso de empate</Label>
              <Select value={desempate} onValueChange={setDesempate}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="penaltis">Penáltis</SelectItem>
                  <SelectItem value="prolongamento_penaltis">Prolongamento + Penáltis</SelectItem>
                  <SelectItem value="repeticao">Repetição do jogo</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Ordene os critérios (do mais ao menos importante)</p>
            {criterios.map((c, i) => (
              <div key={c} className="flex items-center justify-between p-2 rounded border">
                <span>{i + 1}. {CRITERIOS_LABEL[c]}</span>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => moveCriterio(i, -1)} disabled={i === 0}>↑</Button>
                  <Button size="sm" variant="ghost" onClick={() => moveCriterio(i, 1)} disabled={i === criterios.length - 1}>↓</Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {step === 6 && (
          <div className="space-y-3">
            <label className="flex items-center gap-2">
              <Checkbox checked={idaEVolta} onCheckedChange={v => setIdaEVolta(!!v)} />
              <span>Ida e volta (cada confronto disputado duas vezes)</span>
            </label>
            <div>
              <Label>Como criar o calendário</Label>
              <RadioGroup value={gerarCalendario} onValueChange={v => setGerarCalendario(v as any)} className="mt-2 space-y-2">
                <label className="flex items-center gap-2 p-2 rounded border cursor-pointer">
                  <RadioGroupItem value="auto" /> <span>Gerar automaticamente após inscrever as equipas</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded border cursor-pointer">
                  <RadioGroupItem value="manual" /> <span>Criar manualmente</span>
                </label>
              </RadioGroup>
            </div>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-2 text-sm">
            <div><b>Nome:</b> {nome}</div>
            <div><b>Bairro:</b> {bairro} · <b>Época:</b> {epoca}</div>
            <div><b>Formato:</b> {tipo === "liga_corrida" ? "Liga Corrida" : tipo === "grupos_eliminatorias" ? "Grupos + Eliminatórias" : "Eliminatória Direta"}</div>
            <div><b>Equipas:</b> {numEquipas}</div>
            {showGruposStep && <div><b>Grupos:</b> {numGrupos} × {equipasPorGrupo} ({qualificadosPorGrupo} qualificados por grupo)</div>}
            {showElimStep && <div><b>Fase inicial:</b> {FASES.find(f => f.v === faseInicial)?.l} · <b>Desempate:</b> {desempate}</div>}
            <div><b>Ida e volta:</b> {idaEVolta ? "Sim" : "Não"}</div>
            <div><b>Calendário:</b> {gerarCalendario === "auto" ? "Automático" : "Manual"}</div>
            <div><b>Critérios:</b> {criterios.map(c => CRITERIOS_LABEL[c]).join(" → ")}</div>
          </div>
        )}
      </div>

      <div className="flex justify-between pt-2 border-t">
        <Button variant="ghost" onClick={prev} disabled={step === 0}><ChevronLeft className="h-4 w-4" /> Anterior</Button>
        <Button onClick={handleNext} disabled={create.isPending}>
          {step === totalSteps - 1 ? (<><Check className="h-4 w-4" /> Criar campeonato</>) : (<>Próximo <ChevronRight className="h-4 w-4" /></>)}
        </Button>
      </div>
    </div>
  );
};

export const CampeonatoWizardDialog = ({ trigger }: { trigger?: React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button size="sm" className="gap-2"><Plus className="h-4 w-4" /> Novo Campeonato</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle className="font-heading">Novo Campeonato</DialogTitle></DialogHeader>
        {open && <CampeonatoWizard onClose={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
};

export default CampeonatoWizard;
