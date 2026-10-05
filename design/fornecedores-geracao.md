# Geração real e comparação de fornecedores

Documentação consultada em 16/09/2026. **Integração implementada; comparação empírica ainda não executada por falta de credenciais e orçamento autorizado.** Nenhuma nota de qualidade, fidelidade ou latência abaixo representa teste pago realizado.

## Escolha inicial

Começar pela OpenAI, conforme a autorização do usuário para escolher qualquer fornecedor. Sunburst é o candidato inicial para precisão visual; Flare é alternativa para testar velocidade. Manter Google como comparação independente. A escolha final depende dos mesmos briefs, imagens e critérios, e não da descrição comercial dos modelos.

| Candidato | Informação publicada | Custo publicado | Situação local |
| --- | --- | --- | --- |
| GPT Image 2.5 Sunburst | Geração e edição; foco declarado em precisão | US$ 5 / milhão de tokens de texto de entrada; US$ 8 / milhão de tokens de imagem de entrada; US$ 30 / milhão de tokens de imagem de saída | Adaptador implementado, sem chamada real |
| GPT Image 2.5 Flare | Geração e edição; foco declarado em velocidade | Mesmas tarifas por token; consumo pode diferir | Adaptador implementado, sem chamada real |
| Gemini 3 Pro Image | Imagens com referências; produção visual | Saída 1K/2K publicada em aproximadamente US$ 0,134, mais entrada e raciocínio/texto aplicáveis | Adaptador implementado, sem chamada real |
| Gemini 3.1 Flash Image | Alternativa orientada a velocidade/volume | Saída 1K publicada em aproximadamente US$ 0,067, mais entrada e raciocínio/texto aplicáveis | Adaptador implementado, sem chamada real |
| FLUX.2 Pro | Geração e edição multirreferência | A partir de US$ 0,03 para geração / US$ 0,045 para edição; varia com resolução e entradas | Comparação documental; sem adaptador nesta etapa |

Fontes oficiais: [Sunburst](https://developers.openai.com/api/docs/models/gpt-image-2.5-sunburst), [Flare](https://developers.openai.com/api/docs/models/gpt-image-2.5-flare), [preços Gemini](https://ai.google.dev/gemini-api/docs/pricing), [preços FLUX](https://docs.bfl.ai/quick_start/pricing). Valores em dólares, sem conversão cambial, impostos ou margem do SaaS. Não transformar tarifas por token em preço fixo por thumbnail sem medir o uso.

A documentação da OpenAI reconhece limitações de consistência e controle de composição. Portanto, preservar identidade é requisito de avaliação, não garantia do prompt. Fontes: [geração OpenAI](https://developers.openai.com/api/docs/guides/image-generation), [geração e referências Gemini](https://ai.google.dev/gemini-api/docs/image-generation).

## Implementação local

`npm run dev` inicia interface em 127.0.0.1:5174 e API em 127.0.0.1:5175. O botão Gerar com IA abre a seleção de fornecedor, informa a reserva e exige confirmação de envio. O modo demo continua separado.

OpenAI usa a Image API, qualidade high, uma imagem 1536 × 864; referências são anexadas ao endpoint de edição. Os snapshots dos dois modelos estão fixados em 2026-09-08. Google usa o endpoint REST Generate Content, uma candidata, proporção 16:9, 1K, sem ferramentas de busca. A saída é normalizada para PNG 1280 × 720 sem recortar o rosto; eventual diferença de proporção recebe margens. Fontes do contrato: [OpenAI edits](https://developers.openai.com/api/reference/resources/images/methods/edit), [Google Generate Content](https://ai.google.dev/gemini-api/docs/generate-content/image-generation).

A referência escolhida fornece uma receita de composição. As thumbnails da biblioteca não são enviadas como assets de clientes nem copiadas. Fotos, frames e roteiro anexados são enviados ao fornecedor somente na geração confirmada. Os prompts incluem papéis dos materiais, regras de identidade, história visual e ausência de headline incorporada. Não há análise textual adicional cobrada nem segunda IA de avaliação nesta etapa.

## Configuração privada

O arquivo `.env.local` já foi preparado vazio e bloqueado no controle de versão. Preencher `OPENAI_API_KEY` e/ou `GEMINI_API_KEY`; nunca usar prefixo VITE_ nem colocar uma chave em código, screenshot ou conversa.

`GENERATION_ENABLED` permanece false; `GENERATION_BUDGET_USD` e `GENERATION_MAX_REQUESTS` permanecem zero até autorização. Após definir o limite e a chave, reiniciar o servidor. Acesso ao modelo e faturamento dependem da conta do fornecedor.

Cada pedido OpenAI reserva US$ 2, e cada pedido Google reserva US$ 1. São valores conservadores de controle local, **não preços nem garantia de teto da API**. O orçamento local bloqueia novas chamadas ao esgotar reservas e o limite de pedidos limita a quantidade. Configurar também limites no painel do fornecedor. A fatura precisa ser reconciliada antes de reduzir reservas.

## Proteções existentes e seus limites

- API restrita a loopback, validação de Host/Origin, token de sessão e JSON; sem endpoints genéricos para URLs, comandos ou escolha livre de modelos.
- Limite de tamanho do corpo, seis materiais, roteiro de até 12 mil caracteres, verificação e normalização de imagens no servidor. PNG/JPG/WebP estáticos; metadados descartados. Isso não equivale a antivírus completo.
- Um pedido em processamento por vez, limite de submissões por minuto e reserva persistida antes de chamar o fornecedor.
- Idempotência por UUID e hash do briefing. Recarga consulta o pedido anterior. Não há repetição automática após erro, timeout ou reinício.
- Timeout de 280 segundos; interrupções podem continuar faturáveis no fornecedor e mantêm a reserva.
- Resultados privados em `.local`, fora dos assets públicos e bloqueados no Vite. Credenciais e briefing completo não são registrados no ledger. Fotos de entrada ficam em memória durante o processamento e no projeto local do navegador.
- Excluir um projeto remove seu resultado no servidor local, mantendo o registro mínimo de consumo. A exclusão não apaga retenção feita pelo fornecedor; políticas de cada conta ainda precisam ser definidas para produção.

É um backend de teste para um proprietário local. Não disponibilizar na rede como SaaS: não implementa autenticação multiusuário, isolamento por conta, cobrança, antivírus, fila distribuída ou reconciliação financeira automática. Uma instrução visual maliciosa pode afetar uma imagem, mas não recebe ferramentas, acesso a arquivos ou autoridade sobre custos e permissões.

## Benchmark preparado

`npm run benchmark` mostra o plano sem gerar nem cobrar. `node scripts/benchmark.mjs --run` executa somente se os limites e as chaves estiverem habilitados. São três briefs × dois modelos (Sunburst e Gemini Pro), uma imagem por combinação, com reserva total de US$ 9:

1. IRL: produto em primeiro plano, sem pessoa.
2. Vlog/aventura: preservar a identidade do personagem **sintético** da imagem demonstrativa em outro cenário.
3. Gameplay: interação entre dois personagens fictícios.

O benchmark salva os IDs antes do envio e retoma o mesmo pedido após interrupção. Guarda imagens, duração e uso informado em `.local/benchmark`, com uma página de comparação privada. Não preencher latências ausentes com estimativas, nem usar reservas como custo faturado. Confirmar na fatura o custo de cada chamada.

Avaliação visual planejada: identidade e anatomia como critérios eliminatórios; depois aderência ao briefing, evento visual, recorte/iluminação, leitura a 320px e utilidade para edição. Uma amostra por caso é triagem, não evidência estatística de superioridade. Repetições só após avaliar a primeira rodada e seu custo. CTR e viralidade não são inferidos dessas imagens.

## Bloqueio atual

Nenhuma chave foi encontrada e o teto de gasto ainda não foi informado. Os contratos e a experiência foram testados com respostas artificiais identificadas nos testes; o app não oferece simulação disfarçada como geração real. A comparação de qualidade, identidade, custo faturado e tempo entre fornecedores continua pendente dessas configurações.
