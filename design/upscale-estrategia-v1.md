# Upscale por camadas · estratégia v1

30/09/2026. Proposta para o diferencial solicitado pelo proprietário. Este documento não indica que upscale já está implementado. Nenhuma chamada paga, instalação de modelo ou alteração de orçamento foi realizada nesta entrega.

## Decisão recomendada

Construir um processo próprio de preparação de imagem em alta resolução: preservar a melhor fonte disponível, ampliar apenas a imagem base quando necessário e renderizar os textos editáveis diretamente na resolução final. Nome de trabalho: Studio upscale por camadas. Nome e posicionamento comercial ainda não aprovados.

Começar com 1920 × 1080, 2560 × 1440 e 3840 × 2160, mantendo 1280 × 720. Mostrar dimensões exatas; evitar chamar 1440p de 2K. 8K fica fora da primeira entrega até medir benefício, memória e tempo. Uma imagem final por operação confirmada.

A diferenciação é o processo integrado ao editor, com tratamento por camadas, preservação de regiões e reaproveitamento. Não há evidência de exclusividade de mercado ou patenteabilidade. Modelos abertos continuam atribuídos aos autores. Treinar um modelo exclusivo agora aumentaria custo sem benefício demonstrado.

## Achados no código atual

- `src/lib/renderer.ts`: visualização e exportação fixas em 1280 × 720; textos são desenhados a partir de camadas editáveis, o que permite renderização no tamanho final.
- `server/providers.mjs`: resultado recebido é normalizado em 1280 × 720. É necessário preservar também uma fonte validada na resolução recebida, antes dessa redução, para futuras gerações.
- `src/lib/storage.ts`: uploads são regravados com lado máximo de 1600 px. Separar fonte privada e derivada leve antes de prometer preservação de uploads em alta resolução. Não remover limites de processamento.
- Logos são imagens raster: mantê-los separados evita processamento neural desnecessário, mas não cria detalhes além do arquivo original.
- Texto incorporado por IA já está nos pixels. Só textos em camadas separadas podem ser redesenhados com nitidez tipográfica independente.

Imagens antigas sem fonte de maior resolução permanecem utilizáveis, mas não podem recuperar retroativamente o arquivo descartado.

## Fluxo proposto

1. Ler dimensões, proporção e origem da melhor fonte disponível. Usar regras locais, sem chamada a modelo de linguagem.
2. Usuário escolhe resolução e vê o método, processamento e eventual custo antes de iniciar.
3. Se a fonte já atende ao tamanho escolhido, usar a fonte e renderizar as camadas; não executar upscale neural.
4. Se faltar resolução, oferecer ampliação convencional local e, depois da validação, super-resolução local. Nunca apresentar interpolação como recuperação de detalhes.
5. No modo neural, processar somente a imagem base. Desativar restauração facial adicional por padrão. Super-resolução também pode alterar detalhes mesmo sem restaurador facial.
6. Em uma fase posterior, permitir máscara manual de regiões sensíveis: combinar região ampliada convencionalmente e resultado neural usando bordas suavizadas. Não prometer detecção automática nem preservação perfeita. Registrar máscara e parâmetros.
7. Redesenhar textos e efeitos no destino, adicionar logo a partir da melhor fonte e manter todas as camadas editáveis no projeto.
8. Comparar antes/depois em escala equivalente, com zoom de 100% e recortes de rosto, texto e bordas. Aceitação explícita; original e versão anterior preservados.
9. Exportar o arquivo final e registrar método, dimensões da fonte e da saída, versão do modelo e tempo. Não rotular saída como “4K nativo”.

## Como reduzir o gasto

| Caminho | Créditos de fornecedor | Custo real e condição |
| --- | --- | --- |
| Renderizar camadas na resolução final | Nenhum | CPU/memória do dispositivo; imagem base mantém seus limites |
| Ampliação convencional local | Nenhum | Processamento local; não reconstrói detalhes |
| Modelo aberto no computador/navegador | Nenhum por chamada de API | Download, memória, energia e tempo; depende de hardware e compatibilidade |
| Modelo aberto em worker próprio | Sem API de geração, mas há infraestrutura | Medir GPU/CPU, armazenamento, transferência e ociosidade antes de precificar |
| Serviço externo de upscale | Conforme fornecedor | Opcional e sujeito a confirmação; não selecionado nesta proposta |

Não usar regeneração por chat como caminho padrão para aumentar resolução: altera conteúdo e repete custo de geração. Não confundir assinatura do Claude/ChatGPT para desenvolvimento com infraestrutura disponível para processar imagens de clientes.

Cache privado da imagem base: chave inclui proprietário, hash da fonte, resolução, versão do modelo, parâmetros e máscara. Mudar só a frase ou sua cor reaproveita a base ampliada. Não compartilhar cache entre contas. Mudança da imagem base invalida a derivada. Usar sempre a melhor fonte, nunca ampliar repetidamente uma exportação já ampliada.

Custo por saída aprovada = (processamento + armazenamento + transferência + falhas e repetições) / saídas aprovadas. Medir cache frio e quente separadamente. Não anunciar percentual de economia nem preço antes do benchmark. Não lançar “ilimitado” sem limites de uso sustentáveis.

## Escolha técnica inicial

Benchmark local com Real-ESRGAN, comparado a uma ampliação convencional de boa qualidade. O projeto oficial oferece modelos de super-resolução e implementação portátil NCNN/Vulkan. Selecionar e fixar versão, hash e licença do binário e dos pesos efetivamente usados antes de distribuí-los. Não presumir que qualquer conversão ou peso de terceiros tem a mesma licença.

Para o SaaS, investigar ONNX Runtime Web/WebGPU apenas depois do benchmark local. Ele oferece execução no navegador, mas a conversão do modelo, operadores, memória e compatibilidade precisam de prova prática. O fato de existir WebGPU não garante que o modelo escolhido rode em todos os celulares.

Em equipamento incompatível: explicar a indisponibilidade e oferecer ampliação convencional. Não enviar silenciosamente a um serviço pago. Processamento em blocos precisa de sobreposição e validação das emendas. Cancelamento, limite de pixels, uma tarefa por vez e liberação de memória são requisitos.

## Entregas sequenciais

### 1. Base de alta resolução

Preservar fonte validada privada e derivada de edição; manter projetos antigos compatíveis. Separar coordenadas lógicas 1280 × 720 do tamanho de exportação. Conferir contornos, sombras (não presumir que escala do canvas escala shadowBlur), filtros, logo, quebras de linha e transparência. Expor exportação convencional até 4K como ampliação, sem chamar de super-resolução.

Aceite: dimensões reais do arquivo, mesmas posições e proporções, fonte original preservada, nenhuma chamada de IA, falhas de memória visíveis, exportação em desktop/celular e regressão de 720p passando.

### 2. Prova de qualidade neural local

Executar benchmark offline com fontes autorizadas: objeto, personagem sintético, gameplay autorizado, texto incorporado e texto separado. Identidade real somente com foto destinada pelo proprietário a esse teste. Não usar a referência de outra pessoa como autorização para teste de identidade.

Comparar convencional e Real-ESRGAN usando a mesma fonte, enquadramento e resolução final. Medir duração, memória máxima, tamanho e avaliação humana cega quando possível. Testar 1080p, 1440p e 4K. Não usar apenas imagens reduzidas artificialmente; incluir entradas reais de baixa resolução.

Aceite por imagem: ausência de mudança relevante de identidade, grafia intacta, sem halos/emendas importantes e ganho visual justificável em 100%. Se não superar a alternativa simples, manter a simples para esse caso. PSNR/SSIM só fazem sentido com referência alinhada; não usar pontuação como prova de fidelidade.

### 3. Integração do método

Adaptador de upscale separado dos adaptadores de geração, estados reais de tarefa, cancelamento, cache privado, comparação e aceite. Modelo ausente deve aparecer como indisponível. Processar em worker para não travar a interface/API. Preservar originais e não duplicar execução ao retomar.

### 4. Diferenciação e beta

Máscara manual de proteção, receitas medidas por tipo de conteúdo e execução no navegador quando viável. Depois: worker remoto opcional com custo medido e isolamento multiusuário. Cobrança e créditos comerciais permanecem pendentes.

## Divisão de trabalho com Claude Code

Não depender da disponibilidade às 18:50 nem presumir comunicação automática entre aplicações. Usar este arquivo como contrato e registrar decisões no projeto.

- Codex: implementação da preservação de fontes, exportação por resolução e composição das camadas; integração posterior do método aprovado.
- Claude Code, quando disponível: revisão independente da proposta, avaliação de modelo/licença e benchmark local. Inicialmente não editar renderer, editor, storage ou provider para evitar conflito.
- Ponto de integração: entregar relatório em `design/upscale-benchmark-v1.md` com ambiente, versão/hash/licença, entradas autorizadas, comandos reproduzíveis, medições, falhas e recomendação. Nenhuma chamada paga necessária para esse benchmark.

Prompt de continuidade para Claude Code:

> Leia AGENTS.md, README.md e design/upscale-estrategia-v1.md. Revise a estratégia e prepare a prova local de super-resolução, comparando ampliação convencional e Real-ESRGAN. Inspecione hardware e dependências antes de instalar; respeite as permissões do ambiente. Não faça chamadas pagas, não altere orçamento e não modifique os arquivos de integração do editor. Preserve materiais e registre licenças/versões. Não invente medições se o ambiente não permitir executar. Entregue design/upscale-benchmark-v1.md com qualidade visual, memória, tempo, limitações e recomendação. Super-resolução não comprova recuperação fiel de detalhes ou identidade.

## Fontes consultadas

- Real-ESRGAN, implementação e modelos oficiais: https://github.com/xinntao/Real-ESRGAN
- Implementação portátil: https://github.com/xinntao/Real-ESRGAN-ncnn-vulkan
- ONNX Runtime Web/WebGPU: https://onnxruntime.ai/docs/tutorials/web/ep-webgpu.html

Documentação consultada em 30/09/2026. A viabilidade e economia específicas do nosso produto ainda dependem das medições descritas acima.
