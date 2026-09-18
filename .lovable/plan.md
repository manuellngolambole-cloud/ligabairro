# Chaveamento visual das Eliminatórias

## Objetivo
Transformar a página de Eliminatórias numa árvore visual semelhante à referência: confrontos distribuídos em dois lados, progressão clara até uma final central e apresentação mais atrativa, mantendo todos os dados e ações existentes.

## O que será alterado
- Organizar as equipas em dois ramos simétricos que convergem para a final e para o campeão.
- Agrupar jogos de ida e volta no mesmo confronto, mostrando o resultado agregado e os penáltis quando existirem.
- Adicionar linhas de ligação entre confrontos e fases para tornar o percurso de cada equipa imediatamente perceptível.
- Exibir logótipos das equipas, estados dos jogos, vencedores e datas em cartões desportivos compactos.
- Criar um cabeçalho visual mais forte para a competição, mantendo a identidade do Liga Bairro.
- Preservar a abertura dos detalhes ao tocar num confronto e todos os controlos administrativos atuais.

## Responsividade e zoom
- No computador, apresentar a árvore completa com os dois ramos e a final ao centro.
- No telemóvel, manter a árvore inteira num painel navegável horizontalmente, com gesto de arrastar.
- Incluir botões de aumentar, diminuir e repor o zoom, sem impedir o zoom normal do navegador.
- Garantir que nenhuma parte da página causa overflow fora da área própria do chaveamento.

## Detalhes técnicos
- A alteração ficará concentrada na apresentação da página de Eliminatórias.
- A árvore será calculada a partir de `fase_jogo` e `bracket_slot`, sem mudar regras, resultados, progressão automática ou dados.
- Os confrontos de ida e volta serão agrupados visualmente por fase e posição da chave.
- As ligações serão desenhadas dentro do painel do chaveamento e acompanharão as posições dos cartões.
- Serão mantidos estados vazios, bloqueios, geração de fases e destaque do campeão.

## Validação
- Verificar árvore com jogo único e com ida e volta.
- Testar cartões, vencedores, penáltis e abertura de detalhes.
- Validar em 320, 360 e 430 px, além de desktop, incluindo zoom e deslocamento horizontal.
