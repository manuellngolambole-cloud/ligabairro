## Objetivo
Tornar a LIGA BAIRRO multi-campeonato com contexto ativo, isolamento de dados, regras de unicidade e segurança reforçada.

## 1. Banco de Dados (migração)
- `ALTER TABLE jogadores ADD CONSTRAINT jogadores_equipa_numero_unique UNIQUE (equipa_id, numero)`
- `ALTER TABLE equipas ADD CONSTRAINT equipas_campeonato_nome_unique UNIQUE (campeonato_id, nome)`
- Garantir que RLS de delegados já restringe por `is_delegado(auth.uid(), campeonato_id)` (já existe para equipas/jogos/jogadores). Manter.

## 2. Contexto Global "Campeonato Ativo"
- Criar `src/contexts/CampeonatoAtivoContext.tsx` com:
  - `campeonatoAtivo` (objeto), `setCampeonatoAtivo`, `clearCampeonatoAtivo`
  - Persistir id em `localStorage` (`liga_bairro_campeonato_ativo`)
  - Hook `useCampeonatoAtivo()`
- Envolver `App.tsx` com o Provider.

## 3. Rotas baseadas em campeonato
Adicionar rotas com prefixo `/liga/:campeonatoId/...`:
```
/liga/:campeonatoId          -> ChampionshipDetail
/liga/:campeonatoId/jogos    -> Calendario filtrado
/liga/:campeonatoId/classificacao
/liga/:campeonatoId/dashboard (delegado)
```
Manter rotas existentes (`/campeonatos`, `/campeonatos/:id`, etc.) por compatibilidade, mas em `ChampionshipDetail` setar campeonato ativo automaticamente quando entra.

## 4. Seleção & Troca de Campeonato
- `ChampionshipsList`: ao clicar num campeonato, definir como ativo e navegar para `/liga/:id`.
- Navbar: quando há `campeonatoAtivo`, mostrar badge com **Nome • Bairro • Época** + botão "Trocar Campeonato" (limpa contexto e vai a `/campeonatos`).
- Aplicar `cor_primaria` do campeonato como CSS var `--primary` enquanto ativo (via `<style>` injection no Provider).

## 5. Filtragem por contexto
- `Classificacao.tsx`, `Calendario.tsx`, `ChampionshipsList` (escondidos quando há ativo) — filtrar via `campeonatoAtivo.id`.
- Hooks já aceitam `campeonatoId` — passar do contexto.

## 6. Delegado: redirect automático
- Em `Login.tsx` após login: buscar `delegados_campeonato` do user; se existir, definir campeonato ativo e navegar para `/liga/:id/dashboard`.
- Em `AuthContext`, ao restaurar sessão se role==="delegado" e não há ativo, carregar e setar.
- `DelegadoDashboard` lê `campeonatoAtivo` (não mais 1ª delegação aleatória) e bloqueia edições fora dele.

## 7. Validação backend (frontend pré-check + RLS já valida)
- Em `EquipaForm`: try/catch com mensagem amigável "Já existe uma equipa com este nome neste campeonato." em erro `23505`.
- Em `JogadorForm`: idem para "Já existe um jogador com este número nesta equipa."
- RLS já bloqueia delegado fora do seu campeonato (erro será exibido).

## 8. UX
- Toasts claros, loading states, debounce já existente.
- Botão "Trocar Campeonato" sempre visível na Navbar quando ativo.

## Arquivos a criar
- `src/contexts/CampeonatoAtivoContext.tsx`
- `src/components/CampeonatoActiveBadge.tsx`

## Arquivos a editar
- `src/App.tsx` (provider + novas rotas)
- `src/components/Navbar.tsx` (badge + trocar)
- `src/contexts/AuthContext.tsx` (helper para delegado)
- `src/pages/Login.tsx` (redirect delegado)
- `src/pages/ChampionshipsList.tsx` (set ativo on click)
- `src/pages/ChampionshipDetail.tsx` (set ativo on mount)
- `src/pages/Classificacao.tsx`, `src/pages/Calendario.tsx` (usar contexto)
- `src/pages/DelegadoDashboard.tsx` (usar contexto)
- `src/components/EquipaForm.tsx`, `src/components/JogadorForm.tsx` (mensagens 23505)

## Migração SQL
```sql
ALTER TABLE public.equipas
  ADD CONSTRAINT equipas_campeonato_nome_unique UNIQUE (campeonato_id, nome);
ALTER TABLE public.jogadores
  ADD CONSTRAINT jogadores_equipa_numero_unique UNIQUE (equipa_id, numero);
```
