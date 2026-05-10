## Plano — LIGA BAIRRO: Gestão Profissional por Campeonato

### 1. Base de dados (migração única)

**Novas tabelas:**
- `golos` — `id, jogo_id, jogador_id (nullable p/ autogolo s/ marcador), equipa_id, minuto, tipo ('normal'|'autogolo'|'penalti')`
- `cartoes` — `id, jogo_id, jogador_id, equipa_id, tipo ('amarelo'|'vermelho'), minuto`
- `suspensoes` — `id, jogador_id, campeonato_id, jogos_suspensao, jogos_cumpridos, motivo, ativa, jogo_origem_id`

**Constraints:**
- `equipas`: `UNIQUE(campeonato_id, lower(nome))` (já existe parcial — confirmar)
- `jogadores`: `UNIQUE(equipa_id, numero)` (já existe)
- Trigger em `jogadores`: ao marcar `is_capitao=true`, fazer UPDATE removendo capitão dos outros da mesma equipa.

**Funções/Triggers:**
- `recalcular_artilharia(campeonato_id)` — view materializada ou view simples agregando `golos` por jogador (excluindo autogolos).
- Trigger `apos_inserir_cartao`: se 2 amarelos do mesmo jogador no mesmo jogo → criar 1 vermelho automaticamente; se vermelho direto → criar suspensão de 1 jogo; ao acumular 3 amarelos no campeonato → suspensão automática de 1 jogo.
- Trigger `validar_marcadores`: ao mudar `status='finalizado'`, comparar SUM(golos por equipa) com `resultado_casa/fora`. Se não bater → RAISE.
- Trigger `historico_resultados`: ao UPDATE de `resultado_casa/fora`, gravar antigo automaticamente.
- Trigger `decrementar_suspensao`: ao um jogo do jogador ser finalizado, se tiver suspensão ativa, incrementar `jogos_cumpridos`; quando atingir total → `ativa=false`.

**RLS:** mesmas regras de jogos (admin + delegado do campeonato).

### 2. View pública de artilharia
- View `artilharia` (campeonato_id, jogador_id, nome, equipa, golos) — usada em hook `useArtilharia(campeonatoId)`.

### 3. Frontend — isolamento por campeonato

- Rota `/` redireciona à seleção `/campeonatos` se não houver `campeonatoAtivo`.
- `LigaScope` já existe — estender para bloquear navegação fora se delegado.
- Todas as páginas (Jogos, Equipas, Jogadores, Classificação, Artilharia) leem `campeonatoAtivo.id` e filtram queries.
- Delegado: `useAuth` carrega `delegadoCampeonatoId`; UI desativa botões editar/criar quando `campeonatoAtivo.id !== delegadoCampeonatoId`.

### 4. Resultado de jogo — novo dialog `RegistarResultadoDialog`

Campos obrigatórios:
- Árbitro (select dos `arbitros`) — bloqueia salvar se vazio.
- Resultado casa / fora (números).
- Lista dinâmica "Marcadores": jogador (de qualquer equipa, mostra equipa do jogador) + minuto + checkbox autogolo.
- Lista dinâmica "Cartões": jogador + tipo (amarelo/vermelho) + minuto.

Validação client-side antes de salvar:
- contador de golos por equipa (somando autogolos cruzados) === resultado.
- Toast de erro caso não bata.

Backend (RPC `registar_resultado_jogo`):
- transação: update jogo (status finalizado, resultados, árbitro), apaga e re-insere golos+cartões do jogo, dispara triggers.

### 5. Página de Artilharia
Nova rota `/liga/:id/artilharia` — tabela ordenada por golos desc.

### 6. Página de Histórico Disciplinar
Nova rota `/liga/:id/disciplinar` — lista cartões e suspensões ativas.

### 7. Detalhes públicos do jogo
Novo modal/página exibindo: resultado, marcadores (com badge "AG" para autogolos), cartões (ícones amarelo/vermelho), árbitro.

### 8. Capitão único — frontend
`JogadorForm`: ao marcar capitão, mutation faz UPDATE em massa removendo flag dos outros antes (já é redundante com trigger, mas dá feedback imediato).

### 9. Bloqueio de escalação de suspensos
Ao registar resultado, ao escolher marcador/cartão para um jogador que está suspenso → exibir aviso (não bloqueia o golo, mas alerta). Suspensão impede registar cartão/golo só se necessário; minimamente sinalizamos.

### Arquivos

**Criar:**
- `supabase/migrations/<timestamp>_disciplina_artilharia.sql`
- `src/components/RegistarResultadoDialog.tsx`
- `src/pages/Artilharia.tsx`
- `src/pages/Disciplinar.tsx`
- `src/components/JogoDetalhesDialog.tsx`
- `src/hooks/useArtilharia.ts`, `useGolos.ts`, `useCartoes.ts`, `useSuspensoes.ts`

**Editar:**
- `src/App.tsx` — rotas `/liga/:id/artilharia`, `/liga/:id/disciplinar`
- `src/components/Navbar.tsx` — links scoped
- `src/pages/ChampionshipDetail.tsx` — substituir edição inline de resultado por novo dialog
- `src/pages/Calendario.tsx` — botão "Registar Resultado" abre novo dialog; ícone detalhes abre `JogoDetalhesDialog`
- `src/components/JogadorForm.tsx` — UX capitão único
- `src/contexts/AuthContext.tsx` — expor `delegadoCampeonatoId`
- `src/pages/DelegadoDashboard.tsx`, `Classificacao.tsx` — bloquear ações fora do scope

### Pontos técnicos

- Cartões e golos ficam isolados por jogo; ao re-registar resultado, fazemos delete+insert dentro de RPC para idempotência.
- Validação de soma de golos é dupla: client (UX) e trigger (integridade).
- Suspensões usam contador `jogos_cumpridos` decrementado ao finalizar próximos jogos do jogador.
- Histórico de resultado já tem tabela `historico_resultados` — adicionamos trigger que grava automaticamente em UPDATE.

### Confirmação necessária

Antes de prosseguir, confirme:
1. Delegado pode **ver** outros campeonatos (já implementado) — manter assim.
2. Suspensão por 3 amarelos: contagem reinicia após cumprir? **Proposta:** sim, zera contagem só dos 3 que originaram a suspensão.
3. RPC única `registar_resultado_jogo` (recomendado) vs múltiplas chamadas — **proposta: RPC única**.
