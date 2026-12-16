# Histórico de mudanças

Registro detalhado de cada entrega do Thumbnail Studio, do mais recente ao mais antigo.


## Prontidão do site · 15/12/2026

- **404 personalizada:** quadro de thumbnail "Sumiu do feed?", endereço pedido, atalhos com ícone para cada seção e `noindex` enquanto aberta. Cobre caminhos e `?view=` desconhecidos. Teste em `tests/not-found.spec.ts`.
- **SEO no build** (`scripts/seo-plugin.mjs`): com `SITE_URL=https://seu-dominio npm run build`, gera `sitemap.xml` só das páginas públicas, `robots.txt` com `Sitemap:`, `canonical`, `og:url` e `og:image` absolutos. Sem `SITE_URL`, avisa e não inventa domínio. Também copia `index.html` para `404.html`, para hosts estáticos sem reescrita. Testes em `tests/unit/seo.mjs`.
- **Testes de interface:** `npm test` agora usa a configuração isolada da auditoria (`design/auditoria-integral/qa-final-playwright.config.ts`, porta 5186, sem rede externa), que é a que os specs esperam. O welcome vem marcado como respondido. `npm run test:quick` mantém a configuração antiga.
- **CI** (`.github/workflows/ci.yml`): tipos, build, API, unidade e conta em cada push e PR.
- **Toque no celular:** links do rodapé com 44 px de altura. Auditoria em 360, 390, 768, 1024 e 1440 px sem rolagem horizontal em nenhuma rota.
- **LGPD:** migração `delete_my_account` conferida no Supabase. Apagar o usuário remove perfil e créditos em cascata.
- **Plano mestre:** [design/plano-mestre-lancamento-v1.md](design/plano-mestre-lancamento-v1.md), com roadmap por fases, funções novas, fluxos, posicionamento, marketing, distribuição, segurança e estabilidade.

## Site v2, welcome e páginas temáticas · 14/12/2026 (tarde)

- **Landing:** hero em tela cheia com thumbnails montadas no próprio canvas (foto de banco do Unsplash + manchete com contorno; `title`/`accent`/`font` em `EdgeBlurMarqueeImage`). "Como funciona" com imagem fixa que muda a cada passo da rolagem e bento de recursos com mini-demonstrações. Anel orbital removido (landing e painel). Ilustrações usam `burger-demo.png` (sintética, sem pessoa real).
- **Welcome de primeira visita** (`src/components/home/Welcome.tsx`, `src/lib/welcome.ts`): uso, nichos (até 3, nomes do `themeOrder` do catálogo), países e forma de trabalho. Grava nas preferências do acervo, muda saudação e atalhos do briefing. "Refazer perguntas" na Home. Substitui o aviso de boas-vindas antigo.
- **Home:** trilha de etapas (Descreva · Referência opcional · Gere e edite), passo de referência explicado, dica de envio e aviso de rascunho como toast. Botão demo renomeado para "Testar com imagem demo".
- **Seletor de modelo:** cada modelo diz para que trabalho serve. Só o Flare foi testado aqui; o resto vem da documentação do fornecedor e está marcado assim.
- **Páginas próprias:** Planos (medidor de créditos, comparação, regras), Ajuda (busca que ignora acentos, tópicos), Privacidade (`/?view=privacidade`, diagrama do caminho dos dados) e Termos (`/?view=termos`), ambas com índice que acompanha a leitura. `/?view=legal` continua funcionando e redireciona.
- **Testes:** `playwright.config.ts` marca o welcome como respondido; `tests/welcome.spec.ts` cobre o fluxo.

## Carcaça do site, LGPD e login · 14/12/2026

- **Páginas novas:** landing (`/?view=inicio`), planos (`precos`), ajuda (`ajuda`), entrada com aceite dos termos (`entrar`), privacidade e termos (`legal`, rascunho para revisão jurídica) e 404 para endereços desconhecidos. Rodapé em todas as telas, boas-vindas no primeiro acesso e aviso de créditos acabando.
- **Direitos do titular (LGPD):** em Ajustes › Dados, baixar meus dados (JSON), apagar dados deste navegador (inclui cópias no servidor) e excluir conta (RPC `delete_my_account`, migração em `supabase/migrations/`). Ações destrutivas exigem digitar EXCLUIR.
- **Login Google:** só inicia depois do aceite dos termos vigentes (`site.termsVersion`). Projeto Google Cloud `thumbnail-studio-517707`, app em modo de teste; client ID/secret ficam somente no painel do Supabase.
- **Compartilhamento e PWA:** metatags Open Graph, `og-image.png`, ícones, `manifest.webmanifest`, `robots.txt`. Regerar com `node scripts/build-site-assets.mjs`.
- **Pendências do proprietário:** dados do controlador e e-mail do encarregado em `src/components/Legal.tsx`; e-mail de suporte e redes em `src/lib/site.ts`; preços em `plans` (`src/lib/site.ts`); domínio para sitemap e URL absoluta da imagem OG. A vitrine da landing espera resultados próprios autorizados: não usar thumbnails de terceiros em página pública.

## Curadoria da abertura · 28/10/2026

O carrossel inicial combina estilos sugeridos com imagens do acervo local, em rodízio entre canais. São carregadas somente as prévias próximas da posição atual. Na configuração padrão revisada, o navegador exibiu 605 opções, de um acervo de 1.539 registros. A quantidade acompanha as preferências de feed. Sugestões de Japão/China e conteúdo culinário não aprovado são filtrados por metadados/termos; comida depende de aprovação individual `foodArtApproved`. Os exemplos históricos de hambúrguer e aventura com ambientação rejeitada saíram das sugestões; materiais e projetos anteriores foram preservados. Ver `design/auditoria-integral/home-curadoria.md`.

Para revisar visualmente o acervo sem credenciais ou geração paga, `node scripts/review-api.mjs` inicia a API em 127.0.0.1:5175 sem ler `.env.local`; execute a interface com `npm run dev:web` em outro terminal. Não rode duas APIs na mesma porta. Esse modo não é a configuração de produção.

## Nova home, coleção de referências e efeitos · 12/10/2026

**Coleção pessoal.** Qualquer referência (os 5 estilos do estúdio e as thumbnails do acervo dos canais) pode ser **favoritada** (coração), **salva** (marcador) e organizada em **pastas criadas pelo usuário** (nome de até 40 caracteres, 6 cores, até 24 pastas). Uma referência pode estar em várias pastas; excluir uma pasta nunca exclui as referências. Também é possível arrastar um cartão até a pasta (mouse) ou usar o marcador (teclado e celular). Tudo fica em `localStorage` (`ts-collection-v1`), só neste navegador. Os favoritos antigos (`ts-reference-favorites`) são migrados automaticamente e a chave antiga é preservada. Salvar, favoritar e navegar não geram imagem nem cobram. Código: `src/lib/collection.ts`.

**Home refeita.** Biblioteca única com barra de coleções (Tudo, Estilos, Acervo dos canais, Favoritas, Salvas e as pastas), busca, filtros por nicho e por canal, ordenação, modo Leque (aprovado) ou Grade, prévia ampliada com navegação, atalho **F** para favoritar o cartão em foco, faixa "Continue de onde parou" com os últimos projetos, ideias para começar o briefing e indicador de progresso. A grade mostra 12 itens por vez ("Mostrar mais").

**Importação por @.** Em Referências, o campo pede só o `@` do canal (ex.: `@AM3NlC`; sem o `@` também funciona). Nome de exibição com espaços é recusado com explicação. Links de vídeo e playlist continuam aceitos. Código: `src/lib/channel.ts`.

**Efeitos (componentes adaptados do 21st.dev, paleta e identidade mantidas).** Holofote que segue o ponteiro nos cartões e painéis (`Spotlight Card`), feixe de luz no contorno do briefing (`Border Beam`), botão cintilante em "Gerar com IA" (`Shimmer Button`), contador nas estatísticas (`Number Ticker`), título que entra desfocado (`Blur Out Up`), grade de fundo (`Animated Grid`), pílula deslizante no menu e sublinhado deslizante nas abas do editor. Tudo é lento, só `transform`/`opacity`/gradientes, fica parado em telas pequenas e é **desligado com movimento reduzido**. Código em `src/components/fx/` e `src/fx.css`. Dependências novas: `motion`, `clsx`, `tailwind-merge`. Antes de publicar, revisar a licença de cada componente de origem.

Testes: `tests/collection.spec.ts` (lógica da coleção, pastas, persistência, migração, arrastar, nenhuma chamada paga) e `tests/library.spec.ts` (entrada por @).

## Edição direta e nova interface · 11/10/2026

No canvas do editor, a camada selecionada tem alças reais: **cantos** escalam (texto, formas e logo), **laterais** mudam a largura do texto, a **alça superior** gira (Shift trava em passos de 15°, com ímã em 0/45/90°) e **dois dedos** escalam e giram (Ctrl + roda no trackpad também escala). O arrasto mostra o resultado ao vivo, imanta no centro e vira um único passo de desfazer. Atalhos: setas movem (Shift = 10 px), + e − escalam, [ ] giram, Delete exclui, Ctrl+D duplica, Ctrl+Y refaz, Esc desmarca.

Novo: rotação, opacidade e brilho no texto; **Formas** (seta, círculo, retângulo, explosão, estrela, sublinhado); ajustes de **imagem** (contraste, saturação, luminosidade, calor, vinheta); **guias** de terços, margem segura e área aproximada do indicador de duração do YouTube (não são exportadas). Tamanho do texto agora vai de 18 a 280 px. A tela usa ícones de aplicativo em estilo iOS (glifos Lucide, nenhum recurso da Apple), cabeçalho fixo, fundo animado leve e transição nativa entre telas, tudo desligado com movimento reduzido.

Correções: vulnerabilidade do `sharp`, negrito sintético em 8 fontes no canvas, histórico de desfazer consumido por sliders, contraste ignorado no Safari. Raio-x completo, riscos e pendências em [raio-x-2026-10-11.md](design/raio-x-2026-10-11.md). Testes: `tests/transform.spec.ts`.

## Correção por área · 05/10/2026

Em projetos gerados por IA, **Selecionar área para IA** (embaixo da imagem) permite pintar com pincel/borracha, ou usar atalhos de região (metades, topo, base, centro, compatíveis com teclado) para indicar a parte que a IA pode mudar. A correção continua exigindo confirmação e custo igual ao de uma correção comum. O servidor envia a máscara à OpenAI (campo `mask`), descreve a região no prompt (também para o Google) e **recompõe o resultado sobre a imagem original**: fora da área selecionada os pixels permanecem os da versão anterior, com transição suave de poucos pixels dentro da borda. Áreas menores que 0,5% ou maiores que 90% são recusadas antes de reservar orçamento. **Proteger rosto** marca regiões que a IA nunca recebe para alteração (a máscara enviada é a área menos a proteção; sem área pintada vale a imagem inteira exceto a zona protegida). Ao abrir a ferramenta, os rostos são detectados e protegidos automaticamente por um modelo local (sem custo, a imagem não sai do computador); a marcação pode ser ajustada à mão e a detecção pode falhar com rostos pequenos, de perfil ou cobertos. Versões ficam registradas como "Correção por IA em área". Detalhes e limites em [correcao-por-area-v1.md](design/correcao-por-area-v1.md).

Testes: `npm run test:api` (máscara, recomposição, orçamento) e `tests/area-edit.spec.ts` (desktop e celular, respostas simuladas). Os testes automatizados não fazem chamadas pagas; teste real com foto autorizada (05/10/2026): fora da área, 0 pixels alterados; **com o rosto dentro da área, a identidade não foi preservada**. Use a área para fundo e objetos, não para o rosto. Ver design/validacao-qualidade.md.

## Upscale por camadas · 30/09/2026

No editor, abra **Baixar** para exportar em 720p, 1080p, 1440p ou **4K UHD (3840 × 2160)**. Ampliação convencional e super-resolução local com Real-ESRGAN, sem créditos de API, com comparação antes/depois, zoom 100%, cancelamento e reaproveitamento da imagem base. Textos editáveis são desenhados na resolução final; originais e versões são preservados. O modelo local já foi instalado neste computador. Novas gerações preservam também a fonte na resolução recebida. [Funcionamento, instalação e validação](design/upscale-entrega-v1.md).

Testes: `npm run test:upscale`. Benchmark offline: `npm run benchmark:upscale`. O modo neural pode alterar detalhes e exige revisão; não promete recuperação fiel nem identidade infalível.

## Referências estudadas · 30/09/2026

Primeira amostra importada: seis thumbnails de Léo Stronda e seis do Canal Foco, com estudo individual de composição, cor, luz, recorte, textura e tipografia. O estudo aparece no acervo e na seleção; a tela inicial oferece imagens dos canais com filtro e paginação. A referência escolhida fornece também uma receita de acabamento ao gerador. Receitas propostas, ainda sem validação por geração. Fly Media e os dois nomes cortados aguardam identificação. [Fontes, escopo e critérios de comparação](design/estudo-canais-2026-09-30.md).

## Revisão de experiência · 25/09/2026

Correções da revisão de UI/UX implementadas: rascunho persistente com anexos, navegação por URL, exclusão confirmada no acervo, seleção visual de inspiração, abas reais de estilos/ajustes, prévia móvel durante a edição, fontes sem corte e comparação antes de restaurar versões. Salvamento só confirma após gravação e protege a saída quando há alterações pendentes. Veja [entrega e validação](design/correcoes-ui-ux-2026-09-25.md).

Protótipo independente do gerador e editor de thumbnails. Interface em português, grafite e coral, baseada na tela inicial v3 e no editor v2 aprovados.

## Executar

**Proteção de requisições da API local:** todas as rotas passam por limites globais por processo: 600 requisições em janela móvel de um minuto, 120 em dez segundos e até 16 respostas em andamento. Excedentes recebem HTTP 429 e `Retry-After`; o bloqueio acontece antes de ler o corpo, autenticar no Supabase ou acessar imagens. Tentativas sem autorização também contam. Configuração em `.env.example`: `API_RATE_LIMIT_PER_MINUTE`, `API_RATE_LIMIT_BURST` e `API_MAX_IN_FLIGHT` (inteiros positivos). Continuam valendo os limites específicos de geração/importação/upscale. O servidor limita ainda a 64 conexões e 100 pedidos por conexão. Os contadores ficam em memória e reiniciam com o processo; não são proteção distribuída contra DDoS. A interface Vite não usa esse limitador de API. A publicação requer proteção de borda e configuração apropriada ao ambiente.

```sh
npm install
npm run dev
```

Abra http://127.0.0.1:5174. O comando inicia também a API local em 127.0.0.1:5175. A porta da interface é fixa para preservar o mesmo armazenamento entre sessões. Para verificar a compilação: `npm run build`. Para os testes: `npm test` (Chrome instalado; perfis isolados de desktop e celular emulado) e `npm run test:api` (contratos de fornecedor e proteções, sem chamadas pagas).

## O que funciona

- Descrição obrigatória, título opcional, anexos de fotos, frames e roteiro TXT/MD.
- Carrossel principal em leque com filtros e favoritos. Exploração circular adicional, com alternativa em grade. Gestos e apresentação simplificados no celular, respeitando movimento reduzido.
- Seleção explícita de referência e confirmação antes de abrir a imagem de demonstração.
- Editor de texto com 24 fontes e oito estilos: Impacto, 3D sólido, Papel recortado, Arcade, Faixa editorial, Marker, Cromado e Adesivo. Busca, filtros e favoritos.
- Camadas, cores, contorno, sombra, profundidade 3D, espaçamento, posição, alinhamento e largura. Movimentação na imagem e controles alternativos.
- Upload, posição, tamanho e remoção de logo.
- Desfazer/refazer, versões, restauração, comparação e prévia de leitura em tamanho pequeno.
- Exportação real em PNG/JPG, 1280 × 720, usando o mesmo renderizador do editor.
- Projetos salvos localmente em IndexedDB, reabertura e exclusão. Favoritos em localStorage.

## O que é demonstrativo

O botão Criar thumbnail demo usa uma imagem pronta, não chama IA nem consome créditos. A descrição organiza o projeto e a referência determina o exemplo. O aplicativo explica isso antes da criação e dentro do editor.

O botão Gerar com IA é um caminho separado, implementado com adaptadores OpenAI e Google, bloqueado até configurar credencial e orçamento em `.env.local`. Faz uma imagem por confirmação, usa briefing e anexos, e permite escolher Com texto (letras incorporadas pela IA) ou Sem texto. Nos dois modos, novas camadas editáveis podem ser adicionadas no editor. Os contratos foram testados com respostas simuladas. Em 17/09 foram enviados dois pedidos reais, ambos recusados por cota ou limite de uso, sem imagens entregues. Veja [Teste real das credenciais](design/teste-real-credenciais.md). A referência da biblioteca fornece uma receita de composição; a imagem dessa biblioteca não é enviada ao fornecedor.

O chat reconhece apenas quatro ajustes locais: mais contraste, tons quentes, texto 3D e texto recorte. Outros pedidos recebem uma explicação de que a geração ainda não está conectada. Não existe execução de comandos do usuário.

Texto incorporado nas imagens de referência é parte da própria imagem. Somente as novas camadas são editáveis. As imagens menores preservam sua proporção e não recebem upscale generativo.

## Armazenamento e limites

No modo demo, materiais permanecem no navegador. No modo real, descrição e anexos são enviados ao servidor local e ao fornecedor após confirmação. Não há conta ou sincronização: os projetos pertencem ao perfil do navegador deste dispositivo. Limpar os dados do site remove esses projetos. Resultados de geração também têm uma cópia privada em `.local/`, excluída ao remover o projeto pela interface. O registro mínimo de consumo permanece. Limpar o navegador não remove automaticamente arquivos do servidor. Use a exportação para guardar a imagem final; ela não é um backup editável do projeto.

Imagens PNG/JPG/WebP: até 8 MB e 40 megapixels, decodificadas e regravadas localmente com lado máximo de 1600 px. Até seis anexos, roteiro TXT/MD de até 200 KB, oito camadas de texto, vinte versões e cinquenta passos de desfazer. Esses limites são do protótipo, não de planos comerciais. Não há antivírus nem garantia de segurança de produção.

## Organização

- `src/components/Home.tsx`: abertura, faixa de projetos recentes e briefing; `src/components/home/`: biblioteca (explorador, pastas, diálogos).
- `src/components/Editor.tsx`: edição, versões e exportação.
- `src/components/SceneCanvas.tsx`: apresentação e seleção no canvas.
- `src/lib/renderer.ts`: renderizador compartilhado entre visualização e arquivo exportado.
- `src/lib/model.ts`: modelos de dados, referências, fontes e estilos.
- `src/lib/storage.ts`: persistência local e leitura de arquivos.
- `tests/`: cenários completos em navegador.
- `public/assets/`: imagens demonstrativas.
- `design/`: documentos, imagens aprovadas e versões anteriores preservadas.
- `references/`: materiais originais do usuário, com procedência em `manifesto-origens.json`.

Aplicação React + TypeScript + Vite, CSS com Tailwind disponível, GSAP para a exploração circular e fontes locais. `components.json` registra a estrutura compatível para componentes locais. Backend Node para testes de geração, limitado a loopback. Credenciais, resultados e registro de consumo não entram nos assets públicos.

API: `server/`. Inicialização conjunta: `scripts/dev.mjs`. `npm run benchmark` mostra o plano de comparação sem gerar. Leia a configuração e os limites em [Geração e fornecedores](design/fornecedores-geracao.md) antes de executar uma rodada paga. Reservas locais não são garantias de teto na fatura; pedidos incertos não são repetidos automaticamente.

## Documentos de continuidade

- [Documento consolidado](design/projeto-consolidado-v1.md)
- [Tela inicial aprovada v3](design/tela-inicial-v3.png)
- [Editor aprovado v2](design/editor-v2.png)
- [Fluxo do editor](design/editor-fluxo-v1.md)
- [Revisão de UI e UX](design/revisao-ui-ux-v3.md)
- [Entrega do protótipo e próximas etapas](design/prototipo-funcional.md)
- [Integração e comparação de fornecedores](design/fornecedores-geracao.md)

Nome e marca continuam provisórios. PT/EN/ES são os idiomas pretendidos para a fase futura. Este protótipo não está publicado e não representa um SaaS pronto para usuários pagantes. A integração real ainda requer a chave particular do proprietário e um limite de gasto autorizado.

## Primeiro teste real concluído

Após adicionar saldo à OpenAI, uma geração econômica foi concluída em 11,67 s, com custo estimado de US$0,00525. A imagem desrespeitou a instrução de não incluir pessoas. Detalhes e limitações em [Teste econômico](design/teste-economico-openai.md). Novos pedidos estão bloqueados pelo limite de três tentativas totais para preservar o saldo.

## Texto na geração

Em Gerar com IA, escolha Sem texto ou Com texto. Com texto exige uma frase de até 120 caracteres, separada do título do vídeo. A escolha e a frase são salvas no rascunho e preservadas ao retomar um pedido. O servidor valida os campos antes de reservar orçamento e orienta o fornecedor conforme o modo.

Texto integrado pela IA faz parte dos pixels, não das camadas editáveis. Sua edição por IA ainda não foi implementada. Novos textos manuais funcionam nos dois modos, sem chamadas externas. Conferir a grafia do resultado: a orientação não garante reprodução perfeita.

Validação desta mudança: testes offline do servidor e fluxo com respostas simuladas em desktop e celular, incluindo retomada e adição de texto. Nenhuma geração paga foi feita para validar esta mudança; limites de orçamento preservados.

Atualização de limite: usuário autorizou novo teste manual. Teto local US$5, quatro pedidos totais (uma nova tentativa). Em qualidade low, OpenAI reserva US$0,50 por pedido, sem promessa de preço/teto faturado. O teste concluído passou de reserva US$2 para estimativa US$0,00525; backup e nota contábil preservados. As duas recusas continuam reservadas.

## Biblioteca de referências e importação

Abra Referências no menu. Cole até 10 links HTTPS de vídeos, playlists ou canais (@handle e /channel/ID) e escolha de 1 a 50 itens no total por coleta. Conectores: yt-dlp local e YouTube Data API v3. A coleta não usa OpenAI nem baixa vídeos. Busca por título/canal, paginação, origem e remoção estão disponíveis. Não confundir importação com envio da referência visual ao gerador: as imagens deste acervo ainda são material de consulta, não são enviadas automaticamente à IA.

- yt-dlp instalado isoladamente em `.tools/python`. Reinstalar: `python -m pip install --target .tools/python yt-dlp==2026.8.19`. Executável opcional: `YTDLP_PYTHON`. Sem cookies de navegador, comandos arbitrários ou configurações externas; argumentos fixos e subprocesso sem shell.
- API oficial: defina `YOUTUBE_API_KEY` em `.env.local` e habilite YouTube Data API v3 no projeto Google. Reinicie o servidor. Não reutilizamos automaticamente a chave Gemini. O conector consulta vídeos, playlists e a playlist uploads dos canais; usa a cota YouTube. Sem chave, a opção é exibida como indisponível.
- Dados privados em `.local/references`: WebP até 960px e índice com ID, título, canal, origem, data e tamanho. Limites locais: 500 imagens ou 100 MB; uma coleta por vez. Duplicatas por ID de vídeo. Resultados parciais persistem; reiniciar interrompe a coleta, que pode ser refeita com deduplicação.
- Rotas `/api/generation/library` e `/api/generation/library/:videoId`, protegidas pela sessão local, origem e loopback. Prévia por download autenticado; não usa token na URL. Origens normalizadas; thumbnails recebidas de host fixo, sem redirects e decodificadas antes de salvar. `.local` e `.tools` bloqueados no Vite.
- Validação real: uma thumbnail do canal AM3NlC importada com yt-dlp, vídeo `ub_RkhKhwFw`. API oficial verificada por testes de contrato; teste real depende da chave ainda ausente.
- Armazenamento é local e compartilhado pelo proprietário deste protótipo; não implementa contas multiusuário. Publicação futura exige definir direitos de uso e tratamento/atualização dos dados da API.

Fontes: https://developers.google.com/youtube/v3/docs/channels/list ; https://developers.google.com/youtube/v3/docs/playlistItems/list ; https://github.com/yt-dlp/yt-dlp .

## Estado atual · uso diário · 19/09/2026

Este registro substitui as limitações históricas acima sobre chat e referências. Geração real é a ação principal. Na confirmação é possível escolher uma imagem importada do acervo: o backend carrega e normaliza essa imagem, que chega ao fornecedor como inspiração de estilo, sem ser uma foto de identidade.

Projetos gerados oferecem correção por IA no chat. Cada correção exige confirmação, envia imagem base e materiais, preserva textos/logo manuais e guarda versões anterior e nova. O rascunho persistido tem UUID idempotente; recarregar permite retomar sem outro pedido. Se a página fechar antes do envio, a retomada envia o mesmo UUID. Falhas podem manter a versão anterior; resultados incertos continuam reservados. Durante a correção, o editor fica protegido contra alterações concorrentes. Limite de 20 versões; um pedido de edição precisa de espaço para duas versões.

O modo GENERATION_BUDGET_ONLY=true remove a barreira de contagem cumulativa, mas mantém habilitação explícita, limite de dólares, uma geração por vez e limite de requisições por minuto. O orçamento configurado continua US$5; qualidade low. Reservas pendentes, estimativas de uso e cobrança confirmada aparecem separadamente. Apenas os modelos OpenAI 2.5 com detalhamento completo de uso têm estimativa automática nesta versão. Outros usos ficam reservados. Nenhuma integração de fatura está ativa: não chamar estimativa de cobrança confirmada. As duas recusas antigas permanecem reservadas até conciliação.

Testes: referências/edição enviadas na ordem correta, idempotência, orçamento, retomada de edição após reload, preservação de camadas e versões em desktop/celular. Esses testes usam respostas simuladas e não certificam qualidade visual.

Estrutura proposta para o beta: [arquitetura-beta-privado.md](design/arquitetura-beta-privado.md). Validação visual: [validacao-qualidade.md](design/validacao-qualidade.md). Ainda não foram implementados login, isolamento multiusuário, banco/arquivos na nuvem, fila distribuída, assinatura, antivírus ou publicação. Não expor o servidor local à internet.

Teste visual real adicional: uma geração com texto e uma correção, aproximadamente 15 s e 14 s, estimativa total US$ 0,035865 (não faturamento confirmado). Texto preservado; correção alterou detalhes faciais indevidamente. Continuidade estrita de identidade ainda não aprovada. Evidências privadas e critérios em design/validacao-qualidade.md. Não houve bateria paga de gameplay ou foto pessoal.

## Banco de fontes

No editor, selecione uma camada e abra Banco de fontes. São 24 famílias, com busca por nome/uso, categorias, favoritos locais, prévia da frase e sugestões de combinação. A escolha conserva cor e efeito; exportação espera o carregamento da fonte. Fontes locais e licenças incluídas no projeto. Detalhes em [banco-fontes.md](design/banco-fontes.md).
