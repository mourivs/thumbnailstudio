# Correções da revisão de UI e UX

Implementação de 25/09/2026, baseada em [revisao-ui-ux-2026-09-25.md](revisao-ui-ux-2026-09-25.md). A direção grafite/coral, a inicial v3, o editor v2 e os materiais anteriores foram preservados.

| Achado | Correção entregue |
| --- | --- |
| 1. Perda de briefing | Rascunho independente em IndexedDB, com descrição, título, anexos, composição e inspiração do acervo. Navegação e recarregamento preservam o conteúdo. Novo rascunho tem confirmação explícita. |
| 2. Remoção imediata | Confirmação com miniatura e título; estado de remoção e erro no modal; falha mantém o item. |
| 3. Editor móvel | Painéis de estilos/ajustes separados e prévia fixa compacta quando a imagem principal sai de vista. Margens de rolagem para foco e adaptação a janelas baixas. |
| 4. Acervo por texto | Seletor visual com busca, paginação e miniatura selecionada. Cards do acervo oferecem “Usar nesta thumbnail” e preservam o briefing. |
| 5. Fontes cortadas | Frase completa sem reticências; uma coluna no celular e quebra de texto para frases longas. |
| 6. Microtipografia | Escala ampliada para instruções, controles e status; campos móveis de 16 px, alvos de toque ampliados. |
| 7. Versões ambíguas | Identificação da versão atual ou edição com alterações. Clique abre comparação; restaurar exige ação separada e permite desfazer. |
| 8. Navegação sem histórico | Links e URLs para Estúdio, Projetos, Referências e editor por ID. Voltar/Avançar, recarregamento e título por área. Foco no conteúdo ao navegar. |
| 9. Confirmação de IA | Resumo de briefing/composição/materiais, referência visual, contabilidade em detalhes expansíveis e motivos de indisponibilidade distintos. Retomada descreve continuidade do mesmo pedido. |
| 10. Salvamento prematuro | Gravações serializadas; sucesso somente após conclusão de IndexedDB; falhas visíveis em todas as larguras, tentar novamente e exportar. Saída interna aguarda gravação; fechamento/reload com alterações pendentes tem proteção nativa. |
| 11. Criação distante | Leque e espaçamentos compactados; atalho “Descrever meu vídeo” leva o foco ao briefing. Aviso de protótipo redundante retirado, mantendo “Estúdio local” no cabeçalho. |
| 12. Estados vazios | Carregamento, ausência de resultados e acervo vazio separados; limpar busca e tentar carregar novamente. Miniaturas distinguem carregamento e falha. |
| 13. Abas aparentes | Abas Estilos/Ajustes com painéis associados, seleção acessível e setas/Home/End. Seletores móveis de painel indicam estado e conteúdo controlado. |

## Validação

- Compilação de produção com TypeScript/Vite.
- 24 testes existentes de interface passaram, em desktop e celular: geração/correção com respostas simuladas, idempotência na retomada, estilos, fontes, anexos, PNG/JPG, reabertura e teclado.
- 10 novos cenários de regressão em desktop/celular: rascunho com foto/roteiro, navegação pelo histórico, recarregamento, escolha visual do acervo, cancelamento/falha de exclusão, comparação/restauração/desfazer, falha de armazenamento e recuperação, abas por teclado e prévia móvel.
- 7 testes offline da API passaram, incluindo orçamento, contratos, validação e idempotência.
- Inspeção visual em desktop e celular; verificações adicionais de overflow em 320/390/768/1440 px, nos estados consultados. Conferidos os controles móveis com prévia e a frase completa no banco de fontes.

Nenhuma chamada paga, importação real ou remoção de referência existente foi necessária. Os testes de escrita/remoção de acervo usaram respostas simuladas. Os limites e credenciais de geração não foram alterados.

## Limites da validação

Celular emulado em Chromium; teclado virtual e Safari de um aparelho físico ainda precisam de verificação. Não constitui certificação de acessibilidade. As páginas e projetos continuam locais ao navegador/dispositivo, sem sincronização entre contas. A migração de IndexedDB cria um armazenamento de rascunho separado e conserva o armazenamento de projetos existente.
