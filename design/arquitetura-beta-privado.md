# Estrutura proposta para o beta privado

19/09/2026. Proposta técnica para revisão, sem contratação ou publicação. O usuário pediu definir a estrutura primeiro. O aplicativo atual continua local e não oferece isolamento multiusuário.

## Componentes

| Parte | Escolha proposta | Responsabilidade |
| --- | --- | --- |
| Interface | React/Vite atual | Preservar o editor aprovado; sem reescrever apenas para trocar framework |
| API e processamento | Serviço Node + worker no Render | Autenticar pedidos e executar geração/importação fora da resposta HTTP |
| Conta, banco e arquivos | Supabase Auth, Postgres e Storage privado | Identidade, projetos, versões e originais por proprietário |
| Fila | BullMQ e Redis gerenciado | Concorrência, estado e execução separada do servidor web |
| Cobrança | Stripe Checkout, Billing e portal do cliente | Assinaturas, compras extras e gestão de pagamento |

O Render oferece workers sem tráfego HTTP de entrada: https://render.com/docs/background-workers . A escolha permite reaproveitar Node e o processo de importação. Planos, região e valores devem ser cotados antes de contratar; nenhum preço de infraestrutura está aprovado. Os US$5 são orçamento de geração, não de hospedagem.

## Isolamento

Cada projeto e asset terá owner_id. Dados de outra conta precisam ser inacessíveis por consulta direta, não apenas escondidos na interface. Supabase Storage oferece controle com políticas RLS: https://supabase.com/docs/guides/storage/security/access-control . Buckets privados; URLs temporárias; chaves privilegiadas apenas no servidor. O backend deve validar a sessão e o proprietário em todas as operações. Contas administrativas separadas das contas comuns.

## Modelo de dados planejado

- profiles: usuário e preferências.
- projects: proprietário, título, briefing e versão ativa.
- assets: proprietário, objeto privado, tipo, tamanho, hash e origem.
- versions: projeto, imagem base, camadas editáveis e data. Relações precisam garantir mesmo proprietário.
- generation_jobs: proprietário, projeto, UUID idempotente, operação, estado, modelo, parâmetros, resultado e uso reportado.
- spending_entries: reserva, liberação, estimativa e conciliação confirmada, em unidades inteiras de precisão definida. Movimentos imutáveis e auditáveis.
- credit_entries: créditos concedidos/consumidos/estornados. Créditos de plano não são dólares da API.
- subscriptions e billing_events: vínculo Stripe, estado e eventos já processados.
- references: proprietário/curadoria, origem, arquivo e consentimento de publicação separado.

## Jobs e recuperação

Reserva e criação de job devem acontecer na mesma transação, com bloqueio do saldo. Uma chave repetida com outro conteúdo retorna conflito. Worker marca início antes de chamar fornecedor. Timeout após envio significa estado incerto; não repetir chamada paga automaticamente. BullMQ suporta tentativas automáticas, mas elas serão usadas apenas para etapas locais seguramente idempotentes, como concluir persistência: https://docs.bullmq.io/guide/retrying-failing-jobs . Reinício precisa recuperar consulta/persistência sem duplicar geração.

## Pagamentos

Começar em modo de teste. Assinaturas: pequena, média e alta, quantidades e preços ainda pendentes de margem medida. Compra extra explícita. Webhooks autenticados com verificação de assinatura, deduplicação do event.id e tratamento de eventos fora de ordem. Crédito só entra após confirmação do pagamento; nunca por redirecionamento do navegador. Referência oficial: https://docs.stripe.com/billing/subscriptions/webhooks . Validar cancelamento, renovação, falha, reembolso e estorno antes de cobrar.

## Uploads, importação e operação

Limites por usuário e globais; inspeção de formato real, dimensões, tamanho, regravação das imagens e quarentena/varredura antes de liberar arquivos. Importador yt-dlp isolado, sem sessão de navegador, com rede restrita e fila própria. API YouTube como opção oficial, com cota e rotina de atualização/exclusão conforme políticas aplicáveis. Não transformar referências privadas em biblioteca pública por padrão.

Logs sem credenciais nem fotos; métricas de sucesso, latência, gasto, saldo reservado e falhas. Backup com teste de restauração; exclusão de assets, versões, temporários e expiração de backups documentadas.

## Critérios para abrir

1. Teste com duas contas comprova isolamento de projetos, jobs, imagens e créditos.
2. Falhas, reinícios e webhooks duplicados não duplicam cobranças/créditos.
3. Exportação, exclusão e recuperação verificadas no celular.
4. Casos de qualidade e identidade aprovados pelo fundador.
5. Limite global de gastos, alertas e rotina de suporte ativos.
6. Começar por convites, sem checkout de produção até validar os itens acima.

Próximo passo de infraestrutura: abrir contas de teste dos serviços escolhidos e fornecer acesso configurado pelo proprietário. Não há migração SQL aplicada nem recursos provisionados nesta entrega.
