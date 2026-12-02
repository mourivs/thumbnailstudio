# Auditoria do editor · aplicação web

Data: 28/10/2026. Frente exclusiva do editor; Home/carrossel, model, feed e backend preservados. Sem subdelegação, dados pessoais, instalações, importação de acervo, geração paga, push ou migração.

## Checkpoint parcial

Leitura integral concluída dos oito arquivos abaixo, de AGENTS.md, README.md, design/projeto-consolidado-v1.md e design/editor-fluxo-v1.md. Alterações anteriores em Editor e SceneCanvas preservadas. Referências originais continuam disponíveis aos projetos existentes; não se aplicou a curadoria da Home ao modelo ou aos fixtures anteriores.

**Validação já concluída:** `node node_modules/typescript/bin/tsc -b --pretty false` passou após as primeiras correções. Teste de navegador reproduziu perda do texto recente ao concluir a decodificação de logo: esperado “TEXTO QUE DEVE SOBREVIVER”, recebido o texto anterior. O teste de histórico passou na primeira execução, mas sua janela de agrupamento precisava de relógio determinístico; foi ajustado para a próxima rodada.

**Limite da primeira rodada:** vários testes expiraram em `page.goto`, esperando `load`; isso não comprova os defeitos funcionais desses cenários. A navegação foi ajustada para `domcontentloaded` mais espera pela montagem do fixture. Servidor de testes separado na porta 5184, somente frontend. Todas as rotas `/api/**` são interceptadas, imagens são sintéticas e detecção facial é substituída por resposta local determinística. O primeiro lançamento sob restrições de rede não conseguiu acessar o socket local; a execução autorizada de testes já iniciou normalmente.

## Cobertura por arquivo

| Arquivo | Leitura / revisão | Alteração neste checkpoint |
| --- | --- | --- |
| `src/components/Editor.tsx` | Edição, agrupamento de histórico, logo assíncrono, versões, recuperação, chat local e passagem de props à correção/exportação | Logo usa composição recente e ignora leituras ultrapassadas; undo/redo encerram agrupamento; referência ausente e versões vazias deixam de ser acessadas sem checagem. |
| `src/components/SceneCanvas.tsx` | Fila de renderização existente, seleção, gestos, pinça, captura, teclado indireto e miniaturas | Pinça parte da transformação em andamento e só confirma ao terminar; cancelamento não confirma; eventos de ponteiros não registrados são ignorados. Fila anterior preservada. |
| `src/components/AreaMask.tsx` | Máscara efetiva, interseção com proteção, restauração, callbacks e detecção assíncrona | Máscara vazia continua PNG preto; áreas pequenas não viram autorização global; proteção externa é redesenhada/removida; resultados de detecção ultrapassados são ignorados. |
| `src/components/ExportDialog.tsx` | Preparação, comparação, troca de cena, download, cancelamento e URLs temporárias | Cena alterada invalida a preparação; operações têm controlador próprio, trava síncrona e checagem de cancelamento antes do download. |
| `src/lib/renderer.ts` | Fontes, cache, ajustes, textos, formas, logos, resoluções e liberação de canvas | Sem alteração neste checkpoint. Diferença entre ordem/coefficientes dos ajustes nativo e fallback em investigação. |
| `src/lib/useProjectPersistence.ts` | Debounce, fila serial, flush, falha, retry e beforeunload | Sem alteração. A revisão não identificou necessidade de substituir a fila existente. Testes adicionais de falha/concorrência pendentes. |
| `src/lib/storage.ts` | Abertura/upgrade de IndexedDB, transações, exclusão, preferências, decodificação e anexos | Exclusão passa a rejeitar em `abort` em vez de poder ficar pendente. Teste de transação abortada pendente de rodada válida. |
| `src/lib/transform.ts` | Caixas, seleção, escala, limites, âncoras, rotação e encaixe | Sem alteração neste checkpoint; limites de formas muito alongadas e logos estreitos em investigação. |

## Achados e reproduções

| ID | Prioridade | Caso | Evidência / estado |
| --- | --- | --- | --- |
| ED-01 | Alta | Logo decodificado após edição sobrescrevia composição com snapshot antigo | **Reproduzido em navegador** antes da correção; teste registrou a troca pelo texto antigo. Corrigido, aguardando repetição final. |
| ED-02 | Alta | Área inteiramente protegida retornava `null`, acionando limpeza e recálculo da área | Caminho identificado por leitura; teste sintético escrito. Corrigido preventivamente no checkpoint, validação funcional pendente. |
| ED-03 | Média | Proteção restaurada não era repintada e mudanças posteriores eram ignoradas | Caminho identificado por leitura; teste externo de restauração/remoção escrito. Corrigido, validação pendente. |
| ED-04 | Média | Pinça confirmava transformação em `pointercancel`; transição de arrasto podia perder deslocamento | Caminhos identificados por leitura; testes de dois ponteiros escritos. Corrigido, validação pendente. |
| ED-05 | Alta | Resultado preparado podia permanecer associado à cena anterior | Teste de troca de background escrito; invalidação/cancelamento implementados, validação pendente. |
| ED-06 | Média | Agrupamento de edição sobrevivia ao undo/redo | Teste com janela temporal fixa preparado; correção aplicada, validação pendente. |
| ED-07 | Média | Projeto sem versões/referência removida podia falhar ao renderizar | Acessos inseguros identificados por leitura; recuperação implementada, validação pendente. |
| ED-08 | Média | Exclusão abortada não encerrava a promise | Ausência de `onabort` identificada por leitura; handler implementado, validação pendente. |

## Testes correspondentes lidos

Leitura integral de `tests/transform.spec.ts`, `tests/studio.spec.ts`, `tests/fonts.spec.ts`, `tests/upscale.spec.ts`, `tests/area-edit.spec.ts`, `tests/faces.spec.ts`, `tests/workflow.spec.ts` e `tests/ux-review.spec.ts`; leitura do fixture existente `tests/fixtures/editor-audit.tsx` e HTML. Esses testes integram caminhos de Home e API e não foram executados contra dados reais. Não se alteraram suas expectativas para eliminar referências antigas.

Novos testes isolados: `tests/editor-regressions.spec.ts` e `tests/editor-regressions.config.ts`. Usam o fixture já existente sem modificá-lo. Cobrem: abertura sem versões, undo seguido de edição, logo tardio, máscara totalmente protegida, restauração de proteção, cancelamento e continuidade de pinça, exclusão abortada, retry de persistência, renderização alternativa, preparação de exportação ultrapassada e limites de escala.

## Próxima validação

1. Concluir rodada válida dos cenários sintéticos, separando timeout de infraestrutura de falha funcional.
2. Reproduzir diferenças do renderer e limites de transform; corrigir somente se reproduzidas.
3. Reexecutar desktop e celular após correções; registrar resultados finais e limitações aqui.
4. Conferir TypeScript novamente e a lista de arquivos modificados, preservando o trabalho paralelo.

**Este é um relatório parcial; não declara aprovação integral da aplicação nem validação humana profissional.**
