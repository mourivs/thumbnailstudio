# Thumbnail Studio · editor após a geração

Conceito visual 1 · 16 de setembro de 2026

## Contexto

A tela inicial versão 3 foi aprovada pelo usuário como direção visual. Esta entrega representa o editor que aparece após uma geração, mantendo grafite, coral suave, tipografia editorial e controles discretos. É uma imagem conceitual, não uma aplicação funcional.

## Composição proposta

- Topo: identidade do produto, navegação, título do projeto, privacidade, estado de salvamento, Comparar e Baixar.
- Esquerda: conversa de ajustes por IA, restrições desejadas e acesso à referência e aos materiais.
- Centro: thumbnail inteira em 16:9, ferramentas manuais essenciais, zoom e histórico de versões.
- Direita: controles do elemento selecionado; neste exemplo, uma camada de texto.

O editor não repete os grandes carrosséis da tela inicial. Referências permanecem acessíveis em uma área compacta, preservando espaço para avaliar a imagem.

## Estado ilustrado

Projeto fictício “O hambúrguer preto do Japão”, com uma thumbnail e três versões demonstrativas. A terceira está ativa e uma manchete foi selecionada para edição. Fotos, pessoa, conversa, materiais e versões são ilustrativos; não representam processamento real de fotos do usuário ou resultados validados do futuro SaaS.

O texto “ISSO É UM HAMBÚRGUER?” deve aparecer como camada separada, com contorno de seleção no canvas e conteúdo correspondente no painel lateral. O estado Salvo é uma representação de interface. No produto, só deve ser exibido após confirmação da persistência.

## Edição manual

Adicionar texto, usar um estilo pronto, alterar conteúdo, cor, tamanho e alinhamento, ativar contorno e sombra, reposicionar o texto e adicionar logo. São ações locais de edição que não devem disparar chamadas de geração de imagem.

Desfazer e Refazer operam no histórico de edições. A implementação precisa preservar a imagem de base e os elementos separados no salvamento e na exportação.

## Ajustes por IA

O chat recebe mudanças visuais relativas à thumbnail. Antes de enviar um pedido pago, mostrar o custo e confirmar. Preservar o briefing, os materiais e as versões anteriores.

Controles como Preservar identidade e Preservar composição expressam restrições desejadas do pedido. Não certificam fidelidade perfeita. Resultados precisam de avaliação, especialmente quando expressão, pose ou iluminação mudam.

Nova geração ou edição por IA cria uma versão candidata. Falhas não devem substituir a última versão válida. Regras de cobrança, estorno e limites ainda dependem da definição operacional.

## Versões e comparação

Identificar a versão atual com texto e ícone, além da cor. Permitir abrir outras versões sem apagar a atual, comparar e escolher qual continuar editando.

Cada versão precisa guardar a imagem e o estado de suas camadas de texto e logo. Ao aplicar uma nova imagem de base, o sistema deve preservar os elementos editáveis e permitir conferir seu encaixe; não fundir textos na imagem silenciosamente.

Comparação deve manter escala e enquadramento equivalentes. Miniaturas pequenas servem para avaliar legibilidade. Evitar notas inventadas de CTR ou viralidade.

## Exportação

Baixar exporta a versão e as camadas atualmente escolhidas. Formato, resolução, qualidade e limites de arquivo precisam ser definidos na implementação com base nos requisitos atuais da plataforma de destino. Não oferecer uma resolução que não foi produzida ou preparada pelo fluxo.

Publicação em galeria, quando implementada, exige ação separada de baixar. Não expõe automaticamente fotos, roteiro ou conversa.

## Adaptação futura para celular

Canvas principal acima, painéis de Ajustar, Texto e Versões acessíveis por abas ou painéis inferiores. Manter a imagem visível sempre que viável. Teclado não deve esconder o campo de texto ou a ação em uso. A versão móvel será desenhada separadamente.

## Verificações para protótipo funcional

Validar correspondência entre texto no painel e no canvas, seleção sem depender apenas de cor, teclado, leitor de tela, contraste, zoom, movimento reduzido, salvamento, recuperação após falha e consistência da exportação. Confirmar que operações manuais não fazem chamadas de IA e que pedidos repetidos não geram cobranças duplicadas.

Movimentar pessoas, substituir fundo com controle manual e editar regiões específicas não entram como recursos já disponíveis neste conceito.

## Evolução aprovada: biblioteca de estilos de texto

O usuário solicitou mais opções de fontes para thumbnails, incluindo 3D e efeito de recorte, e confirmou a proposta de biblioteca visual. Substituir os três estilos básicos por famílias de tratamento com exemplos visuais, favoritos e prévia na frase do usuário.

| Família | Tratamentos propostos |
| --- | --- |
| Impacto | Letras pesadas ou condensadas, contorno e sombra |
| 3D | Extrusão, profundidade, perspectiva e acabamento de luz |
| Recorte | Adesivo com borda, papel recortado e letras com variação de posição |
| Gaming | Arcade, pixel e acabamento metálico |
| Editorial | Manchetes, faixas e combinações de pesos |
| Vlog e IRL | Lettering, marcador e composição espontânea |

Separar fonte tipográfica de preset: o preset combina fonte, cores e efeitos, enquanto a família tipográfica continua escolhível no painel. O catálogo concreto de fontes será selecionado e validado para uso no produto, incluindo suporte aos caracteres de português, inglês e espanhol.

Permitir alterar texto, fonte, tamanho, cor, contorno, sombra, profundidade, espaçamento e alinhamento conforme o efeito. Controles sem aplicação no estilo escolhido não devem aparecer como ativos. Manter os textos e seus tratamentos editáveis no projeto, renderizando os efeitos na exportação sem exigir geração de imagem para cada ajuste.

A biblioteca deve oferecer busca e favoritos. O filtro Todos apresenta estilos de famílias diferentes; filtros específicos apresentam somente resultados correspondentes. A escolha de um preset não altera o filtro automaticamente. A prévia personalizada usa a frase atual; amostras curtas também podem ajudar a comparar acabamentos.

Texto atrás de uma pessoa ou objeto foi incluído como intenção adicional aprovada. Sua disponibilidade depende de máscara ou separação de elementos, preservação das bordas e testes de exportação. Não o apresentar como recurso funcional antes dessa implementação. Esse efeito é diferente de letras com aparência de papel recortado.

“Viral” descreve a intenção estética, não uma certificação de desempenho. O estado ilustrado na segunda imagem do editor demonstra um texto com efeito 3D selecionado; não constitui uma ferramenta funcional.
