# MVP de contas, planos e créditos

13/10/2026. Proposta para revisão. Nada foi provisionado, contratado ou aplicado; nenhum valor abaixo é preço real. Complementa `arquitetura-beta-privado.md`.

## O que entra agora e o que fica para depois

| Agora (MVP) | Depois |
| --- | --- |
| Login com Google (única forma de entrada) | E-mail e senha, recuperação de senha, outros provedores |
| Perfil mínimo e projetos privados por dono | Times, compartilhamento |
| Saldo de créditos com movimentos imutáveis | Compra avulsa, cupons, indicação |
| Crédito diário grátis, 1 concessão por conta Google | Pontuação de risco, verificação por telefone |
| 1 plano grátis + planos pagos com limite mensal | Checkout de produção, faturas, impostos |
| Limite global de gasto com IA e freio automático | Painel administrativo completo |

Por que só Google no início: reduz contas descartáveis (e-mail e senha dispensam qualquer vínculo), elimina armazenar senhas e deixa a recuperação por conta do Google. E-mail e senha podem entrar depois sem mudar o modelo de dados.

## Proteção do crédito grátis

1. A concessão diária é ligada à conta Google (`sub` do provedor), exigindo e-mail verificado. Uma conta, uma concessão por dia.
2. IP é sinal auxiliar, nunca regra única: IPs compartilhados (escolas, celular, família) bloqueariam pessoas legítimas. Uso: limitar criação de contas por IP/hora e marcar para revisão, sem negar crédito sozinho.
3. Concessões e consumos são lançamentos append-only em `credit_entries`; o saldo é a soma. Concessão diária expira no fim do dia, sem acumular.
4. A reserva do crédito e a criação do job acontecem na mesma transação (já previsto na arquitetura). Chave idempotente por pedido.
5. Limite global diário de custo de IA: ao atingir, o crédito grátis pausa e o app diz isso com clareza. Planos pagos têm reserva própria.
6. Registro honesto: nada de "grátis ilimitado"; a interface mostra saldo, validade e o que cada ação custa antes de confirmar.

Limites conhecidos: quem tem várias contas Google reais consegue várias concessões. O freio é o limite global e a revisão de contas novas, não promessa de bloqueio total.

## Planos (estrutura, sem valores)

| Plano | Para quem | Parâmetros a definir |
| --- | --- | --- |
| Grátis | Experimentar | créditos/dia, resolução, marca d'água sim/não |
| Pequeno | Criador iniciante | créditos/mês, projetos, exportação |
| Médio | Criador frequente | idem, prioridade de fila |
| Alto | Canal/equipe pequena | idem, upscale incluso |

Crédito é unidade do produto, não dólar da API. Uma geração com IA custa N créditos conforme operação (gerar, correção em área, ampliar); o preço em créditos sai da margem medida em `teste-economico-openai.md`.

## Modelo de dados (rascunho, não aplicado)

```sql
-- profiles: uma linha por usuário do Supabase Auth
create table profiles (id uuid primary key references auth.users, display_name text, created_at timestamptz default now());
create table plans (id text primary key, name text not null, monthly_credits int not null, daily_free_credits int not null default 0, active boolean default true);
create table credit_entries (id bigint generated always as identity primary key, owner_id uuid not null references profiles, kind text not null check (kind in ('daily_grant','plan_grant','spend','refund','expire')), amount int not null, reason text, job_id uuid, grant_day date, created_at timestamptz default now(),
  unique (owner_id, grant_day) );  -- impede 2 concessões diárias na mesma conta
alter table credit_entries enable row level security;
create policy own_entries on credit_entries for select using (owner_id = auth.uid());
-- escrita só pelo servidor (service role); o cliente nunca grava créditos.
```

## Decisões que preciso de você

1. **Provedor de conta:** seguir a proposta (Supabase Auth com Google) ou outro?
2. **Quem cria os recursos:** você abre o projeto Supabase de teste e me passa as chaves públicas, ou autoriza eu criar pelo conector (isso pode gerar custo)?
3. **Números do plano grátis:** créditos por dia, quanto custa cada geração em créditos e teto global diário de gasto.
4. **Nomes e valores dos planos pagos:** só depois de medir margem; posso deixar tudo em configuração (`plans`) para você preencher.
5. **Consentimento e privacidade:** texto de termos e política antes de abrir cadastro.

## Ordem de implementação sugerida

1. Migração SQL e políticas RLS num projeto de teste; teste com duas contas (critério 1 da arquitetura).
2. Login Google no app + sessão; projetos e rascunho migram de IndexedDB para a conta com cópia local preservada.
3. Saldo e concessão diária no servidor; interface mostra saldo antes de gerar.
4. Planos e limites; Stripe em modo de teste por último.


## Política de reconciliação de créditos (2026-10-14)

- **Falha definitiva do fornecedor** (nada entregue): o crédito é estornado no servidor. Se o estorno falhar (rede ou 5xx), o pedido fica com `refundPending` e o estorno é refeito ao reiniciar o servidor e ao consultar o pedido.
- **Timeout ou interrupção** (`unknown`): o crédito **não** é estornado automaticamente, porque o fornecedor pode ter cobrado e entregue. A pessoa vê a mensagem de que o resultado e a cobrança precisam ser conferidos. Estorno manual exige conferir o fornecedor e chamar `refund_credit` com a chave de serviço; ainda não há tela para isso.
- **Dono do pedido**: com créditos ativos, consultar, baixar ou excluir um pedido exige a sessão da conta que o criou.
- **Nível do crédito** (Avançado, Intermediário, Grátis) e **benefícios por plano** ainda não alteram modelo, qualidade, fila nem limite de projetos. A interface diz isso. Decidir esta regra é pré-requisito para cobrar.
- **Ligar cobrança**: com `GENERATION_ENABLED=true`, defina `ACCOUNT_CREDITS_ENFORCED` explicitamente. Em `NODE_ENV=production` o servidor não sobe sem a variável.
