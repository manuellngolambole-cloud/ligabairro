# Liga Bairro

Cria a 🏟️ LIGA BAIRRO

Sistema Web de Gestão de Campeonatos de Futebol de Rua – Luanda, Angola

---

1️⃣ VISÃO GERAL DO PROJETO

📌 Nome do Sistema

LIGA BAIRRO

🌍 Contexto

Plataforma digital para gestão, organização e profissionalização de campeonatos de futebol de rua em Luanda, Angola.

🎯 Propósito

Criar um sistema web moderno, responsivo e escalável que permita organizar campeonatos de bairro com estrutura profissional, transparência e automação.

---

2️⃣ PROBLEMÁTICA

Nos campeonatos de futebol de rua em Luanda, a gestão é frequentemente informal e manual, resultando em:

Registos em papel

Resultados compartilhados via WhatsApp sem controlo

Erros frequentes na contabilização de pontos

Falta de histórico confiável

Conflitos por resultados contestados

Ausência de transparência

Dificuldade de crescimento e profissionalização

📌 Problema central:

Não existe um sistema digital confiável para organizar e controlar campeonatos de bairro.

---

3️⃣ MOTIVAÇÃO

A LIGA BAIRRO surge para:

Digitalizar os campeonatos locais

Reduzir erros humanos

Criar transparência

Valorizar o futebol comunitário

Introduzir tecnologia nos bairros

Profissionalizar torneios informais

---

4️⃣ VISÃO FUTURA

A longo prazo, a plataforma poderá evoluir para:

Sistema nacional de campeonatos de bairro

Ranking nacional de equipas comunitárias

Sistema de estatísticas avançadas

Integração com scouting de talentos

Expansão para outras províncias de Angola

---

5️⃣ OBJETIVOS

🎯 Objetivo Geral

Desenvolver um sistema web que automatize e organize todo o ciclo de gestão de campeonatos de futebol de rua.

🎯 Objetivos Específicos

Gerir utilizadores (Admin e Delegados)

Criar e administrar campeonatos

Registar equipas e jogadores

Criar jogos

Atualizar resultados em tempo real

Gerar classificação automática

Manter histórico de alterações

Permitir consulta pública

---

6️⃣ TIPOS DE UTILIZADORES

👑 ADMIN GERAL

Acesso total ao sistema.

Permissões:

Criar, editar e eliminar campeonatos

Gerir utilizadores

Atribuir delegados

Aprovar resultados

Visualizar relatórios gerais

Editar qualquer dado

---

🧑‍💼 DELEGADO

Responsável por um campeonato específico.

Permissões:

Criar jogos

Atualizar resultados

Gerir equipas do seu campeonato

Validar jogos

Ver classificação

Não pode alterar outros campeonatos

---

👀 PÚBLICO

Acesso somente leitura.

Permissões:

Ver campeonatos

Ver jogos

Ver resultados

Ver classificação

---

7️⃣ MÓDULOS DO SISTEMA

---

7.1️⃣ Módulo de Campeonatos

Campos:

Nome

Bairro

Época

Estado (ativo/inativo)

Delegado responsável

Cor primária (personalização)

Cor secundária (personalização)

Logotipo (opcional)

Patrocinadores (opcional)

---

7.2️⃣ Módulo de Equipas

Campos:

Nome

Bairro

Campeonato

Pontos

Golos marcados

Golos sofridos

Saldo de golos

---

7.3️⃣ Módulo de Jogadores

Campos:

Nome

Número

Posição

Golos marcados

Equipa

---

7.4️⃣ Módulo de Jogos

Campos:

Equipa Casa

Equipa Fora

Data

Jornada

Resultado

Status (pendente / finalizado)

Delegado responsável

---

7.5️⃣ Classificação Automática

Regras:

Vitória = 3 pontos

Empate = 1 ponto

Derrota = 0 pontos

Critério de desempate:

1. Pontos

2. Saldo de golos

3. Golos marcados

Atualização automática sempre que:

Um resultado é inserido

Um resultado é alterado

---

7.6️⃣ Histórico de Resultados (Auditoria)

Guardar:

Resultado antigo

Resultado novo

Utilizador que alterou

Data e hora da alteração

Justificação (opcional)

---

8️⃣ REGRAS DE NEGÓCIO IMPORTANTES

Quando um resultado é alterado:

1. Guardar resultado antigo no histórico

2. Atualizar novo resultado

3. Recalcular classificação

4. Atualizar tabela automaticamente

5. Registar utilizador responsável

---

9️⃣ ESTRUTURA DE BASE DE DADOS

Tabelas principais:

utilizadores

perfis (roles)

campeonatos

delegados_campeonato

equipas

jogadores

jogos

historico_resultados

classificacao

Relacionamentos normalizados (3FN).

---

🔐 1️⃣0️⃣ SISTEMA DE PERMISSÕES

Implementar RBAC (Role Based Access Control).

Papéis:

ADMIN

DELEGADO

PUBLICO

Cada ação do sistema deve verificar permissões antes de executar.

---

🎨 1️⃣1️⃣ DESIGN E UX

Estilo Visual

Moderno

Desportivo

Limpo

Inspirado em plataformas desportivas profissionais

Cores Base

Verde futebol

Branco

Preto

Azul

---

🧩 Personalização Controlada

Cada campeonato pode personalizar:

Cor primária

Cor secundária

Logotipo

Nome oficial

Patrocinadores

⚠️ Limitações:

Apenas escolha dentro de paleta definida

Layout fixo

Estrutura visual padronizada

Objetivo:

Permitir identidade sem comprometer consistência do sistema.

---

📊 1️⃣2️⃣ DASHBOARDS

👑 Admin Dashboard

Total de campeonatos

Total de equipas

Total de jogos

Total de utilizadores

Jogos recentes

Resultados recentes

Campeonatos ativos

---

🧑‍💼 Delegado Dashboard

Campeonato atribuído

Jogos pendentes

Jogos finalizados

Classificação atual

Últimas atualizações

---

📱 1️⃣3️⃣ PÁGINAS DO SISTEMA

Landing Page

Login

Registo

Dashboard Admin

Dashboard Delegado

Lista de Campeonatos

Detalhe do Campeonato

Equipas

Jogadores

Jogos

Resultados

Classificação pública

---

⚙️ 1️⃣4️⃣ REQUISITOS TÉCNICOS

Sistema Web

Responsivo (Mobile First)

Arquitetura MVC ou API REST + Frontend SPA

Base de dados relacional

Sistema preparado para crescimento

Código modular

Estrutura escalável

---

🚀 1️⃣5️⃣ REQUISITOS NÃO FUNCIONAIS

Performance otimizada

Segurança (hash de senha)

Controle de acesso

Logs de auditoria

Interface intuitiva

Baixo consumo de dados (importante para Angola)

---

💎 1️⃣6️⃣ VALOR DO SISTEMA

Para organizadores

Gestão profissional

Redução de conflitos

Credibilidade

Para equipas

Transparência

Confiança nos resultados

Para o público

Acesso fácil

Informação atualizada

---

👨‍💻 1️⃣7️⃣ CONTEXTO DO AUTOR

Projeto desenvolvido por Adilson Bravo, estudante de Engenharia Informática e empreendedor, cofundador da Bravaneu Comercial.

O sistema nasce da observação real dos campeonatos de bairro em Luanda e da necessidade de aplicar tecnologia para resolver problemas comunitários.

---

🏁 CONCLUSÃO

A LIGA BAIRRO é mais que um sistema.

É uma solução tecnológica para:

Organizar

Automatizar

Profissionalizar

Valorizar

o futebol de rua em Luanda.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://ligabairro.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/307f84d4-abb1-440f-bb39-0df807df60dd).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
