import { describe, it, expect } from "vitest";
import { parseCsv, validarEquipas, validarJogadores } from "./csvImport";

const equipas = [{ id: "e1", nome: "Kassequel FC" }, { id: "e2", nome: "Sambizanga United" }];

describe("parseCsv", () => {
  it("deteta ponto e vírgula e respeita aspas", () => {
    expect(parseCsv('nome;bairro\n"Real; FC";Cazenga\n')).toEqual([["nome", "bairro"], ["Real; FC", "Cazenga"]]);
  });
});

describe("validarEquipas", () => {
  it("exige nome e bairro", () => {
    const { linhas } = validarEquipas("nome,bairro\nSem Bairro,\n", []);
    expect(linhas[0].estado).toBe("erro");
    expect(linhas[0].erros).toContain("Bairro em falta");
  });
  it("marca equipa já existente (ignora acentos e maiúsculas)", () => {
    const { linhas } = validarEquipas("nome,bairro\nkassequel fc,Kassequel\n", equipas);
    expect(linhas[0].estado).toBe("existente");
    expect(linhas[0].existenteId).toBe("e1");
  });
  it("rejeita nome repetido no ficheiro", () => {
    const { linhas } = validarEquipas("nome,bairro\nNova,A\nNOVA,B\n", []);
    expect(linhas[1].estado).toBe("erro");
  });
  it("rejeita cor fora do formato #RRGGBB", () => {
    const { linhas } = validarEquipas("nome,bairro,cor_primaria\nNova,A,verde\n", []);
    expect(linhas[0].estado).toBe("erro");
  });
  it("rejeita ficheiro sem coluna bairro", () => {
    expect(validarEquipas("nome\nNova\n", []).erroGeral).toBeTruthy();
  });
});

describe("validarJogadores", () => {
  it("aceita números de 0 a 999, incluindo 00 e um dígito", () => {
    const { linhas } = validarJogadores("equipa;nome;numero\nKassequel FC;A;00\nKassequel FC;B;7\nKassequel FC;C;999\n", equipas, []);
    expect(linhas.map((l) => l.dados.numero)).toEqual([0, 7, 999]);
    expect(linhas.every((l) => l.estado === "valida")).toBe(true);
  });
  it("rejeita número 1000", () => {
    const { linhas } = validarJogadores("equipa;nome;numero\nKassequel FC;A;1000\n", equipas, []);
    expect(linhas[0].estado).toBe("erro");
  });
  it("rejeita número já ocupado na equipa", () => {
    const { linhas } = validarJogadores("equipa;nome;numero\nKassequel FC;A;10\n", equipas, [{ equipa_id: "e1", numero: 10 }]);
    expect(linhas[0].estado).toBe("erro");
  });
  it("permite o mesmo número em equipas diferentes", () => {
    const { linhas } = validarJogadores("equipa;nome;numero\nKassequel FC;A;10\nSambizanga United;B;10\n", equipas, []);
    expect(linhas.every((l) => l.estado === "valida")).toBe(true);
  });
  it("rejeita número repetido na mesma equipa dentro do ficheiro", () => {
    const { linhas } = validarJogadores("equipa;nome;numero\nKassequel FC;A;10\nKassequel FC;B;10\n", equipas, []);
    expect(linhas[1].estado).toBe("erro");
  });
  it("rejeita equipa desconhecida", () => {
    const { linhas } = validarJogadores("equipa;nome;numero\nInexistente;A;1\n", equipas, []);
    expect(linhas[0].estado).toBe("erro");
  });
  it("só permite um capitão por equipa no ficheiro", () => {
    const { linhas } = validarJogadores("equipa;nome;numero;capitao\nKassequel FC;A;1;sim\nKassequel FC;B;2;sim\n", equipas, []);
    expect(linhas[0].estado).toBe("valida");
    expect(linhas[1].estado).toBe("erro");
  });
  it("converte abreviaturas de posição e usa Médio por omissão", () => {
    const { linhas } = validarJogadores("equipa;nome;numero;posicao\nKassequel FC;A;1;GR\nKassequel FC;B;2;\n", equipas, []);
    expect(linhas.map((l) => l.dados.posicao)).toEqual(["Guarda-redes", "Médio"]);
  });
  it("com equipa fixa não exige coluna equipa", () => {
    const { linhas, erroGeral } = validarJogadores("nome;numero\nA;5\n", equipas, [], "e2");
    expect(erroGeral).toBeUndefined();
    expect(linhas[0].dados.equipa_id).toBe("e2");
  });
});
