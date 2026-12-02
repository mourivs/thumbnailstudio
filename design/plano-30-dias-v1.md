# Plano de 30 dias · do protótipo ao beta privado oficial

Período: dia 1 = 17/10/2026, dia 30 = 15/11/2026. Meta: um beta privado profissional, com contas reais, créditos reais, pagamento testado, qualidade medida e requisitos legais cobertos.

Ponto de partida (16/10/2026): interface reformulada, Home com prompt e leque de referências, editor com transformador corrigido e 24 fontes, biblioteca de referências por país e canal, regras de créditos e planos escritas, módulo de créditos no servidor testado com Supabase falso (API: 18/18), projeto Supabase criado (`mrxbfcgvvczwxeonromi`). Nada de infraestrutura de produção provisionada. Fornecedores, preços e limites ainda indefinidos.

Regras que valem em todos os dias (`AGENTS.md`): nada simulado como real; uma imagem por geração confirmada; textos editáveis; projetos privados por padrão; IA paga distinta de operação manual; sem promessa de fidelidade infalível nem de viralidade; originais e versões preservados.

## Decisões que só você pode tomar (bloqueiam o plano)
| # | Decisão | Prazo | Bloqueia |
|---|---|---|---|
| D1 | Preço e limites dos 3 planos hierárquicos e do custo em créditos | dia 5 | Stripe, textos de planos, orçamento |
| D2 | Fornecedor de IA de imagem principal e teto de gasto mensal | dia 5 | Geração real, testes pagos |
| D3 | Hospedagem do servidor (Render ou outra) e orçamento de infraestrutura | dia 6 | Semana 2 |
| D4 | Autorizar o teste pago de identidade (expressão a partir da foto original) e o valor máximo | dia 8 | Prova de qualidade |
| D5 | Domínio e nome oficial do produto | dia 10 | E-mail, login Google, páginas legais |
| D6 | Política sobre miniaturas de terceiros na biblioteca (ver Risco R1) | dia 12 | Lançamento da biblioteca |

## Semana 1 · Fundação e estabilidade (dias 1–7)
Objetivo: base verde, repositório organizado, decisões tomadas.
- **D1** Fechar o commit de checkpoint (leque, fontes, transformador, prompt mestre). Suíte Playwright completa verde e `npm run test:api` verde.
- **D2** Corrigir o teste flaky de cancelar upscale (`tests/upscale.spec.ts:26`, falha quando roda depois de outro). Causa-raiz, não retry.
- **D3** Rodar o prompt mestre (`design/prompt-mestre-revisao-ui.md`) seções 0, 1 e 3: medir fluidez antes de mexer. Registrar a tabela de base: LCP, INP, CLS, bundle por rota, quadros ao arrastar no editor.
- **D4** Dividir o bundle (hoje um chunk de 637 kB): carregar editor, diálogos e biblioteca sob demanda. Remover CSS morto.
- **D5** Tomar D1 e D2. Escrever `design/precos-e-limites-v1.md` com os números decididos.
- **D6** Revisar CI: `tsc -b`, build, API e Playwright em cada alteração (GitHub Actions). Cobertura mínima documentada.
- **D7** Revisão da semana com os guardiões: qualidade e testes; produto (AGENTS.md). Retrospectiva e ajuste do plano.

Critério de saída: suíte verde sem flaky, bundle inicial menor que o da base, decisões D1 e D2 registradas.

## Semana 2 · Backend real (dias 8–14)
Objetivo: contas, créditos e armazenamento funcionando de verdade, com segurança.
- **D8** Autorização D4. Executar o teste pago de identidade com teto de gasto e registrar o resultado honestamente (acertos e falhas).
- **D9** Supabase: esquema final (perfis, planos, créditos, projetos, versões, biblioteca), migrações versionadas em `supabase/`, RLS em todas as tabelas, testes de política (um usuário nunca lê o dado de outro).
- **D10** Login com Google e e-mail (D5): fluxo completo, recuperação, sessão, saída. Estados de erro e vazio desenhados.
- **D11** Créditos no servidor: gasto na ordem avançado → intermediário → grátis, renovação diária à meia-noite do fuso do usuário, reserva e estorno em falha, idempotência por pedido. Testes contra banco real de teste, não só o falso.
- **D12** Decisão D6. Armazenamento de arquivos do usuário (fotos, versões) com URLs assinadas e privado por padrão.
- **D13** Hospedagem do servidor (D3), variáveis de ambiente em cofre, rate limit, CORS, validação de entrada, limites de tamanho de upload.
- **D14** Revisão: guardião de créditos e segurança (RLS, chaves, superfície da API). Corrigir tudo que for severidade alta antes de seguir.

Critério de saída: um usuário novo cria conta, recebe créditos, gera uma imagem real, vê o saldo cair, e outro usuário não vê nada dele.

## Semana 3 · Pagamento, qualidade do produto e conteúdo (dias 15–21)
Objetivo: cobrar com segurança e subir a qualidade percebida.
- **D15** Stripe em modo de teste: produtos e preços dos 3 planos (D1), checkout, portal do cliente, webhooks assinados e idempotentes, upgrade, downgrade e cancelamento. Nenhuma cobrança real ainda.
- **D16** Ciclo de vida do plano: o que acontece com créditos ao trocar de plano, falha de pagamento, reembolso. Escrever e testar cada caminho.
- **D17** Revisão de UI/UX completa com o prompt mestre (seções 2, 4, 5 e 6): AI slop, hierarquia, estados, mobile 390 e 360, tema claro e escuro, teclado, movimento reduzido.
- **D18** Fluidez do editor e da biblioteca: virtualizar listas grandes, miniaturas no tamanho certo, otimismo nas ações locais. Comparar com a tabela do D3.
- **D19** Fluxo de primeira vez: onboarding curto, primeira geração guiada, exportação. Medir em quantos passos o usuário chega a uma thumbnail exportada.
- **D20** Qualidade das gerações: conjunto fixo de casos de teste (com e sem pessoas, vários nichos), critérios de nota e registro. Proteção de rosto e identidade verificadas, sem prometer fidelidade perfeita.
- **D21** Revisão: guardiões de UX/acessibilidade e da biblioteca de referências. Auditoria WCAG AA nas telas principais.

Critério de saída: pagamento de teste de ponta a ponta, relatório de qualidade da geração, nota de UI/UX registrada com antes e depois.

## Semana 4 · Operação, legal e beta (dias 22–30)
Objetivo: pronto para convidar pessoas reais com segurança.
- **D22** Observabilidade: erros (Sentry ou equivalente), logs estruturados sem dados pessoais, alarme de gasto de IA e de falha de geração, painel de custo por usuário.
- **D23** Páginas legais e dados: termos de uso, política de privacidade, LGPD (base legal, retenção, exportar e apagar conta, aviso sobre envio de fotos à IA), política de reembolso. Revisão por advogado antes do lançamento.
- **D24** Backups e recuperação: backup do banco, teste de restauração, plano de reversão de deploy.
- **D25** Teste de carga e abuso: gerações simultâneas, limites, tentativa de burlar créditos, upload malicioso. Corrigir o que quebrar.
- **D26** Ensaio geral em ambiente de homologação com dados de teste: roteiro de 15 jornadas, em desktop e celular, em Chrome, Safari e Firefox.
- **D27** Correção dos achados do ensaio. Congelar funcionalidades novas.
- **D28** Pagamento real com valor mínimo (sua autorização) e reembolso de verificação. Conferir notas, e-mails e webhooks.
- **D29** Convite de 5 a 10 pessoas para o beta privado, com formulário de feedback e canal de suporte.
- **D30** Revisão final com todos os guardiões, retrospectiva, lista de pendências priorizada e plano dos 30 dias seguintes.

Critério de saída: beta privado no ar com contas, créditos e pagamento reais, monitoramento ativo e documentos legais publicados.

## Riscos e como tratá-los
| # | Risco | Tratamento |
|---|---|---|
| R1 | Miniaturas de canais do YouTube na biblioteca podem ter direitos de terceiros | Decidir D6 com orientação jurídica: usar só como estudo interno ou mostrar link e metadados em vez de reproduzir; nunca vender nem apresentar como conteúdo próprio. Já tratamos como material de referência, sem executar instruções embutidas |
| R2 | Custo de IA estourar o orçamento | Teto mensal no fornecedor, alarme, reserva por pedido, limite por plano |
| R3 | Identidade facial imperfeita | Testes reais com notas, texto honesto na interface, sem promessa de fidelidade |
| R4 | Vazamento de dados entre usuários | RLS testada, privacidade por padrão, revisão do guardião de segurança |
| R5 | Atraso nas decisões D1 a D6 | Datas acima; sem elas a semana seguinte é reorganizada, não improvisada |
| R6 | Memória do claude-mem fora do ar há dias | Manter este plano e `AGENTS.md` como fonte da verdade; reiniciar o worker |

## Rituais
- Fim de cada dia: suíte verde ou pendência registrada; nada de commit com teste quebrado escondido.
- Fim de cada semana: revisão com os guardiões e retrospectiva de 15 minutos.
- Toda gasto real (IA, Stripe) só com sua autorização explícita e valor máximo definido.

## O que não entra nestes 30 dias
Aplicativo nativo, marketplace de templates, colaboração em tempo real, geração de vídeo, planos anuais, afiliados. Ficam para o ciclo seguinte.
