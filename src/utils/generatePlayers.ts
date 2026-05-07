const NOMES_PROPRIOS = [
  "Adilson", "Kelvin", "Edson", "Wilker", "Hélder", "Nilton", "Gelson", "Kiala",
  "Dálcio", "Neusa", "Tchizé", "Kimuanas", "Juelson", "Silvano", "Manguxi",
  "Jacinto", "Lukeni", "Ndalu", "Kialunda", "Makiesse", "Yanick", "Djeison",
  "Sérgio", "Emanuel", "Luvumbu", "Mabululu", "Zito", "Show", "Depú", "Ary",
  "Danilson", "Gilberto", "Nandinho", "Bastos", "Mbemba", "Kandjafa", "Pedro",
  "Wilson", "Estrela", "Herédia", "Miloy", "Capita", "Paizinho", "Cabungula",
  "Geraldo", "Buatu", "Márcio", "Toy", "Joaquim", "Samuel"
];

const APELIDOS = [
  "da Silva", "dos Santos", "Mangueira", "Domingos", "Fernandes", "Lopes",
  "Rodrigues", "Miguel", "Pedro", "João", "André", "Calado", "Cambuta",
  "Macaia", "Bumba", "Ndozi", "Kassongo", "Muanda", "Kiala", "Panzo",
  "Dala", "Massunguna", "Bunga", "Quissanga", "Capita", "Diogo", "Wanga",
  "Mulemba", "Kizua", "Mavinga", "Cossa", "Ngola", "Nzinga", "Kambuenha"
];

const POSICOES: { posicao: string; min: number; max: number }[] = [
  { posicao: "Guarda-redes", min: 1, max: 2 },
  { posicao: "Defesa", min: 3, max: 5 },
  { posicao: "Médio", min: 3, max: 5 },
  { posicao: "Avançado", min: 2, max: 4 },
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export interface GeneratedPlayer {
  nome: string;
  numero: number;
  posicao: string;
  is_capitao: boolean;
}

export function generatePlayers(count?: number): GeneratedPlayer[] {
  const total = count ?? randInt(12, 15);
  const players: GeneratedPlayer[] = [];
  const usedNumbers = new Set<number>();
  const usedNames = new Set<string>();

  // Distribute positions
  const distribution: string[] = [];
  for (const p of POSICOES) {
    const qty = Math.min(p.max, Math.max(p.min, Math.round(total * (p.posicao === "Guarda-redes" ? 0.13 : p.posicao === "Defesa" ? 0.3 : p.posicao === "Médio" ? 0.3 : 0.27))));
    for (let i = 0; i < qty; i++) distribution.push(p.posicao);
  }
  while (distribution.length < total) distribution.push(POSICOES[randInt(1, 3)].posicao);
  while (distribution.length > total) distribution.pop();

  const shuffledPositions = shuffle(distribution);
  const shuffledNomes = shuffle(NOMES_PROPRIOS);
  const shuffledApelidos = shuffle(APELIDOS);

  for (let i = 0; i < total; i++) {
    let nome: string;
    do {
      const n = shuffledNomes[i % shuffledNomes.length];
      const a = shuffledApelidos[(i + randInt(0, 10)) % shuffledApelidos.length];
      nome = `${n} ${a}`;
    } while (usedNames.has(nome));
    usedNames.add(nome);

    let numero: number;
    do { numero = randInt(1, 99); } while (usedNumbers.has(numero));
    usedNumbers.add(numero);

    players.push({
      nome,
      numero,
      posicao: shuffledPositions[i],
      is_capitao: false,
    });
  }

  // Pick a captain (not GR)
  const outfield = players.filter(p => p.posicao !== "Guarda-redes");
  if (outfield.length > 0) outfield[0].is_capitao = true;

  return players;
}
