export interface Championship {
  id: string;
  name: string;
  bairro: string;
  epoca: string;
  estado: "ativo" | "inativo";
  delegadoId?: string;
  delegadoNome?: string;
  corPrimaria: string;
  corSecundaria: string;
  totalEquipas: number;
  totalJogos: number;
}

export interface Team {
  id: string;
  nome: string;
  bairro: string;
  campeonatoId: string;
  pontos: number;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golosMarcados: number;
  golosSofridos: number;
  saldoGolos: number;
}

export interface Player {
  id: string;
  nome: string;
  numero: number;
  posicao: string;
  golosMarcados: number;
  equipaId: string;
  equipaNome: string;
}

export interface Match {
  id: string;
  equipaCasaId: string;
  equipaCasaNome: string;
  equipaForaId: string;
  equipaForaNome: string;
  data: string;
  jornada: number;
  resultadoCasa?: number;
  resultadoFora?: number;
  status: "pendente" | "finalizado";
  campeonatoId: string;
}

export const mockChampionships: Championship[] = [
  { id: "1", name: "Liga Sambizanga 2025", bairro: "Sambizanga", epoca: "2025", estado: "ativo", delegadoNome: "Carlos Mendes", corPrimaria: "#1B8A4E", corSecundaria: "#FFD700", totalEquipas: 8, totalJogos: 28 },
  { id: "2", name: "Torneio Cazenga", bairro: "Cazenga", epoca: "2025", estado: "ativo", delegadoNome: "João Silva", corPrimaria: "#2563EB", corSecundaria: "#FFFFFF", totalEquipas: 6, totalJogos: 15 },
  { id: "3", name: "Copa Rangel", bairro: "Rangel", epoca: "2025", estado: "inativo", delegadoNome: "Maria Santos", corPrimaria: "#DC2626", corSecundaria: "#000000", totalEquipas: 10, totalJogos: 45 },
  { id: "4", name: "Super Liga Maianga", bairro: "Maianga", epoca: "2025", estado: "ativo", delegadoNome: "Pedro Costa", corPrimaria: "#7C3AED", corSecundaria: "#F59E0B", totalEquipas: 8, totalJogos: 20 },
];

export const mockTeams: Team[] = [
  { id: "1", nome: "Dragões do Sambizanga", bairro: "Sambizanga", campeonatoId: "1", pontos: 21, jogos: 9, vitorias: 7, empates: 0, derrotas: 2, golosMarcados: 18, golosSofridos: 8, saldoGolos: 10 },
  { id: "2", nome: "Estrelas da Noite", bairro: "Sambizanga", campeonatoId: "1", pontos: 19, jogos: 9, vitorias: 6, empates: 1, derrotas: 2, golosMarcados: 15, golosSofridos: 7, saldoGolos: 8 },
  { id: "3", nome: "Leões do Bairro", bairro: "Sambizanga", campeonatoId: "1", pontos: 16, jogos: 9, vitorias: 5, empates: 1, derrotas: 3, golosMarcados: 14, golosSofridos: 10, saldoGolos: 4 },
  { id: "4", nome: "FC Juventude", bairro: "Sambizanga", campeonatoId: "1", pontos: 14, jogos: 9, vitorias: 4, empates: 2, derrotas: 3, golosMarcados: 12, golosSofridos: 9, saldoGolos: 3 },
  { id: "5", nome: "Unidos do Samba", bairro: "Sambizanga", campeonatoId: "1", pontos: 12, jogos: 9, vitorias: 3, empates: 3, derrotas: 3, golosMarcados: 11, golosSofridos: 11, saldoGolos: 0 },
  { id: "6", nome: "Atlético Bairro", bairro: "Sambizanga", campeonatoId: "1", pontos: 10, jogos: 9, vitorias: 3, empates: 1, derrotas: 5, golosMarcados: 9, golosSofridos: 13, saldoGolos: -4 },
  { id: "7", nome: "Sporting Rua", bairro: "Sambizanga", campeonatoId: "1", pontos: 7, jogos: 9, vitorias: 2, empates: 1, derrotas: 6, golosMarcados: 8, golosSofridos: 16, saldoGolos: -8 },
  { id: "8", nome: "Real Sambizanga", bairro: "Sambizanga", campeonatoId: "1", pontos: 5, jogos: 9, vitorias: 1, empates: 2, derrotas: 6, golosMarcados: 5, golosSofridos: 18, saldoGolos: -13 },
];

export const mockMatches: Match[] = [
  { id: "1", equipaCasaId: "1", equipaCasaNome: "Dragões do Sambizanga", equipaForaId: "2", equipaForaNome: "Estrelas da Noite", data: "2025-05-10", jornada: 10, status: "pendente", campeonatoId: "1" },
  { id: "2", equipaCasaId: "3", equipaCasaNome: "Leões do Bairro", equipaForaId: "4", equipaForaNome: "FC Juventude", data: "2025-05-10", jornada: 10, status: "pendente", campeonatoId: "1" },
  { id: "3", equipaCasaId: "1", equipaCasaNome: "Dragões do Sambizanga", equipaForaId: "3", equipaForaNome: "Leões do Bairro", data: "2025-05-03", jornada: 9, resultadoCasa: 2, resultadoFora: 1, status: "finalizado", campeonatoId: "1" },
  { id: "4", equipaCasaId: "2", equipaCasaNome: "Estrelas da Noite", equipaForaId: "5", equipaForaNome: "Unidos do Samba", data: "2025-05-03", jornada: 9, resultadoCasa: 3, resultadoFora: 0, status: "finalizado", campeonatoId: "1" },
  { id: "5", equipaCasaId: "4", equipaCasaNome: "FC Juventude", equipaForaId: "6", equipaForaNome: "Atlético Bairro", data: "2025-04-26", jornada: 8, resultadoCasa: 1, resultadoFora: 1, status: "finalizado", campeonatoId: "1" },
  { id: "6", equipaCasaId: "7", equipaCasaNome: "Sporting Rua", equipaForaId: "8", equipaForaNome: "Real Sambizanga", data: "2025-04-26", jornada: 8, resultadoCasa: 2, resultadoFora: 0, status: "finalizado", campeonatoId: "1" },
];

export const mockPlayers: Player[] = [
  { id: "1", nome: "Manuel Francisco", numero: 10, posicao: "Avançado", golosMarcados: 8, equipaId: "1", equipaNome: "Dragões do Sambizanga" },
  { id: "2", nome: "André Luís", numero: 9, posicao: "Avançado", golosMarcados: 6, equipaId: "2", equipaNome: "Estrelas da Noite" },
  { id: "3", nome: "Paulo Miguel", numero: 7, posicao: "Médio", golosMarcados: 5, equipaId: "1", equipaNome: "Dragões do Sambizanga" },
  { id: "4", nome: "José António", numero: 11, posicao: "Avançado", golosMarcados: 5, equipaId: "3", equipaNome: "Leões do Bairro" },
  { id: "5", nome: "Ricardo Sousa", numero: 8, posicao: "Médio", golosMarcados: 4, equipaId: "4", equipaNome: "FC Juventude" },
];
