# Referências de canais · primeira coleta

Pedido: incorporar thumbnails dos perfis enviados ao acervo e às opções de criação, estudando composição, correção de cor, filtragem, possível vetorização, traço e acabamento.

Foram importadas e inspecionadas **12 imagens**, seis de cada canal abaixo. É uma amostra inicial, não a análise de todo o histórico dos canais. O conector usou a aba de vídeos; não baixou vídeos nem fez chamadas pagas de geração.

- [Léo Stronda](https://www.youtube.com/@leostrondaoficial/videos)
- [Canal Foco](https://www.youtube.com/channel/UC5rO0aTewMfpk2UKKPTLBYw/videos)

A imagem enviada foi preservada em `references/canais-2026-09-30/perfis-originais.jpeg`. Fly Media permanece sem identificação inequívoca. “Resenha Ren...” e “Lifestyl...” estão cortados: aguardam links ou nomes completos. Não associar automaticamente a canais homônimos.

## Evidências e receitas

As pranchas `leo-contato.png` e `foco-contato.png`, na mesma pasta de referências, mostram as imagens examinadas da esquerda para a direita, de cima para baixo. Cada imagem tem análise individual em `server/reference-studies.mjs`, ligada ao ID do vídeo e exibida no aplicativo. O manifesto da coleta registra título, canal e URL original; as imagens privadas de trabalho estão em `.local/references`.

| Canal | IDs, na ordem da prancha |
| --- | --- |
| Léo Stronda | XnNN7shaXv4, DKWTeQEuTJw, V-xvl0Vu3zk, 6p_jVGQvB_E, qqvEH4fEgUE, kmqWy5LTsec |
| Canal Foco | ebAQfOnD5Vo, UXQQ1njhMFg, 7mZTnMmWghM, 40W8JmUReXc, koC-wl5Aii0, l6g0GOCiWVs |

Na amostra de Stronda, observar saturação seletiva, separação forte de primeiro plano, montagem de contextos e tipografia amarela/branca com sombra escura. Há diferenças importantes: a thumbnail de cobras tem fundo escuro e letras arredondadas; a do shopping explora azul/laranja; a academia mistura foto e ilustração localizada.

No Foco, observar branco dominante, recorte fotográfico, luz mais suave e preto tipográfico. As receitas variam entre grupos frente a frente, retrato grande com grupo reduzido, roda de participantes e dois perfis em confronto. O exemplo de equipes usa rosa/roxo sem a caixa de título dos demais.

Essas são observações visuais. Não temos arquivos em camadas, LUTs, parâmetros de câmera ou filtros originais. Nenhuma das imagens comprova um fluxo de vetorização. As técnicas sugeridas são hipóteses de reprodução, não engenharia reversa exata nem treinamento automático de modelo.

## Uso implementado

- Acervo: “Estudo de acabamento” dentro de cada referência analisada.
- Tela inicial: thumbnails reais do acervo, filtro por canal, paginação e seleção explícita de inspiração.
- Confirmação: prévia e estudo da imagem selecionada.
- Geração: receita correspondente incluída no prompt pelo servidor, junto da imagem de referência já enviada pelo fluxo existente. Briefing, identidade e modo de texto têm prioridade. Dados enviados pelo cliente não podem inventar uma receita curada.
- Selecionar e estudar não gera imagens. Texto manual permanece editável. O modo já existente “Com texto” continua produzindo letras incorporadas aos pixels.

## Validação visual ainda necessária

As 12 receitas têm estado “Análise visual · geração não validada”. Não houve teste pago nesta coleta. Para validar cada uma, usar um briefing concreto e materiais autorizados, gerar uma candidata por confirmação e comparar com a referência em 1280×720 e 320×180. Avaliar composição, relação entre cores, exposição, recortes/cabelo, textura de pele, nitidez sem halos, identidade e espaço de texto. Registrar fornecedor, modelo, custo estimado e falhas; ajustar uma variável por tentativa. Não afirmar mesma qualidade antes dessa comparação.
