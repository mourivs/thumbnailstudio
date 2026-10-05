# Thumbnail Studio

Documento de definição do produto · versão 1 · 16 de setembro de 2026

**Nome provisório.** Projeto independente do site Pistaccio Royale. Este documento consolida a conversa de definição; não representa software já implementado, fornecedores contratados ou validação de desempenho.

## 1. Objetivo do produto

Criar um SaaS de thumbnails para YouTube que transforme conhecimento de composição, prompts e acabamento em uma experiência simples. O usuário descreve um vídeo, fornece materiais quando necessário, escolhe uma direção visual e recebe uma única thumbnail trabalhada, com edição e histórico.

O diferencial pretendido combina direção visual, referências fáceis de escolher, fidelidade de pessoas e refinamento adaptado a cada canal. O produto deve aprender com escolhas e correções aprovadas, sem exigir que o usuário escreva prompts técnicos.

“Mais viral” é uma ambição de resultado, não uma garantia. Qualidade visual, preferência do usuário e desempenho publicado são medidas distintas. A próxima versão pode ser pior; comparação e recuperação de versões são essenciais.

## 2. Decisões confirmadas

| Tema | Decisão |
| --- | --- |
| Nichos iniciais | Gameplay, IRL e vlog |
| Idiomas de interesse | Português, inglês e espanhol |
| Entrada obrigatória | Descrição curta do vídeo |
| Materiais opcionais | Título, fotos, personagens, frames e roteiro |
| Pessoas | Não é obrigatório incluir rosto na thumbnail |
| Ideação | Sugestões em texto e referências existentes antes da geração |
| Geração | Uma imagem por pedido, priorizando qualidade |
| Referências | Biblioteca curada pelo proprietário, ampliada ao longo do tempo |
| Modos criativos | Composição pronta ou inspiração de estilo para nova composição |
| Personalização | Aprender com favoritos, aprovações, rejeições e correções |
| Editor inicial | Texto, estilos de texto, logo, chat, versões, desfazer, download e prévia pequena |
| Experiência | Tela inicial atraente que se transforma em editor após a geração |
| Dispositivos | Desktop completo; celular mais leve, com capacidade de concluir a mesma tarefa |
| Privacidade | Arquivos privados por conta; projetos mantidos até exclusão pelo usuário |
| Galeria | Publicação voluntária de resultados |
| Monetização pretendida | Três assinaturas com créditos mensais e compra adicional |
| Lançamento | Primeiro teste privado; depois cadastro aberto com limite de novos usuários |
| Tempo desejado | Até cinco minutos por thumbnail; explicar atrasos de forma clara |
| Meta comercial | 100 usuários até o fim de 2026; tipo de usuário ainda pendente |

Não há um único perfil comercial escolhido. Os primeiros testes podem envolver o próprio fundador, canais aos quais tem acesso e um caso na empresa onde trabalha. Divulgação futura pode incluir trabalho próprio, criativos e tráfego pago.

## 3. Fluxo principal

1. Entrar no espaço privado e iniciar um projeto.
2. Descrever o vídeo. Informar, opcionalmente, título e o momento que merece destaque.
3. Anexar fotos, frames e roteiro. Especificar o papel de cada material: pessoa, cenário, objeto ou referência visual.
4. Escolher nicho e explorar referências. Sugestões podem usar o briefing, sem gerar três imagens antecipadamente.
5. Confirmar uma referência e a direção criativa. Diferenciar o card apenas em visualização do card selecionado.
6. Conferir custo e confirmar a geração de uma imagem.
7. Acompanhar o andamento com informação verdadeira de estado; não exibir progresso fictício.
8. Receber a imagem no editor, ajustar texto e logo ou solicitar uma alteração pelo chat.
9. Comparar a nova versão com a anterior, aprovar ou recuperar uma versão.
10. Salvar e baixar. Publicar na galeria somente por ação explícita.

Exemplo: “Viajei ao Japão e encontrei um hambúrguer preto”. O usuário pode juntar um frame do alimento, uma foto própria e uma referência de descoberta surpreendente. A composição conecta a pessoa ao acontecimento do vídeo.

Selecionar uma referência, favoritar e navegar não deve disparar geração de imagem. Pedidos de IA textual ainda podem ter custo operacional, mesmo que não sejam cobrados como uma geração de imagem.

## 4. Identidade e fidelidade

**Regra do usuário:** preservar rosto, características físicas e identidade reconhecível. Pode alterar expressão, roupa, cenário e estilização compatível com essa preservação.

Essa regra precisa de avaliação prática. Uma frase no prompt não assegura identidade exata. Distorção facial relevante é falha de qualidade e deve permitir rejeitar o resultado.

Proposta de implementação futura: manter a foto original disponível como referência privada, registrar alterações autorizadas e comparar versões com o material de origem. Preservar trechos da foto original quando a composição permitir, em vez de reconstruir tudo.

Transformações que modificam anatomia, como converter a pessoa em figura de brinquedo, ficam pendentes por conflito com a regra principal. Efeitos de cenário com pessoa preservada são candidatos mais adequados ao início.

Para texto, logo, carta ou produto que precise aparecer exatamente, preferir arquivo original ou camada editável. A imagem gerada não deve ser a única fonte de uma informação que precisa ser fiel.

## 5. Biblioteca de referências

### Famílias de composição identificadas

| Família | Exemplo recebido | Intenção visual |
| --- | --- | --- |
| Reação e acontecimento | “15 BONUS” e “R$30.000” | Pessoa e evento dividem a atenção |
| Interação entre personagens | Operador tático carregando jogador | Humor e história transmitidos pela pose |
| Manchete e pessoas | Podcast GTA | Texto dominante, pessoas laterais e assunto central |
| Objeto em destaque | “Carta impossível” | Objeto próximo, expressão e indicação visual |
| Descoberta surpreendente | Hambúrguer preto | Produto marcante, escala e contraste de cores |
| Aventura imersiva | Bicicleta e cachoeira | Perspectiva, ação e paisagem |

Essas famílias são uma classificação inicial proposta, não seis receitas inflexíveis. Rosto grande, saturação intensa ou expressão exagerada não devem ser obrigatórios em todos os estilos. Referências de podcast e slots não ampliam automaticamente o escopo de nichos do MVP.

### Tratamentos recebidos

- Refinamento de nitidez, pele e iluminação de retrato.
- Contraluz, estúdio branco e separação entre pessoa e cenário.
- Transformação do fundo em blocos, peças ou movimento fluido.
- Estilização completa em pixel art, jogo ou brinquedo, sujeita às regras de identidade.
- Composição de pessoas a partir de fotos distintas.

Cada tratamento deve especificar sua região de aplicação: pessoa, fundo, objeto ou cena completa. Evitar uma sequência automática de efeitos pagos em todas as imagens.

### Organização proposta

Guardar origem, imagem de prévia, nicho, composição, características visuais, visibilidade, proprietário, anotações e receita associada. Separar referências editoriais de assets autorizados para reutilização.

O usuário poderá indicar canais de inspiração e escolher quais características quer aproveitar. Importar links, playlists e canais é intenção do produto; método, limites e permissões precisam de investigação antes da integração.

Um bot de coleta diária é uma possibilidade futura. Não foi implementado nem autorizado a operar nesta etapa.

### Canais enviados

- https://www.youtube.com/channel/UCbIV7t22dH_d75fv1GP56zA
- https://www.youtube.com/@NickDiGiovanni
- https://www.youtube.com/@Bladexzd
- https://www.youtube.com/@AM3NlC/videos

Os links foram recebidos como referências. Não houve auditoria dos canais nem confirmação de métricas. A análise visual feita nesta conversa utilizou as imagens enviadas.

## 6. Direção visual e tela inicial

Direção desejada: profissional suave, limpa, elegante e ligada ao universo de edição. As referências de interface fornecidas mostram fundos escuros, painéis discretos, bordas finas e luz localizada.

**Proposta para o primeiro conceito, ainda sujeita à avaliação:** grafite como base, coral suave como destaque e tipografia sem serifa. As cores fortes ficam principalmente nas thumbnails. Nome provisório: Thumbnail Studio. Português será usado no primeiro conceito; o idioma padrão do produto não está fechado.

Estrutura da tela:

1. Navegação lateral compacta: Criar, Meus projetos, Referências, Favoritos e Galeria.
2. Título de boas-vindas à criação e campo principal de descrição.
3. Título opcional e anexos: Fotos, Frames do vídeo e Roteiro.
4. Seleção de nicho, indicação de privacidade e ação Gerar thumbnail.
5. Carrossel em leque para escolher a referência.
6. Exploração circular opcional mais abaixo.

A navegação ilustrada não significa que todas as áreas estarão completas no primeiro teste. Recursos futuros não devem aparecer como operantes na implementação.

### Carrossel em leque

Base recebida: `card-fan-carousel.tsx`. Adaptação proposta para até cinco imagens horizontais 16:9 no desktop, com centro totalmente legível e laterais levemente inclinadas. Nome, descrição e ação fora da imagem. Separar exploração, favorito e confirmação.

No celular: faixa horizontal com encaixe entre cards, toque e botões. Com movimento reduzido: navegação instantânea. Animações discretas e interrompíveis, sem reprodução automática.

### Carrossel circular

Base recebida: `circular-split-roll.tsx`. Títulos em um arco e thumbnails em outro, sincronizados. Controles fixos e escolha explícita. É uma seção de descoberta opcional, não uma etapa obrigatória para gerar.

Limitar a extensão da rolagem e oferecer visualização em grade. No celular ou com movimento reduzido, mostrar cards estáticos ou faixa horizontal. Não inicializar fixação de rolagem em uma apresentação escondida.

### Desempenho dos dois componentes

Usar prévias dimensionadas, carregar somente conjuntos pequenos e vizinhos necessários, remover imagens base64 embutidas e preservar 16:9. Dimensionar a apresentação pelo espaço disponível. Encerrar eventos e animações ao mudar de modo. Oferecer teclado, foco visível e acesso equivalente sem animação.

## 7. Escopo do primeiro MVP privado

Objetivo de validação: o fundador conseguir produzir, corrigir e exportar uma thumbnail de um vídeo real, avaliando qualidade e custo no uso diário.

### Jornada mínima completa

- Acesso privado do fundador.
- Projeto com descrição, título opcional e anexos.
- Pequena biblioteca curada com seleção de referência.
- Uma geração por confirmação.
- Editor com texto separado, estilos de texto, posição e tamanho, logo e chat.
- Versões preservadas, comparação, recuperação e salvamento.
- Prévia em tamanho pequeno e exportação 16:9.
- Registro de tempo, custo e falhas de cada geração.

Reposicionar a pessoa, trocar fundo e editar uma região específica são candidatos adicionais. Não foram escolhidos como requisitos obrigatórios da primeira versão.

### Etapa pública seguinte

Contas isoladas, limite de novas inscrições, quotas e gastos, processamento de uploads, tratamento de falhas e suporte básico são requisitos de abertura. Cobrança e galeria entram conforme a modalidade de lançamento escolhida; não devem ser simuladas como funcionalidades reais.

O desejo de abrir ao público rapidamente não é uma data de entrega garantida. A passagem do teste privado ao público depende de validação funcional e operacional.

## 8. Geração e aprendizado: arquitetura proposta

Ainda não há fornecedor ou modelo escolhido. A ideia de múltiplas IAs será avaliada pelo ganho real, não por um número obrigatório de modelos.

Responsabilidades propostas:

1. Interpretar briefing, materiais e referência selecionada.
2. Montar instruções de composição e identidade usando receitas versionadas.
3. Gerar ou editar a imagem.
4. Verificar critérios de qualidade e registrar problemas.
5. Compor os elementos editáveis e salvar o resultado.

Essas responsabilidades não exigem uma chamada de IA separada para cada etapa. Evitar repetições automáticas sem limite. Cada pedido terá teto de gasto, tempo e tentativas, a definir após os testes.

Proposta de base: interface web; serviço responsável por autorização e pedidos; fila de geração; banco de projetos e consumo; armazenamento privado de imagens; integração substituível com fornecedores; registro de falhas. A stack final será escolhida depois da validação do fluxo e dos modelos.

Preferências devem resultar de escolhas e correções explícitas. Separação por canal é recomendada, mas a quantidade de canais por conta está pendente. Não tratar memória de preferências como treinamento automático dos modelos.

Guardar versão da receita, fornecedor/modelo, referências usadas, duração, custo informado e avaliação do usuário. Isso permite comparar mudanças. Integração com resultados publicados e testes de desempenho é uma etapa futura.

## 9. Qualidade e critérios de aceitação

- Pessoa reconhecível e fiel às fotos autorizadas.
- História visual ligada ao conteúdo real do vídeo.
- Hierarquia clara e leitura em tamanho pequeno.
- Recortes, mãos, objetos, luz e perspectiva sem defeitos relevantes.
- Cor e acabamento coerentes com a referência escolhida.
- Texto legível e editável, sem depender de nova geração para corrigir palavras.
- Alterações solicitadas aplicadas sem perder desnecessariamente partes aprovadas.
- Versão anterior recuperável.
- Tempo e custo medidos, com meta de até cinco minutos.

Não usar uma nota de “viralidade” como se previsse desempenho. Preferência estética e desempenho real exigem avaliações distintas. Upscale ou termos como “4K” não comprovam recuperação fiel de detalhes.

## 10. Segurança, privacidade e controle de gastos

Os itens abaixo são requisitos propostos para a implementação, não controles já existentes.

### Acesso e dados

Autorizar acesso a cada projeto e arquivo pela conta proprietária. Usar armazenamento privado e acesso temporário quando necessário. Manter credenciais de fornecedores no servidor. Evitar registrar fotos e prompts completos em logs operacionais por padrão.

### Uploads

Aceitar somente formatos necessários. Validar conteúdo, tamanho, dimensões e limites de processamento, não apenas a extensão. Processar arquivos em ambiente restrito, normalizar imagens e remover metadados desnecessários. Definir análise de arquivos e tratamento seguro de roteiros antes da abertura pública.

### Chat e referências externas

O chat cria e edita thumbnails. Trabalha com operações permitidas e validação no servidor. Roteiros, imagens, legendas e páginas externas são conteúdo sem autoridade para alterar regras, revelar segredos ou acessar projetos de outros usuários.

Resistência a prompt injection depende desses limites; não há promessa de risco zero. O modelo não decide sozinho permissões, saldo ou cobranças. Buscar URLs externas exige validação de destino e limites, quando essa função for implementada.

### Pedidos e custos

Aplicar limites por conta, concorrência e orçamento global. Evitar que clique repetido ou nova tentativa duplique um pedido e sua cobrança. Reservar e reconciliar créditos com o resultado final; definir estorno e falhas de forma transparente. Permitir suspensão de novas gerações ao alcançar limites operacionais.

### Exclusão e galeria

Projetos permanecem salvos até exclusão solicitada. Deve existir opção de apagar fotos de referência. Prazo de remoção em backups e fornecedores precisa ser definido e comunicado.

Publicar uma criação é opcional. Proposta: publicar apenas resultado e campos escolhidos, sem fotos originais, roteiro ou conversa. Publicação, reutilização como modelo e uso para melhorar o serviço são permissões distintas. Não pressupor nenhuma delas pelo simples envio de uma imagem.

## 11. Assinaturas e continuidade

Direção confirmada: três níveis com créditos mensais e compra adicional. Preços, quantidades, validade e regras de upgrade estão pendentes.

Proposta: manter uma qualidade base alta em todos os planos e diferenciar volume, armazenamento e organização. O usuário não deseja que o fim dos créditos encerre toda a experiência.

Alternativas para avaliar:

- Manter ajustes manuais e exportação dos projetos existentes disponíveis.
- Oferecer compra de créditos ou mudança de plano com confirmação.
- Considerar pequena reserva de gerações, possivelmente em fila mais lenta, somente se economicamente viável.

A reserva ainda não foi aprovada como recurso. Fila lenta continua tendo custo. Não oferecer geração ilimitada ou cobrança automática de excedentes por suposição.

## 12. Pendências de decisão

| Decisão | Situação |
| --- | --- |
| Nome e marca | Thumbnail Studio é provisório |
| Orçamento de testes e operação | Não informado |
| Meta de 100 usuários | Falta definir cadastrados, frequentes ou pagantes |
| Canais por conta | Quantidade inicial não definida |
| Faixa etária | Público permitido ainda não definido |
| Idioma padrão | Português usado apenas como proposta inicial |
| Modelos e fornecedores | Dependem de testes de qualidade, edição, tempo e custo |
| Créditos esgotados | Alternativa final ainda não escolhida |
| Teste gratuito, preços e limites | Não definidos |
| Retenção e exclusão técnica | Regras de backups, temporários e fornecedores pendentes |
| Caso de teste | Falta um vídeo concreto com materiais autorizados |
| Coleta de canais e playlists | Viabilidade e método ainda não verificados |

## 13. Próximas entregas

1. Avaliar o conceito em imagem da tela inicial, produzido junto deste documento.
2. Ajustar a direção visual e preparar o conceito do editor e do celular.
3. Definir orçamento e caso real para comparar ferramentas de geração.
4. Escolher fornecedores e detalhar custos e limites com evidências dos testes.
5. Implementar a jornada privada em projeto próprio.
6. Validar segurança, operação e critérios de abertura pública.

## 14. Materiais recebidos

- Sete exemplos de thumbnails e prompts descritivos correspondentes.
- Doze imagens de efeitos e tratamento fotográfico.
- Quatro referências de interface escura.
- Dois componentes de carrossel com instruções de integração, tratados como material de referência para adaptação.
- Quatro links de canais do YouTube.

Os seis anexos de texto sobre as sete thumbnails continham o mesmo material. Referências visuais e receitas não constituem comprovação de CTR, licença de reutilização ou demonstração de funcionamento dos fornecedores.

**Registro de status:** definição de produto e conceito visual. Nenhuma aplicação, cobrança, coleta automatizada ou geração de thumbnails de clientes foi implementada nesta entrega.

## 15. Conceito visual entregue

**Feedback posterior do usuário:** a primeira versão aparenta ser leve e genérica, com layout semelhante ao de outras aplicações web. Não considerar esse layout aprovado. As decisões funcionais anteriores permanecem; a composição visual está em revisão.

[Abrir a imagem da tela inicial](tela-inicial-v1.png)

Imagem conceitual criada com a ferramenta integrada de geração de imagens. Nome e coral continuam provisórios. Os conteúdos das thumbnails e o avatar são ilustrativos; não representam resultados comprovados do futuro serviço nem foto verificada do usuário. A imagem estática não demonstra animações, acessibilidade ou funcionamento.

[Prompt da geração](prompt-tela-inicial-v1.txt) · [Prompt do ajuste de composição](prompt-ajuste-tela-inicial-v1.txt)

## 16. Segunda direção visual em avaliação

Proposta de revisão: estúdio fotográfico com navegação horizontal compacta, grande palco de referências em leque e uma área integrada de briefing e materiais. Exploração circular permanece opcional abaixo. A mudança concentra-se na estrutura, escala e hierarquia; mais efeitos não substituem uma composição própria.

Retirar o menu lateral e a sequência de grandes caixas do primeiro conceito. Manter grafite e coral suave nesta avaliação, sem considerar cor ou nome definitivos. A segunda imagem será submetida ao usuário e não deve ser tratada como aprovada antecipadamente.

[Abrir o segundo conceito](tela-inicial-v2.png) · [Prompt da segunda direção](prompt-tela-inicial-v2.txt)

A segunda imagem, criada pela ferramenta integrada de geração de imagens, explora tipografia editorial, maior escala fotográfica e ambientação de estúdio. Os elementos cenográficos e o desenho estático dos carrosséis são exploratórios; comportamento e layout final dependem de avaliação e implementação posteriores.

## 17. Refinamento da direção aprovada

O usuário avaliou a versão 2 como muito melhor e solicitou uma versão mais sofisticada com revisão de UI e UX. Preservar essa direção e revisar clareza de seleção, anexos, campos obrigatórios, custo, contraste e hierarquia. Remover objetos cenográficos que disputem atenção com a criação.

[Revisão de UI e UX para a versão 3](revisao-ui-ux-v3.md)

[Imagem da versão 3](tela-inicial-v3.png) · [Prompt da versão 3](prompt-tela-inicial-v3.txt)

Conceito refinado com geração de imagens integrada. Mostra uma referência confirmada e descrição ainda vazia; por isso a criação aparece indisponível. Na implementação, usar apenas um conjunto de setas por carrossel: a imagem conceitual repetiu os controles laterais e inferiores. Acessibilidade, animação e responsividade ainda dependem de verificação funcional.

## 18. Aprovação visual e editor

O usuário aprovou a versão 3 como direção visual e autorizou avançar à imagem do editor após a geração. Preservar essa identidade nas próximas telas. A aprovação da direção visual não significa validação técnica de animação, acessibilidade ou funcionalidades.

[Fluxo e regras do editor](editor-fluxo-v1.md)

[Imagem do editor](editor-v1.png) · [Prompt do editor](prompt-editor-v1.txt)

Editor conceitual criado com geração de imagens integrada, usando a tela inicial aprovada como referência visual. Estado ilustrado: terceira versão ativa, texto selecionado e controles manuais disponíveis. A imagem está em avaliação e não implica aprovação de implementação.

## 19. Biblioteca tipográfica ampliada

O usuário confirmou a ampliação para estilos Impacto, 3D, Recorte, Gaming, Editorial e Vlog/IRL, com exemplos visuais, favoritos e ajustes de fonte e acabamento. Manter texto editável. Efeitos de sobreposição atrás da pessoa dependem de máscaras e são uma etapa adicional, distinta do efeito visual de papel recortado.

As regras e o escopo atualizado estão no documento do editor. A seleção das famílias tipográficas concretas e a validação de seus efeitos ainda serão realizadas na implementação.

[Editor com biblioteca de estilos](editor-v2.png) · [Prompt da imagem](prompt-editor-v2.txt)

Conceito criado com geração de imagens integrada. Ajustes necessários no protótipo funcional: a visão com presets de todas as famílias deve indicar Todos, e a prévia pequena e a versão atual devem refletir o acabamento 3D aplicado ao canvas. A imagem conceitual não reproduziu integralmente essas sincronizações.

## 20. Implementação local

Tela inicial, editor e servidor local de geração foram implementados em projeto independente. Estado e limites atuais: consulte README.md, prototipo-funcional.md e fornecedores-geracao.md. Os registros anteriores descrevem o histórico, não o estado atual. Nenhuma chamada paga foi feita; conexão aos fornecedores aguarda credenciais e limite autorizado. A OpenAI foi escolhida como primeira conexão após o usuário permitir qualquer fornecedor.

