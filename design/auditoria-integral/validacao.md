# Validação em andamento

## Conta e reconciliação concorrente

- `npm run test:account`: quatro testes offline usando o módulo real de account.ts com SDK substituído por fixture: saldo atrasado após logout, troca de conta, saída com erro e perfil sem plano. Aviso experimental do Node é restrito ao mecanismo de isolamento dos testes.
- Acentos corrompidos de mensagens de account.ts corrigidos.
- `npm run build`: aprovado após correção das mensagens e testes de conta.
- Reconciliação: teste com oito consultas simultâneas a um pedido com estorno pendente, enquanto outro pedido conclui. Uma chamada de estorno e ambos os registros preservados.
- A regressão revelou EPERM transitório na troca do ledger no Windows com leitura concorrente. Corrigido com repetição limitada apenas do rename local para EPERM/EACCES/EBUSY, mantendo fila única de escrita. Nenhum reenvio de IA.
- `npm run test:api`: 46/46 aprovados após essa correção. A execução anterior tinha 45/46 por EPERM, registrada aqui para não ocultar a falha.

## Limite geral de requisições · retomada após interrupção

`npm run test:api`: 45/45 aprovados, incluindo oito cenários novos de rate limiting. Execução offline com fornecedores simulados e arquivos temporários, sem chamadas pagas. Verifica janelas móveis/expiração, concorrência/liberação única, configuração inválida, config sem token, cabeçalhos forjados, consultas/downloads/escritas/rotas desconhecidas, tentativas não autorizadas, rajada simultânea e interrupção de upload parcial. Não representa teste de carga de produção nem validação de DDoS distribuído.

28/10/2026, aproximadamente 15:45 UTC: `npm run build` aprovado após alterações iniciais em GenerationDialog e account. TypeScript e Vite concluíram. Aviso: chunk principal acima de 500 kB. Este resultado não substitui testes funcionais ou avaliação de segurança.

QA independente executa baseline e prepara regressões; resultados serão consolidados aqui. Nenhuma chamada paga autorizada.

## Retomada com acompanhamento visual

- `npm run test:api`: 37/37 aprovados após correções, incluindo security.test. Execução fora do sandbox necessária para rename em arquivos temporários e loopback. Sem fornecedores reais.
- `npm run test:upscale`: 5/5 aprovados.
- `npm run build`: TypeScript e Vite aprovados após ajustes Home/Settings/GenerationDialog. Mantém aviso de chunk principal >500 kB.
- Segurança antes: 4/13 aprovados, 9 falhas reproduzidas. Depois: 13/13 aprovados. Execução intermediária dentro do sandbox falhou com EPERM em rename; repetida fora dele com sucesso.
- Browser: configurações Estúdio em tema escuro 1440×1000 e 390×844, sem overflow horizontal.
- Browser em contexto isolado e fornecedor simulado: preferência antiga ts-gen-confirmed:local=1 não inicia geração; janela mostra reserva; botão desabilitado antes do consentimento, habilitado após consentimento; cancelar mantém zero POSTs.
- Novo teste correspondente salvo em tests/generation-consent.spec.ts; CLI executada: 2/2 aprovados, desktop e celular, 33,2 segundos.
- Capturas nesta pasta: settings-confirmacao.png (claro), settings-dark-desktop.png, settings-dark-mobile.png, confirmacao-fornecedor-simulado.png.

Limites: não executada suíte E2E integral, corridas de auth ainda sem teste automatizado, design integral pendente, nenhuma validação de isolamento remoto ou qualidade de IA. Prévia atual serve somente frontend; API local não foi iniciada para evitar usar dados/credenciais reais durante revisão.
