import { describe, expect, it } from "vitest";
import { obterPlantelPublico } from "./publicRoster";

describe("obterPlantelPublico", () => {
  it("mostra apenas jogadores ligados a inscrições válidas da edição", () => {
    const inscricoes = [
      { equipa_id: "equipa-1", jogador: { id: "jogador-inscrito", nome: "Jogador Inscrito" } },
      { equipa_id: "equipa-1", jogador: null },
    ];

    expect(obterPlantelPublico(inscricoes)).toEqual([
      { id: "jogador-inscrito", nome: "Jogador Inscrito", equipa_id: "equipa-1" },
    ]);
  });
});