# Carrossel e curadoria da Home

Pedido do proprietário: mais referências reais na abertura, sem recomendações de Japão/China, evitando comida sem aprovação visual individual.

## Implementação

- O leque deixou de receber apenas cinco referências estáticas e agora combina estilos sugeridos com o acervo local autenticado.
- Acervo existente: 1.539 registros; configuração padrão observada no navegador após curadoria: 605 opções. Quantidade muda com as preferências do feed.
- Rodízio entre canais; destaque editorial para canais conhecidos do acervo, sem pontuação inventada de qualidade.
- Só cinco cartões próximos da posição atual carregam por vez; URLs de imagem passam pelo cache limitado existente, com liberação de blobs.
- Escolher referência do acervo persiste libraryReferenceId; não gera imagem. O estilo base é mantido e o envio continua dependente de confirmação.
- Japão/China são excluídos por país e termos explícitos de conteúdo. Culinária/mukbang/comida são excluídos, exceto item com aprovação individual foodArtApproved. Esses metadados não equivalem a classificação visual infalível.
- Exemplos históricos discovery/adventure saíram das sugestões por terem ambientação rejeitada. Originais e projetos antigos permanecem preservados.
- Mesmo filtro aplicado às sugestões do acervo na Home, biblioteca e diálogo de geração. Uma referência antiga excluída não é enviada silenciosamente por um briefing novo quando o acervo já foi carregado.

## Validação

Build aprovado após integração; testes desktop/celular da primeira rodada passaram (6/6, curadoria e consentimento). Após retirada dos dois estilos históricos, o teste de curadoria foi atualizado para 11 opções em fixture (3 estilos + 8 imagens permitidas). Na segunda rodada, os quatro cenários de curadoria e o consentimento móvel passaram. Consentimento desktop atingiu timeout durante execução lenta; repetido isoladamente com mesmas verificações/timeout, passou em 23,8s (28s total). Falha registrada sem ocultação. Ordenação editorial refinada em seguida; verificar compilação e captura final.

Navegador com dados locais e contexto isolado: 605 opções, cinco imagens carregadas, nenhuma rolagem horizontal em 390 px. Capturas finais repetidas após a ordenação editorial: home-acervo-desktop.png e home-acervo-mobile.png. A seleção base aparece na posição 3 de 605, com novas referências também à esquerda. Compilação TypeScript final (`node node_modules/typescript/bin/tsc -b`) aprovada.

API de revisão iniciada por scripts/review-api.mjs, PID inicial 29280, porta 5175: sem leitura de .env.local, credenciais ou orçamento de geração. Nenhuma importação nem geração externa realizada. Interface na porta 5174. As imagens continuam no acervo privado, não foram copiadas para assets públicos.

## Revisão web em paralelo

Agente Hegel, 01a18493-faaa-7f13-ab42-f5f07b79d629: revisão delimitada de editor, canvas, máscaras, persistência e exportação, com cobertura por arquivo em editor-aplicacao-web.md. Isso complementa a revisão integral; não constitui garantia de cobertura de todos os arquivos nem certificação humana.
