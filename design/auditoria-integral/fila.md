# Fila da revisão

Atualização: 28/10/2026, retomada após interrupção acidental.

## Finalizado nesta etapa

- Limite geral cobrindo todas as rotas da API antes de autenticação/leitura do corpo.
- Janelas móveis globais por processo: 600/minuto e 120/10 segundos; até 16 respostas simultâneas.
- Bloqueio HTTP 429 com Retry-After e fechamento da conexão recusada.
- Proteção contra bypass por X-Forwarded-For ou troca de token, sem mapear chaves arbitrárias em memória.
- Oito testes do limitador; regressão completa da API: 45/45 aprovados.
- Rajada concorrente: cinco requisições aceitas e quinze bloqueadas, de vinte, com limite de teste cinco.

## Próximos itens

Pedido mais recente: Home agora mistura acervo privado e três estilos sugeridos, com 605 opções observadas no feed padrão. Curadoria exclui Japão/China e culinária sem aprovação individual, preservando originais. Testes de curadoria passaram em desktop/celular; detalhes em home-curadoria.md. Agente Hegel (01a18493-faaa-7f13-ab42-f5f07b79d629) revisa editor/canvas/persistência/exportação, com relatório previsto editor-aplicacao-web.md. Auditoria integral continua pendente.

1. Concluído: testes de logout, troca de conta, falha de saída e remoção de plano; `npm run test:account`, quatro testes aprovados. Nenhuma conexão com banco real.
2. Corrigido: serialização de persistência do ledger, reconciliação única por job e tentativa limitada da troca atômica quando Windows bloqueia o arquivo. Teste com oito consultas e outro pedido concorrente aprovado; API agora 46/46. Limitação restante: confirmação de estorno já efetuado remotamente e perdido antes de gravar depende do contrato remoto (RPC atual devolve false em duplicata); não foi alterado remotamente.
3. P1/P2: continuar editor, canvas, versões, persistência e exportação; consolidar cobertura dos arquivos.
4. P2: acabamento visual e acessibilidade com capturas desktop/celular; validar demais larguras e estados.
5. Pendente externo: conferir RLS e permissões reais das funções no Supabase. Nenhuma migração remota autorizada nesta rodada.
6. Integração final: suíte E2E pertinente, relatório de entrega e limitações restantes.

## Fila de geração

Consulta somente de contadores de `.local/ledger.json`: 21 registros, 18 succeeded, 3 failed, nenhum running ou unknown. Isso descreve o registro local no momento da leitura; não consulta cobrança nem execução no fornecedor. Nenhum pedido foi enviado ou retomado.

## Limites operacionais

O limitador é local e em memória, compartilhado pelas abas/contas que acessam este processo. Reinício zera contadores. Não implementa rate limiting distribuído nem substitui proteção de borda da futura hospedagem. Não se aplica ao servidor Vite.
