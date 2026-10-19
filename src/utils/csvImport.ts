/**
 * Importação em lote por CSV (equipas e jogadores).
 * Funções puras: leitura do ficheiro, normalização de cabeçalhos e validação
 * linha a linha antes de gravar.
 */

export type EstadoLinha = "valida" | "erro" | "existente";

export interface LinhaValidada<T> {
  linha: number; // número da linha no ficheiro (1 = cabeçalho)
  dados: T;
  estado: EstadoLinha;
  erros: string[];
  avisos: string[];
  /** id de um registo existente (quando estado = "existente"). */
  existenteId?: string;
}

export const normalizar = (s: unknown): string =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

const chave = (s: string) => normalizar(s).replace(/[^a-z0-9]/g, "");

/** Lê texto CSV (separador "," ou ";" detetado automaticamente, aspas suportadas). */
export const parseCsv = (texto: string): string[][] => {
  const t = texto.replace(/^\uFEFF/, "");
  const primeira = t.split(/\r?\n/)[0] ?? "";
  const sep = (primeira.match(/;/g)?.length ?? 0) > (primeira.match(/,/g)?.length ?? 0) ? ";" : ",";
  const linhas: string[][] = [];
  let campo = "";
  let linha: string[] = [];
  let aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '"') {
        if (t[i + 1] === '"') { campo += '"'; i++; }
        else aspas = false;
      } else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) { linha.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      linha.push(campo); campo = "";
      linhas.push(linha); linha = [];
    } else campo += c;
  }
  if (campo !== "" || linha.length) { linha.push(campo); linhas.push(linha); }
  return linhas.filter((l) => l.some((v) => v.trim() !== ""));
};

/** Converte linhas em objetos usando o cabeçalho e um mapa de sinónimos. */
const paraObjetos = (linhas: string[][], sinonimos: Record<string, string[]>) => {
  const [cab = [], ...resto] = linhas;
  const idx: Record<string, number> = {};
  cab.forEach((h, i) => {
    const k = chave(h);
    for (const [campo, alias] of Object.entries(sinonimos)) {
      if (idx[campo] === undefined && alias.some((a) => chave(a) === k)) idx[campo] = i;
    }
  });
  const objetos = resto.map((l) => {
    const o: Record<string, string> = {};
    for (const campo of Object.keys(sinonimos)) o[campo] = idx[campo] !== undefined ? (l[idx[campo]] ?? "").trim() : "";
    return o;
  });
  return { objetos, colunas: Object.keys(idx) };
};

// ---------------- EQUIPAS ----------------

export interface EquipaCsv {
  nome: string;
  bairro: string;
  municipio: string | null;
  provincia: string | null;
  ano_fundacao: number | null;
  presidente: string | null;
  treinador: string | null;
  campo: string | null;
  contacto: string | null;
  descricao: string | null;
  cor_primaria: string | null;
  cor_secundaria: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
}

const SIN_EQUIPA: Record<keyof EquipaCsv, string[]> = {
  nome: ["nome", "equipa", "nome da equipa"],
  bairro: ["bairro"],
  municipio: ["municipio", "município"],
  provincia: ["provincia", "província"],
  ano_fundacao: ["ano_fundacao", "fundacao", "ano de fundação", "ano fundação"],
  presidente: ["presidente"],
  treinador: ["treinador"],
  campo: ["campo", "estadio", "estádio"],
  contacto: ["contacto", "telefone", "contato"],
  descricao: ["descricao", "descrição"],
  cor_primaria: ["cor_primaria", "cor primária", "cor principal"],
  cor_secundaria: ["cor_secundaria", "cor secundária"],
  facebook_url: ["facebook_url", "facebook"],
  instagram_url: ["instagram_url", "instagram"],
};

export const MODELO_EQUIPAS_CSV =
  "nome;bairro;municipio;provincia;ano_fundacao;presidente;treinador;campo;contacto;cor_primaria;cor_secundaria;facebook_url;instagram_url\n" +
  "Juventude da Mitcha;Mitcha;Lubango;Huíla;2010;João Manuel;Pedro Afonso;Campo da Mitcha;923000000;#167842;#D9A404;;\n" +
  "Académica do Lobito;Bairro da Luz;Lobito;Benguela;2015;Ana Domingos;Carlos Neto;Campo do Bairro da Luz;924000000;#C72B2B;#171A1D;;\n";

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const URL_OK = /^https?:\/\/\S+$/i;

export const validarEquipas = (
  texto: string,
  existentes: { id: string; nome: string }[],
  anoAtual = new Date().getFullYear(),
): { linhas: LinhaValidada<EquipaCsv>[]; erroGeral?: string } => {
  const brutas = parseCsv(texto);
  if (brutas.length < 2) return { linhas: [], erroGeral: "O ficheiro não tem linhas de dados." };
  const { objetos, colunas } = paraObjetos(brutas, SIN_EQUIPA);
  if (!colunas.includes("nome") || !colunas.includes("bairro"))
    return { linhas: [], erroGeral: "O cabeçalho tem de incluir as colunas \"nome\" e \"bairro\"." };

  const mapaExist = new Map(existentes.map((e) => [normalizar(e.nome), e.id]));
  const vistos = new Map<string, number>();
  const nul = (v: string) => (v ? v : null);

  const linhas = objetos.map((o, i) => {
    const erros: string[] = [];
    const avisos: string[] = [];
    const linha = i + 2;
    if (!o.nome) erros.push("Nome em falta");
    if (!o.bairro) erros.push("Bairro em falta");
    let ano: number | null = null;
    if (o.ano_fundacao) {
      ano = Number(o.ano_fundacao);
      if (!Number.isInteger(ano) || ano < 1900 || ano > anoAtual) { erros.push(`Ano de fundação inválido (1900–${anoAtual})`); ano = null; }
    }
    for (const c of ["cor_primaria", "cor_secundaria"] as const) {
      if (o[c] && !HEX.test(o[c])) erros.push(`${c === "cor_primaria" ? "Cor primária" : "Cor secundária"} deve ser no formato #RRGGBB`);
    }
    for (const c of ["facebook_url", "instagram_url"] as const) {
      if (o[c] && !URL_OK.test(o[c])) erros.push(`${c === "facebook_url" ? "Facebook" : "Instagram"}: link deve começar por http(s)://`);
    }
    if (o.nome.length > 100) erros.push("Nome demasiado longo (máx. 100)");

    const k = normalizar(o.nome);
    if (k && vistos.has(k)) erros.push(`Nome repetido no ficheiro (linha ${vistos.get(k)})`);
    else if (k) vistos.set(k, linha);

    const dados: EquipaCsv = {
      nome: o.nome, bairro: o.bairro,
      municipio: nul(o.municipio), provincia: nul(o.provincia), ano_fundacao: ano,
      presidente: nul(o.presidente), treinador: nul(o.treinador), campo: nul(o.campo),
      contacto: nul(o.contacto), descricao: nul(o.descricao),
      cor_primaria: nul(o.cor_primaria), cor_secundaria: nul(o.cor_secundaria),
      facebook_url: nul(o.facebook_url), instagram_url: nul(o.instagram_url),
    };
    const existenteId = k ? mapaExist.get(k) : undefined;
    let estado: EstadoLinha = erros.length ? "erro" : "valida";
    if (!erros.length && existenteId) {
      estado = "existente";
      avisos.push("Já existe no sistema — não será criada de novo");
    }
    return { linha, dados, estado, erros, avisos, existenteId };
  });
  return { linhas };
};

// ---------------- JOGADORES ----------------

export const POSICOES_VALIDAS = ["Guarda-redes", "Defesa", "Médio", "Avançado"] as const;

const MAPA_POSICAO: Record<string, (typeof POSICOES_VALIDAS)[number]> = {
  gr: "Guarda-redes", "guarda-redes": "Guarda-redes", "guarda redes": "Guarda-redes", guardaredes: "Guarda-redes", goleiro: "Guarda-redes", "keeper": "Guarda-redes",
  d: "Defesa", def: "Defesa", defesa: "Defesa", defensor: "Defesa", "defesa central": "Defesa", lateral: "Defesa",
  m: "Médio", med: "Médio", medio: "Médio", meio: "Médio", "meio-campo": "Médio", "meio campo": "Médio", "medio centro": "Médio",
  a: "Avançado", av: "Avançado", ava: "Avançado", avancado: "Avançado", ponta: "Avançado", "ponta de lanca": "Avançado", atacante: "Avançado", extremo: "Avançado",
};

export const mapearPosicao = (v: string): (typeof POSICOES_VALIDAS)[number] | null => {
  if (!v.trim()) return "Médio";
  return MAPA_POSICAO[normalizar(v)] ?? null;
};

const SIM = new Set(["sim", "s", "x", "1", "true", "yes", "c", "capitao"]);
const NAO = new Set(["", "nao", "n", "0", "false", "no"]);

export interface JogadorCsv {
  equipa_nome: string;
  equipa_id: string | null;
  nome: string;
  numero: number | null;
  posicao: string;
  is_capitao: boolean;
}

const SIN_JOGADOR = {
  equipa: ["equipa", "equipa_nome", "clube", "time"],
  nome: ["nome", "jogador", "nome do jogador"],
  numero: ["numero", "número", "nº", "n", "camisola", "dorsal"],
  posicao: ["posicao", "posição", "pos"],
  capitao: ["capitao", "capitão", "is_capitao"],
};

export const MODELO_JOGADORES_CSV =
  "equipa;nome;numero;posicao;capitao\n" +
  "Juventude da Mitcha;Manuel Bento;1;Guarda-redes;não\n" +
  "Juventude da Mitcha;Domingos Lukeni;10;Médio;sim\n" +
  "Juventude da Mitcha;Adilson Paulo;00;Avançado;não\n";

export const validarJogadores = (
  texto: string,
  equipas: { id: string; nome: string }[],
  existentes: { equipa_id: string; numero: number }[],
  equipaFixaId?: string,
): { linhas: LinhaValidada<JogadorCsv>[]; erroGeral?: string } => {
  const brutas = parseCsv(texto);
  if (brutas.length < 2) return { linhas: [], erroGeral: "O ficheiro não tem linhas de dados." };
  const { objetos, colunas } = paraObjetos(brutas, SIN_JOGADOR);
  const obrig = ["nome", "numero", ...(equipaFixaId ? [] : ["equipa"])];
  const falta = obrig.filter((c) => !colunas.includes(c));
  if (falta.length) return { linhas: [], erroGeral: `O cabeçalho tem de incluir as colunas: ${falta.join(", ")}.` };

  const mapaEquipas = new Map(equipas.map((e) => [normalizar(e.nome), e]));
  const numerosExist = new Set(existentes.map((j) => `${j.equipa_id}:${j.numero}`));
  const numerosFicheiro = new Map<string, number>();
  const capitaes = new Map<string, number>();
  const equipaFixa = equipaFixaId ? equipas.find((e) => e.id === equipaFixaId) : undefined;

  const linhas = objetos.map((o, i) => {
    const erros: string[] = [];
    const avisos: string[] = [];
    const linha = i + 2;

    let equipa = equipaFixa;
    if (!equipaFixa) {
      if (!o.equipa) erros.push("Equipa em falta");
      else {
        equipa = mapaEquipas.get(normalizar(o.equipa));
        if (!equipa) erros.push(`Equipa "${o.equipa}" não encontrada`);
      }
    } else if (o.equipa && normalizar(o.equipa) !== normalizar(equipaFixa.nome)) {
      avisos.push(`Coluna equipa ignorada — será adicionado a ${equipaFixa.nome}`);
    }

    if (!o.nome) erros.push("Nome em falta");
    else if (o.nome.length > 100) erros.push("Nome demasiado longo (máx. 100)");

    let numero: number | null = null;
    if (!o.numero) erros.push("Número em falta");
    else if (!/^\d{1,3}$/.test(o.numero)) erros.push("Número deve ser inteiro entre 0 e 999");
    else numero = Number(o.numero);

    const posicao = mapearPosicao(o.posicao);
    if (!posicao) erros.push(`Posição "${o.posicao}" inválida (use ${POSICOES_VALIDAS.join(", ")})`);

    const cap = normalizar(o.capitao);
    let isCap = false;
    if (SIM.has(cap)) isCap = true;
    else if (!NAO.has(cap)) erros.push(`Capitão "${o.capitao}" inválido (use sim/não)`);

    if (equipa && numero !== null) {
      const k = `${equipa.id}:${numero}`;
      if (numerosExist.has(k)) erros.push(`Nº ${numero} já está ocupado na ${equipa.nome}`);
      else if (numerosFicheiro.has(k)) erros.push(`Nº ${numero} repetido no ficheiro (linha ${numerosFicheiro.get(k)})`);
      else numerosFicheiro.set(k, linha);
    }
    if (equipa && isCap) {
      if (capitaes.has(equipa.id)) erros.push(`Mais de um capitão para ${equipa.nome} (linha ${capitaes.get(equipa.id)})`);
      else { capitaes.set(equipa.id, linha); avisos.push("Será o capitão da equipa"); }
    }

    const dados: JogadorCsv = {
      equipa_nome: equipa?.nome ?? o.equipa,
      equipa_id: equipa?.id ?? null,
      nome: o.nome,
      numero,
      posicao: posicao ?? o.posicao,
      is_capitao: isCap,
    };
    return { linha, dados, estado: (erros.length ? "erro" : "valida") as EstadoLinha, erros, avisos };
  });
  return { linhas };
};

export const descarregarCsv = (nome: string, conteudo: string) => {
  const blob = new Blob(["\uFEFF" + conteudo], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
};
