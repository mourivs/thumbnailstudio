# Plano mestre · do site pronto ao crescimento (v1, 15/12/2026)

Este documento continua o `plano-30-dias-v1.md` e a `arquitetura-beta-privado.md` sem substituí-los. Ele reúne em um só lugar o roadmap de produto, os fluxos de trabalho, o posicionamento, o marketing e a distribuição, além de segurança e estabilidade. Os números de preço, orçamento e fornecedores continuam **indefinidos**: onde aparecem, são perguntas, não decisões.

Regras que valem para tudo abaixo (do `AGENTS.md`): uma imagem por geração confirmada, textos sempre editáveis, projetos privados por padrão, IA paga sempre distinta de operação manual, nenhuma função simulada como real e nenhuma promessa de fidelidade perfeita ou de viralidade.

---

## 1. Onde estamos (15/12/2026)

**Pronto e testado**
- Estúdio: briefing, referência por nicho e país (1.539 itens), geração com confirmação, editor em camadas (texto, formas, fontes, transformações), correção por área com proteção de rosto, upscale até 4K sem créditos e exportação.
- Site: landing, planos, ajuda, privacidade, termos, entrada com aceite, welcome de primeira visita, 404 personalizada, rodapé, PWA (manifest e ícones), Open Graph, `robots.txt` e `sitemap.xml` gerados no build.
- Conta: login Google (modo de teste), 3 créditos diários no Supabase com RLS, exportar e apagar dados, excluir conta (migração aplicada, perfil e créditos caem em cascata).
- Qualidade: `tsc` + build, testes de API (46), unidade, conta e suíte Playwright.

**Falta e depende do proprietário** (bloqueia lançamento público)
| Item | Onde entra |
|---|---|
| Domínio de produção | `SITE_URL` no build (sitemap, canonical, og:image absolutos) |
| Controlador e e-mail do encarregado (DPO) | `src/components/Legal.tsx` |
| E-mail de suporte e redes | `src/lib/site.ts` |
| Preços e limites dos planos | `src/lib/site.ts` e tabela `plans` |
| Fornecedor de hospedagem, fila e pagamento | `arquitetura-beta-privado.md` |
| Thumbnails próprias autorizadas para a vitrine | landing |
| Publicar o app OAuth do Google | Google Cloud `thumbnail-studio-517707` |
| Revisão jurídica de termos e privacidade | antes do público |

---

## 2. Roadmap em fases

Cada fase só começa quando a anterior cumpre seus critérios de saída.

### Fase 0 · Site pronto (agora)
- [x] 404 personalizada, sitemap, robots, canonical, OG absoluto com `SITE_URL`.
- [x] Migração LGPD conferida no banco.
- [ ] Dados do proprietário preenchidos (tabela acima).
- [ ] CI no GitHub Actions: `tsc -b`, build, API, unidade e Playwright em cada push.
- [ ] Code splitting: o chunk principal tem ~920 kB. Meta: menos de 350 kB na primeira tela, com editor, biblioteca e diálogos sob demanda.
- **Saída:** suíte verde no CI, Lighthouse ≥ 90 em desempenho, acessibilidade e SEO na landing, nenhum placeholder visível.

### Fase 1 · Beta privado (5 a 30 pessoas)
- Servidor de geração hospedado, com segredos em cofre e `spend_credit` usando a `service_role` só no servidor.
- Créditos cobrados de verdade: reserva antes, confirmação ou estorno depois, idempotência por pedido.
- Projetos e versões no Supabase Storage com URLs assinadas e privados por padrão. Hoje ficam no navegador.
- Observabilidade: erros no front e no servidor, logs sem dados pessoais, alarme de gasto de IA.
- Canal de feedback dentro do app (botão "Enviar comentário" com print opcional).
- **Saída:** 7 dias sem incidente de crédito, custo médio por geração medido, 70% dos convidados exportam pelo menos uma thumbnail.

### Fase 2 · Lançamento público
- Pagamento (fornecedor a decidir): checkout, portal, webhooks assinados, upgrade e downgrade.
- E-mails transacionais: boas-vindas, recibo, créditos renovados (opcional) e conta excluída.
- Status público e página de mudanças ("Novidades").
- **Saída:** pagamento real de valor mínimo testado e reembolsado, revisão jurídica feita.

### Fase 3 · Crescimento
Funções novas da seção 3, priorizadas pelos dados do beta.

---

## 3. Funções novas (backlog priorizado)

Prioridade P1 = maior impacto por esforço. Itens marcados *IA paga* consomem crédito e sempre pedem confirmação.

| P | Função | Por quê | Tipo |
|---|---|---|---|
| P1 | **Teste A/B de thumbnails**: gerar 2 a 3 variações de texto e cor (manual) e exportar o conjunto | É o pedido nº 1 de criadores; variações de texto não custam IA | Manual |
| P1 | **Prévia no feed**: ver a thumbnail em mosaico do YouTube (desktop, celular, modo escuro, com duração) | Ajuda a decidir legibilidade no tamanho real | Manual |
| P1 | **Kit do canal**: fontes, cores, logo e rosto salvos e aplicados em todo projeto novo | Consistência visual e menos passos | Manual |
| P1 | **Verificador de legibilidade**: contraste do texto, tamanho mínimo no celular, área segura do selo de tempo | Qualidade objetiva, sem prometer cliques | Manual |
| P2 | **Remover fundo** da foto enviada | Base de quase toda thumbnail com pessoa | IA paga ou local |
| P2 | **Variação de expressão** preservando identidade | Depende do teste pago ainda pendente | IA paga |
| P2 | **Modelos por nicho**: layouts editáveis prontos (reação, antes/depois, top 5, tutorial) | Começo rápido sem gerar | Manual |
| P2 | **Histórico de versões com comparação** já existe local; levar para a nuvem | Continuidade entre aparelhos | Manual |
| P3 | **Integração com o YouTube** (OAuth): subir a thumbnail direto no vídeo | Fecha o fluxo; exige verificação do Google | Manual |
| P3 | **Equipes**: compartilhar projeto com editor ou designer, comentários na imagem | Plano Avançado | Manual |
| P3 | **Biblioteca pessoal de referências** (salvar e marcar) | Já existe acervo; falta o "meu" | Manual |
| P3 | **Idiomas**: espanhol e inglês na interface | Acervo já cobre vários países | Manual |

Fora de escopo por regra do produto: gerar várias imagens por pedido sem confirmação, texto queimado na imagem sem camada editável e "pontuação de viralidade".

---

## 4. Fluxos de trabalho

### Do usuário
1. **Primeira visita:** landing → "Testar com imagem demo" (sem conta) → editor → exportar. Meta: thumbnail exportada em menos de 2 minutos.
2. **Criador recorrente:** entrar → kit do canal já aplicado → descrever vídeo → referência sugerida pelo nicho do welcome → gerar → ajustar texto → prévia no feed → exportar ou enviar ao YouTube.
3. **Variações:** projeto pronto → "Criar variação" (duplica camadas, muda texto e cor) → exportar pacote.
4. **Créditos acabando:** aviso no 2º crédito gasto → mostra o que ainda é grátis (editar, upscale, exportar) → planos.

### Do time (desenvolvimento)
- **Branch por função**, PR com CI verde obrigatório e revisão dos guardiões: produto, UX e acessibilidade, créditos e segurança, qualidade e testes.
- **Ritual semanal:** métricas da seção 8, custo de IA, erros, feedback do beta, replanejamento.
- **Mudança de copy pública:** passa pelo guardião de produto, que confere que nada é prometido além do real.
- **Lançamento de função:** flag desligada → beta → todos, com nota em "Novidades".

---

## 5. Posicionamento

**Para quem:** criadores brasileiros de YouTube, de pequenos a médios (1 mil a 500 mil inscritos), que fazem a própria thumbnail ou pagam pouco por ela. Secundário: editores e social media que atendem vários canais.

**Problema:** a thumbnail decide o clique, mas fazer uma boa exige design, tempo e referência do que funciona no nicho.

**Proposta:** "A thumbnail do seu vídeo, no estilo que funciona no seu nicho." Referência real por nicho e país, uma imagem por pedido, texto sempre editável e exportação em 4K.

**Diferenciais verificáveis (usar só estes):**
- Acervo de referências organizado por nicho, país e canal.
- Texto em camadas editáveis, nunca queimado na imagem.
- Proteção do rosto nas correções por IA (sem prometer fidelidade perfeita).
- Upscale e exportação sem gastar crédito.
- 3 créditos grátis por dia com login Google.
- Em português, com privacidade por padrão e LGPD de verdade (exportar e apagar).

**Contra quem:** editores genéricos (Canva e similares, sem referência de nicho), geradores de imagem genéricos (texto ruim, não editável) e designers freelancers (caros e lentos). Não citar marcas concorrentes em material público sem revisão.

**Tom:** direto, de criador para criador, sem hype. Nunca "viralize", "garantido" ou "100% fiel".

---

## 6. Marketing e distribuição

### Canais por ordem de prioridade
1. **YouTube (o próprio público):** série curta "Refazendo a thumbnail de um inscrito" com autorização por escrito, e tutoriais de 60 segundos em Shorts. O produto aparece trabalhando, sem promessa de resultado.
2. **SEO de conteúdo:** páginas de ajuda e artigos como "tamanho de thumbnail do YouTube", "fonte para thumbnail", "como fazer thumbnail de gameplay" e "thumbnail no celular". Cada artigo termina com o estúdio aberto num modelo daquele tema.
3. **Comunidades:** grupos e servidores de criadores (Discord, Reddit BR, grupos de edição). Presença como ajuda, não spam.
4. **Parcerias com criadores pequenos e médios:** acesso ao plano Avançado em troca de feedback e menção espontânea, sempre com "#publi" quando houver contrapartida.
5. **Indicação:** convidar um criador dá créditos bônus aos dois. Depende de preço e limites decididos.
6. **Diretórios de ferramentas:** Product Hunt, Futurepedia e listas de ferramentas de IA, só depois do lançamento público.

### Funil e métricas
| Etapa | Métrica | Meta inicial (ajustar com dados) |
|---|---|---|
| Visita | visitantes únicos/semana | baseline no 1º mês |
| Ativação | % que exporta 1 thumbnail na 1ª sessão | ≥ 35% |
| Conta | % de ativados que entra com Google | ≥ 40% |
| Retenção | volta na semana seguinte | ≥ 25% |
| Receita | conversão para plano pago em 30 dias | definir quando houver preço |

**Analytics:** usar uma ferramenta sem cookies de rastreamento, como Plausible, Umami ou equivalente, para dispensar banner de consentimento. O fornecedor ainda precisa ser escolhido. Eventos: `demo_start`, `export`, `signin`, `generation_confirmed`, `credits_empty`, `plan_view`.

### Calendário de lançamento (relativo)
- **L−30:** lista de espera na landing com e-mail opcional e aviso LGPD; começar a série no YouTube.
- **L−14:** beta privado com 20 a 30 criadores; coletar depoimentos autorizados e thumbnails reais para a vitrine.
- **L−0:** lançamento com vídeo de demonstração, post nas comunidades e e-mail para a lista.
- **L+7:** primeira nota "Novidades" com o que mudou pelo feedback.
- **L+30:** retrospectiva de métricas e decisão sobre Product Hunt e diretórios.

---

## 7. Segurança e estabilidade

### Segurança (checklist antes do público)
- [x] RLS em todas as tabelas; funções de crédito `security definer` com `search_path` vazio.
- [x] Exclusão de conta pelo titular, com cascata conferida no banco.
- [ ] `service_role` só no servidor; nunca `VITE_`. Varredura de segredos no CI (gitleaks ou equivalente).
- [ ] Cabeçalhos HTTP no host: CSP (imagens do Unsplash e do Supabase liberadas), HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` (câmera e microfone negados).
- [ ] Rate limit por usuário e IP na geração. O IP é sinal auxiliar, nunca regra única.
- [ ] Upload: limite de tamanho, checagem de tipo real pelos bytes, remoção de EXIF/GPS antes de enviar à IA.
- [ ] Webhooks de pagamento com assinatura verificada e idempotência.
- [ ] Rodar o guardião de créditos e segurança e o `claude-security:scan` antes de cada fase.

### Estabilidade
- [ ] CI com a suíte completa; teste instável é bug, não retry.
- [ ] Erros do front e do servidor em ferramenta de monitoramento, com alerta.
- [ ] Backup diário do banco e teste de restauração mensal.
- [ ] Deploy com reversão em 1 clique e ambiente de homologação.
- [ ] Teste de carga: 20 gerações simultâneas, fila sem perda de crédito.
- [ ] Orçamento de desempenho: LCP < 2,5 s, INP < 200 ms e CLS < 0,1 na landing e no estúdio, em celular médio.

---

## 8. Design e responsividade

- Direção aprovada: tela inicial v3 (grafite e coral, Cormorant Garamond + Space Grotesk) e editor v2. Não trocar sem nova aprovação.
- Larguras verificadas a cada mudança de tela: 360, 390, 768, 1024, 1440 e 1920. Nenhuma rolagem horizontal e alvos de toque ≥ 44 px no celular.
- Editor no celular: edição de texto, cor e posição completa; camadas avançadas podem pedir tela maior, mas sempre com aviso e nunca com botão quebrado.
- Teclado completo, foco visível, `prefers-reduced-motion` respeitado em todas as animações e contraste AA.
- Páginas próprias e temáticas: landing, planos, ajuda, privacidade, termos, entrar, 404 e welcome. Próximas: "Novidades", status e artigos de ajuda.

---

## 9. Próximos passos imediatos

1. Proprietário: preencher os dados da tabela da seção 1 e escolher domínio e hospedagem.
2. Time: CI no GitHub Actions e code splitting (Fase 0).
3. Time: protótipo de "Prévia no feed" e "Teste A/B" (P1, sem custo de IA).
4. Marketing: definir a ferramenta de analytics sem cookies e abrir a lista de espera.
