# Upscale por camadas · entrega local

30/09/2026. Implementado no editor atual. Complementa a proposta `upscale-estrategia-v1.md`.

## Uso

No editor, abrir **Baixar**, escolher 1280 × 720, 1920 × 1080, 2560 × 1440 ou 3840 × 2160 e o formato PNG/JPG. Para alta resolução, escolher o método, preparar o upscale, comparar antes/depois e aprovar o download. Zoom 100% permite examinar os pixels com rolagem. Cancelar/fechar interrompe o pedido local em andamento.

- Convencional: Lanczos3 no servidor local; a exportação padrão de 720p continua funcionando diretamente no navegador.
- Super-resolução: Real-ESRGAN x4plus por NCNN/Vulkan, instalado isoladamente em `.tools/upscale/runtime`. Não usa fornecedor de geração nem créditos de API. O equipamento ainda consome tempo e energia.
- Textos e efeitos editáveis são renderizados no tamanho final; não são enviados ao modelo. Logo continua separado, com os limites do raster enviado.
- Base ampliada reaproveitada por hash de conteúdo, resolução e método. Cache privado em memória limitado a 64 MiB, com expiração após 15 minutos de inatividade da entrada, verificada a cada minuto. Mudar somente texto não requer nova inferência da base.
- Original e versões do projeto não são substituídos. A preparação é temporária; a imagem final deve ser baixada.

## Preservação da fonte

Novas gerações guardam também uma cópia PNG normalizada na resolução recebida, sem a antiga redução para 1280 × 720. O editor recupera essa fonte, com fallback para projetos antigos. A cópia de edição 720p do servidor é mantida. Exclusão do resultado remove ambas as cópias. A validação limita a fonte recebida a 25 megapixels e 16 MB normalizados.

Uploads de materiais e logos ainda seguem os limites anteriores de 1600 px; não foi implementado um novo arquivo de originais para uploads. Imagens antigas sem fonte maior não recuperam detalhes descartados.

## Limites do processamento

Uma tarefa local por vez, confirmação explícita, sessão local e proteções de origem/loopback iguais às da API existente. Sem URLs externas, shell, caminhos ou modelos escolhidos pela entrada HTTP. Temporários têm nomes gerados pelo servidor e são removidos ao concluir/falhar/cancelar. Interrupção abrupta do processo pode deixar temporários em `.local/upscale-temp`; não são públicos.

Fonte: até 16 MB e 25 megapixels. Inferência neural: até 2,5 megapixels de entrada e fator máximo de 4×; tempo limite de quatro minutos, blocos de 128 px. Se a fonte já atende ao destino, o modelo é dispensado. Saída máxima: 4K UHD. Arquivos PNG podem ficar grandes; JPG está disponível. Nenhum fallback pago automático.

O modelo instalado é detectado pelo servidor ao iniciar. Em outro Windows, executar `powershell -File scripts/setup-upscale.ps1` e reiniciar a API. O script usa a versão oficial 20220424, verifica SHA-256 do ZIP, executável e pesos, preserva instalações existentes e copia os avisos de licença. Outros sistemas não recebem instalação neural automática nesta entrega.

## Evidências

- Build TypeScript/Vite validado.
- 12 testes offline de geração/upscale passaram: validação, idempotência, cache, cancelamento, concorrência, autenticação, orçamento inalterado e preservação da fonte.
- Testes de navegador cobrem 4K, dimensões do PNG, comparação, zoom, cancelamento e preservação de camadas em desktop e celular emulado. A rodada de regressão passou 15 de 16; o teste anterior de retorno de foco no celular passou na repetição isolada, sem alteração no modal.
- Benchmark real offline da imagem demonstrativa `burger-demo.png` (1672 × 941): convencional em 1,062 s; Real-ESRGAN em 34,396 s; segunda solicitação neural atendida pelo cache, sem nova inferência. Tempos desta máquina, não garantia de SLA. Medição de pico de memória ainda não realizada.
- A imagem base ficou em 3838 × 2160 por preservar a proporção original; o renderizador a compõe em um arquivo final de 3840 × 2160 com as camadas. O teste do download verifica as dimensões finais.
- Resultados e recorte comparativo privados em `.local/upscale-validation`. Script reproduzível: `node scripts/benchmark-upscale.mjs` (sem chamadas pagas).

Inspeção do recorte facial: bordas de cabelo/barba ficaram mais definidas, com suavização perceptível de textura da pele. Isso não comprova fidelidade de uma pessoa real. A imagem é uma demonstração sintética; falta uma bateria com fotografias autorizadas e casos de gameplay/texto incorporado antes de prometer qualidade geral. O modo convencional permanece a escolha inicial.

## O que não está nesta entrega

Máscara de proteção por região, execução neural no navegador, 8K, isolamento multiusuário e infraestrutura de produção. Não há treinamento de modelo exclusivo. O método próprio é a composição por camadas e o fluxo integrado; a atribuição do modelo aberto foi preservada em `third-party/Real-ESRGAN-LICENSE.txt`.

Fontes oficiais: https://github.com/xinntao/Real-ESRGAN ; https://github.com/xinntao/Real-ESRGAN-ncnn-vulkan .
