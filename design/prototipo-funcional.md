# Protótipo funcional · 16/09/2026

**Atualização posterior nesta sessão:** foi implementada a API local de geração e o fluxo separado Gerar com IA. Ver [integração e comparação](fornecedores-geracao.md). A geração real depende das credenciais e do orçamento; nenhuma chamada paga foi feita. O conteúdo abaixo registra o primeiro protótipo e continua válido para o modo demo.

## Escopo entregue

Primeira implementação navegável da tela inicial e do editor, em projeto independente. Fluxo: descrever vídeo → anexar materiais opcionais → selecionar referência → confirmar abertura de exemplo → editar textos/logo → comparar versões → exportar.

Os carrosséis fornecidos como referência foram adaptados para composições 16:9, seleção explícita e conteúdo de thumbnails. O leque é a apresentação principal; a exploração circular aparece abaixo e oferece grade alternativa. A transição acompanha o scroll sem prender a rolagem. No celular, a navegação é horizontal e o editor usa painéis Texto, Ajustar e Versões.

## Decisões de implementação

Um renderizador Canvas 2D monta imagem, textos e logo tanto na visualização quanto na exportação. O 3D é extrusão tipográfica 2D; o efeito recorte usa letras sobre formas de papel. Não há modelo 3D editável nem recorte automático de pessoas. Textos, estilos e posições permanecem separados da imagem em dados estruturados.

O histórico registra composições inteiras. A edição atual é salva automaticamente, com retorno visível de sucesso ou falha. As versões nomeadas são criadas pelo usuário ou pelos ajustes demonstrativos. O salvamento é local, sem promessa de sincronização entre navegadores.

Os materiais podem ser removidos do projeto. A exclusão de um projeto remove seu registro local. Os arquivos de referência do repositório são preservados.

## Imagens e fontes

`burger-demo.png` é uma imagem ilustrativa gerada para este protótipo, sem vínculo com a identidade de um criador real. As demais imagens são referências fornecidas pelo usuário, usadas somente como demonstração local; publicação comercial requer revisar a procedência e os direitos de uso.

Fontes servidas localmente: Anton, Bebas Neue, Oswald, Barlow Condensed, Permanent Marker, Silkscreen, Space Grotesk e Cormorant Garamond. Os pacotes mantêm suas licenças em `node_modules/@fontsource/`; revisar e distribuir os avisos necessários ao preparar uma publicação.

## Verificação

Os testes automatizados cobrem desktop e celular emulado no Chrome: briefing, referências, favoritos, filtros vazios, exploração alternativa, anexos, rejeição de formato não aceito, textos, estilos, fontes, logo, desfazer/refazer, versões, comparação, persistência após recarregar, ajustes demonstrativos, PNG/JPG e navegação por teclado. O PNG é comparado ao conteúdo renderizado no canvas e tem as dimensões verificadas.

Esses testes não equivalem a validação em aparelhos físicos, Safari/Firefox, auditoria completa de acessibilidade ou teste de segurança de backend. Os resultados da execução ficam em `playwright-report/` e `test-results/`.

## Próxima etapa após o teste do protótipo

1. Recolher feedback de uso sobre composição, organização dos estilos, celular e qualidade da exportação.
2. Comparar provedores de geração e edição com o mesmo conjunto de briefs e retratos autorizados. Medir custo, latência, identidade facial e qualidade; escolher com base nos resultados.
3. Implantar contas, armazenamento privado e banco com isolamento por usuário, exclusão consistente, fila de trabalhos, validação de uploads e observabilidade.
4. Integrar o primeiro caminho de geração real com orçamento por trabalho, limites de concorrência, reserva/estorno de créditos, idempotência e respostas de falha. Nenhuma chave secreta no navegador.
5. Preparar assinaturas, recargas, limites do cadastro e galeria pública opt-in somente após validar custos e a fronteira entre conteúdo privado e público.

A promessa de melhoria é uma meta de produto a ser avaliada, não uma garantia de que toda próxima imagem terá mais cliques. A biblioteca e as preferências poderão orientar a criação; medir resultados publicados exigirá dados de desempenho e um método de comparação adequado.
