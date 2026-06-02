# LIGA BAIRRO — Suporte a múltiplos formatos de competição

Transformação estrutural para suportar **Liga Corrida**, **Fase de Grupos + Eliminatórias** e **Eliminatória Direta**, com assistente de criação, grupos, bracket visual, geração automática de confrontos e bloqueios de integridade.

Devido à dimensão do trabalho, proponho dividir em **4 entregas sequenciais**. Cada entrega é funcional por si só e termina com a app utilizável.

---

## Entrega 1 — Fundação de dados e assistente de criação

**Migração SQL**
- `campeonatos`: novos campos `tipo_competicao` (`liga_corrida` | `grupos_eliminatorias` | `eliminatoria_direta`), `descricao`, `num_equipas`, `num_grupos`, `equipas_por_grupo`, `qualificados_por_grupo`, `fase_inicial_eliminatoria`, `desempate_eliminatoria` (`penaltis` | `prolongamento_penaltis` | `repeticao`), `criterios_desempate` (jsonb com ordem), `ida_e_volta` (bool).
- Nova tabela `grupos` (`id`, `campeonato_id`, `nome`, `ordem`) com GRANT + RLS (admin/delegado manage, anyone view).
- `equipas`: novo campo `grupo_id` (nullable).
- `jogos`: novos campos `fase_jogo` (text nullable: `grupos`, `32avos`, `16avos`, `oitavas`, `quartos`, `semis`, `3lugar`, `final`), `hora` (time), `campo` (text), `bracket_slot` (int para posicionar no bracket), `penaltis_casa`, `penaltis_fora`.
- Constraint trigger: bloquear UPDATE de `tipo_competicao`, `num_grupos`, `qualificados_por_grupo`, `fase_inicial_eliminatoria` se já existir jogo no campeonato.
- Trigger: equipa não pode jogar contra ela própria.

**Frontend**
- Novo `CampeonatoWizard.tsx` com 8 passos (substitui `CampeonatoForm` na criação; edição continua simples).
- Validações por passo (soma de equipas por grupo === total, etc.).
- Hook `useGrupos(campeonatoId)`.

---

## Entrega 2 — Geração de calendário por formato

**Util `generateCalendar.ts` estendido**
- `generateLigaCorrida(teams, idaEVolta)` — já existe, ajustar para receber flag.
- `generateGrupos(grupos: Record<groupId, teamIds[]>, idaEVolta)` — round-robin por grupo.
- `generateEliminatoria(teams, faseInicial)` — emparelhamento (seed simples ou aleatório) preenchendo `fase_jogo` e `bracket_slot`.
- `generateConfrontosPosGrupos(classificacaoPorGrupo, faseInicial)` — cruzamentos 1ºA×2ºB, etc.

**UI**
- Botão "Gerar Calendário Automático" em `ChampionshipDetail` chama o gerador correto conforme `tipo_competicao`.
- Após fim da fase de grupos: botão "Gerar eliminatórias" com preview editável dos confrontos antes de confirmar.
- Criação manual de jogo: novo dialog com campos data/hora/campo/jornada/grupo/fase.
- Edição de calendário: permitir trocar equipas, datas, horários, campo enquanto jogo está `pendente`. Bloquear após `finalizado` (exceto resultado/disciplinar).

---

## Entrega 3 — Classificação por grupo e Bracket

**Classificação**
- Página `Classificacao` agrupa por `grupo` quando `tipo_competicao = grupos_eliminatorias`.
- Critérios de desempate aplicados conforme `criterios_desempate` do campeonato (pontos, saldo, GM, confronto direto, cartões).
- Destaque visual nas equipas qualificadas (top N por grupo).

**Bracket**
- Nova página `/liga/:id/bracket` (`Bracket.tsx`).
- Componente visual estilo torneio: colunas por fase, linhas conectoras, cards com equipas e resultado.
- Atualização automática: ao finalizar um jogo eliminatório, vencedor preenche próximo `bracket_slot`.
- RPC `avancar_vencedor_bracket(jogo_id)` chamada após `registar_resultado_jogo` quando jogo é eliminatório.

---

## Entrega 4 — Dashboard, área pública e polimento

**Dashboard (Admin/Delegado)**
- Cards: formato, nº equipas, nº grupos, qualificados, fase atual, jogos da fase, próximos jogos, últimos resultados.

**Área pública (sem login)**
- Garantir links visíveis em `ChampionshipDetail`: Grupos, Classificação, Jogos, Resultados, Artilharia, Disciplina, Bracket, Estatísticas.

**Delegado**
- Login: redirect automático para `/liga/:delegadoCampeonatoId` (já parcial — confirmar e completar).
- Bloquear ações fora do scope (já parcial).

**Penáltis/Prolongamento**
- `RegistarResultadoDialog`: quando jogo é eliminatório e empate, mostrar campos `penaltis_casa`/`penaltis_fora` ou marcar "repetir jogo".

---

## Notas técnicas

- Triggers garantem integridade no backend; UI apenas espelha as restrições.
- Bracket usa `bracket_slot` numerado para posicionar visualmente sem ambiguidade.
- Eliminatória direta com nº de equipas não-potência-de-2: usar byes na primeira fase.
- Critérios de desempate ficam em jsonb para serem reordenáveis pelo admin sem migração.

---

## Confirmação necessária

Quer que avance já com a **Entrega 1** (migração + wizard)? Ou prefere ajustar algo no plano antes — por exemplo, ordem das entregas, juntar/dividir, ou começar pelo bracket?
