# Achados em investigação

## A01 · Confirmação de geração dispensável · P1

Home passava autoStart a GenerationDialog com base em ts-gen-confirmed. O efeito iniciava generate sem revisão do pedido atual. Contraria a confirmação por operação exigida nesta rodada.

Correção em andamento: coordenador removeu autoStart e skipNext do fluxo do diálogo; design ajusta Home/Settings. QA prepara regressão com preferência antiga. Ainda não validado por E2E.

## A02 · Respostas de conta fora de ordem · P1

refreshAccount atualizava saldo e plano após awaits sem conferir se a sessão ainda era atual. Evento de logout/troca não invalidava requisições anteriores. signOut ignorava erro retornado pelo SDK e mostrava saída bem-sucedida.

Correção implementada em src/lib/account.ts: versionamento de atualizações, invalidação em eventos de autenticação, limpeza de dados ao trocar identidade, tratamento de erro de logout e refresh fora do callback de auth. QA prepara reprodução determinística; build aprovado. Isolamento de projetos locais ainda precisa de avaliação separada.

## A03 · Cobertura incompleta do comando test:api · P2

Script inclui generation.test.mjs e credits.test.mjs; arquivos accounting, library e reference-studies existem fora da lista. QA verifica execução antes de ampliar o script.

## A04 · Bundle principal maior que 500 kB · P3

Build de 28/10: principal ~640 kB minificado, ~191 kB gzip. Aviso de ferramenta, não prova de lentidão observada. Medir antes de refatorar.

## Retomada visual · resultados

A01 corrigido em Home, Settings e diálogo; regressão Playwright 2/2 aprovada, mantendo preferência antiga sem efeito e zero pedidos ao abrir/cancelar.
A03 corrigido: test:api passou a executar 37 testes, todos aprovados.

Novos achados corrigidos e verificados em security.test: UUID canônico evita duplicação; JSON não objeto retorna 400; jobs sem dono bloqueados em modo conta; dono de job permanece exigido com débito desligado; ledger inválido bloqueia antes de sobrescrever; erro não definitivo permanece unknown; encoding inválido é erro de cliente; tokens repetidos de paginação encerram consulta; exclusões concorrentes da biblioteca são serializadas. Testes de créditos já deixados pela frente interrompida também passaram.

Pendente: corrida de refund/persist no ledger, teste de sessão, auditoria integral editor e finalização visual. Não interpretar esta rodada como aprovação de produção.
