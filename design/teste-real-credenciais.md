# Teste real das credenciais · 17/09/2026

Foram enviados dois pedidos reais, um por fornecedor. Nenhuma imagem foi entregue.

| Fornecedor | Resultado | Tempo |
| --- | --- | --- |
| OpenAI Sunburst | HTTP 429: cota ou limite de uso | 2,5 s |
| Gemini Pro Image | HTTP 429: cota ou limite de uso | 0,4 s |

A rodada foi interrompida. Não há comparação empírica de qualidade, fidelidade facial ou custo por imagem disponível. Os tempos acima medem recusas, não geração.

O retorno armazenado não diferencia saldo insuficiente, limite de conta e limitação temporária de requisições. Conferir faturamento e limites no painel de cada fornecedor antes de novos pedidos. O orçamento local de US$ 100 não adiciona saldo às contas dos fornecedores.

O limite local foi definido em seis pedidos para esta primeira rodada. Dois foram utilizados. A reserva contábil local total é US$ 3, mantida para reconciliação; não representa cobrança confirmada. Não houve repetição automática dos pedidos recusados.

Resultados privados e identificadores: `.local/benchmark/results.json`. O script agora interrompe a rodada na primeira falha de geração. Uma retomada pula pedidos já recusados: é necessário revisar o acesso antes de executar novamente.

A aplicação local continua disponível em http://127.0.0.1:5174 enquanto o servidor estiver em execução. O editor e o modo demonstrativo não dependem das cotas externas.