# Continuidade

## Home ampliada e preferência editorial mais recente

Fechamento da etapa Home: compilação TS final passou; curadoria desktop/celular e consentimento móvel passaram. Consentimento desktop repetido isoladamente passou sem mudar timeout/assertivas. Capturas finais atualizadas após destacar canais conhecidos (3 de605, cinco imagens prontas). API review29280 e Vite5612 seguem os processos desta rodada; verificar saúde ao retomar. Não repetir testes já aprovados sem nova mudança/risco.

Usuário pediu mais thumbnails e retirada de sugestões Japão/China/comida ruim, além de revisão especializada de app web. Implementação em homeReferences.ts, FanCarousel.tsx, Home.tsx, entries.tsx, ReferenceExplorer.tsx, ReferenceLibrary.tsx e GenerationDialog.tsx. Detalhes/evidências/pendências em home-curadoria.md. Acervo real 1539, Home padrão observada 605 opções. Originais preservados; discovery/adventure históricos fora das novas sugestões. Não apagar projetos/arquivos privados.

Agente REAL em andamento: Hegel 01a18493-faaa-7f13-ab42-f5f07b79d629 (editor/persistência/exportação), escreverá editor-aplicacao-web.md. Não conflitar com seu write set.

API visual segura scripts/review-api.mjs iniciada PID29280 porta5175 sem credenciais/.env.local/geração habilitada. Vite5612 porta5174 respondeu HTTP200. Nova sessão E2E34596 (curadoria11itens/consentimento6cenários): um timeout consentimento desktop sob execução lenta; curadoria desktop passou. Conferir término, relatório de erro e repetir cenário necessário. Build59632 já terminou com sucesso (handle fechado); não tentar poll desse handle. Não reiniciar testes ativos apenas por demora.

## Último avanço: conta e concorrência

`npm run test:account` criado: quatro testes do código real de conta com Supabase simulado; todos passaram. Teste em tests/unit/account-state.mjs para não conflitar com descoberta Playwright. Acentos de account.ts corrigidos. Build aprovado.

server/app.mjs: fila própria de escritas do ledger e mapa de reconciliações em andamento (uma por job), atualizações de refund sob o lock de jobs, tentativas limitadas do rename local em erros transitórios Windows. Teste concorrente em credits.test preserva outro job e verifica uma única chamada de refund. API final 46/46 aprovados. Primeira regressão detectou EPERM confirmado; corrigido sem repetir pedidos externos.

Próxima ação: concluir revisão editor/exportação, testar fixture editor-audit e persistência sob falhas; conferir comportamento do upscale offline. Não declarar auditoria integral concluída. Permissões remotas e contrato de refund já concluído continuam pendentes.

Última etapa: limitador geral implementado em server/rate-limit.mjs e integrado no início do handler de server/app.mjs. Valores positivos configuráveis .env.example: 600/min,120/10s,16 in-flight. maxConnections=64/maxRequestsPerSocket=100. Oito testes próprios; npm run test:api agora 45/45 aprovados. README e fila.md atualizados. Interrupção acidental não perdeu alterações; testes foram retomados e concluídos. Registro local tem 18 sucessos, 3 falhas e zero running/unknown. Próximo: seguir prioridades em fila.md. Não confundir meta nativa usageLimited com execução ativa de agentes.

Prévia foi reiniciada como processo oculto persistente (PID 5612) após erro de acesso; conferir PID/HTTP antes de afirmar que continua ativa. Logs em preview.stdout.log/preview.stderr.log. Não executar API com credenciais reais automaticamente.

Revisão iniciada 2026-10-28 15:40:51 UTC; prazo 20:40:51 UTC. Meta ativa.

Agentes ativos:
- backend: 01a1832c-5c72-74d1-a4e4-93f057985ae9
- editor: 01a1832c-603e-78f0-aa1e-55ab1c084a67
- design: 01a1832c-6440-7202-8e76-acc4fe294aa7
- QA: 01a1832c-688e-7110-9d68-f3ff45040238

## Retomada visual · 28/10 aproximadamente 18:52–19:00 São Paulo

Os quatro agentes anteriores terminaram com erro por limite de uso; não estão ativos. A janela original terminou durante a interrupção. Usuário autorizou retomar com explicações e acompanhamento visual; nenhum novo período de cinco horas foi presumido.

Prévia web ativa em http://127.0.0.1:5174 (exec session 8534). Apenas Vite; API paga não foi iniciada. O acervo do servidor fica indisponível nessa prévia. Não iniciar server/app.mjs automaticamente com credenciais reais. Browser integrado falhou por bloqueio de node:process; fallback Playwright MCP funcionou depois de iniciar Vite fora da restrição de rede.

Concluído nesta retomada:
- Home e Settings não oferecem mais bypass de confirmação; GenerationDialog remove props antigas.
- API normaliza UUID antes de idempotência, valida objeto JSON e entradas do ledger antes de regravar, protege dono existente independentemente da flag de débito e conserva falhas ambíguas como unknown.
- Importador recusa encoding inválido, limita ciclos de paginação, serializa exclusões.
- test:api agora inclui accounting/library/reference-studies/security.
- Fixtures de falha definitiva de créditos agora usam ApiError explicitamente definitivo; assertivas de estorno mantidas.
- 37 testes API aprovados e 5 testes upscale aprovados. Build passou após UI; houve edição posterior somente backend/package/testes.
- Cenário de confirmação executado no navegador com contexto isolado: zero POSTs, botão bloqueado sem consentimento, habilitado após checkbox, preferência antiga sem efeito. Salvo em tests/generation-consent.spec.ts; CLI executada: 2/2 passaram em desktop/celular.
- Capturas settings-dark-desktop.png, settings-dark-mobile.png e confirmacao-fornecedor-simulado.png. Settings sem overflow horizontal em 1440 e 390 px.

Próximo: persistir testes de corrida da conta, revisar concorrência do ledger/refunds e continuar auditoria editor/design. Ainda não há revisão integral nem design finalizado. Conferir estado real dos arquivos dos agentes interrompidos (credits.mjs/security.test/fixtures foram deixados por eles). Preservar todas mudanças preexistentes.
