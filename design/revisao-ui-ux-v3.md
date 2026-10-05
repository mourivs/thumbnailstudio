# Thumbnail Studio · revisão de UI e UX

16 de setembro de 2026 · refinamento visual da versão 2

## Direção preservada

O usuário avaliou a versão 2 como muito melhor e pediu mais sofisticação e revisão de UI e UX. Preservar a navegação horizontal, a tipografia editorial, o palco fotográfico em leque, a área integrada de criação e a exploração circular opcional. O refinamento não deve voltar ao dashboard com menu lateral da primeira versão.

## Ajustes solicitados no conceito da versão 3

| Observação da versão 2 | Ajuste proposto | Objetivo |
| --- | --- | --- |
| Câmeras, lentes e bilhetes decorativos disputam atenção | Remover esses objetos; manter profundidade apenas nos cards e superfícies | Sofisticação sem distração da tarefa |
| Anexos aparecem tanto como Fotos/Frames/Roteiro quanto como Pessoa/Momento/Cenário | Uma única área Materiais de apoio com Fotos, Frames do vídeo e Roteiro | Eliminar caminhos redundantes |
| Card em destaque pode ser confundido com escolha confirmada | Mostrar confirmação textual e ícone no exemplo selecionado | Distinguir explorar de selecionar |
| Descrição vazia acompanha botão visualmente ativo | Desativar criação até preencher o obrigatório e explicar o motivo | Tornar o próximo passo claro |
| Texto obrigatório e campos opcionais pouco diferenciados | Identificar descrição obrigatória, título expansível e materiais opcionais | Reduzir esforço para começar |
| Referência fica distante da ação de criar | Repetir a escolha como pequeno resumo no rodapé do briefing | Permitir conferência antes do pedido |
| Duas galerias podem parecer etapas obrigatórias | Identificar a seção inferior como exploração opcional | Manter o caminho principal curto |
| Contraste, margens e bordas variam | Uniformizar espaçamento e superfícies; reforçar textos secundários | Melhorar leitura e consistência |

Esses ajustes foram solicitados à ferramenta de geração de imagens. A prévia é conceitual; cada detalhe deve ser conferido e implementado explicitamente no produto.

## Estados e comportamento para a implementação

- **Explorando:** o centro do carrossel indica o que está sendo visto. Não altera a escolha confirmada sozinho.
- **Selecionado:** mostrar nome, ícone de confirmação e ação Trocar. Ver maior e Favoritar são ações independentes.
- **Descrição vazia:** criação indisponível, com explicação próxima. A referência não substitui o briefing obrigatório.
- **Descrição preenchida:** permitir avançar para revisão do custo. Upload não é obrigatório.
- **Antes da geração:** exibir o custo real e obter confirmação. Não depender de uma legenda vaga para autorizar desconto de créditos.
- **Enviando arquivo:** informar andamento e permitir remover ou tentar novamente quando aplicável. Não anunciar envio concluído antes do sucesso.
- **Gerando:** evitar pedidos duplicados, preservar briefing e seleção, mostrar estado real e informar atraso quando houver.
- **Falha:** manter os materiais e o texto, apresentar recuperação e informar situação dos créditos conforme política futura.

Os dois carrosséis devem compartilhar o mesmo estado de referência confirmada. A exploração inferior não deve apresentar uma seleção contraditória. A pessoa pode mudar de referência sem perder o briefing.

## Celular

Manter a mesma ordem lógica: referência, descrição, materiais opcionais e criação. Trocar o leque sobreposto por uma imagem grande com navegação horizontal. Colocar materiais abaixo da descrição. Priorizar uma única ação principal e respeitar a área do teclado. Usar apresentação estática para a exploração circular quando necessário.

## Verificações que dependem de protótipo funcional

O mockup não demonstra conformidade de acessibilidade, desempenho ou responsividade. Antes de aprovar a implementação, verificar:

- Contraste real dos tokens de texto, bordas, seleção e foco.
- Navegação por teclado e retorno do foco após ampliar a imagem.
- Rótulos e estados compreensíveis para leitor de tela.
- Alvos de toque confortáveis e ausência de ações disponíveis somente por hover.
- Movimento reduzido com todas as funções preservadas.
- Cards não visíveis fora da sequência de foco.
- Leitura sem cortes em telas menores, zoom e textos mais longos em outros idiomas.
- Interrupção de animações e navegação rápida sem bloqueios.
- Carregamento limitado a prévias necessárias, sem biblioteca inteira oculta.
- Confirmação de custo, falhas, recuperação e prevenção de pedidos duplicados.

## Status

Versão 2 aceita como direção de evolução. Versão 3 é um refinamento para avaliação, não uma aprovação automática nem software implementado. Nome, preços, limites e fornecedores continuam sujeitos às decisões pendentes do documento principal.
