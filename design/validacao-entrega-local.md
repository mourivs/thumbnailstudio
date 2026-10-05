# Validação da entrega local

16/09/2026 · Thumbnail Studio

- Compilação de produção: passou (`npm run build`).
- Navegador: 16 testes passaram em Chrome desktop e celular emulado (`npm test`, 1,3 min).
- API local: 5 testes passaram (`npm run test:api`), com fornecedores simulados e sem chamadas pagas.
- Arquivo privado `.local/ledger.json`: acesso HTTP pelo Vite recusado com 403.
- Benchmark: execução em modo de plano conferida; nenhuma imagem solicitada a um fornecedor.

Fluxos verificados: descrição e anexos; favoritos; carrosséis em leque e circular; seleção de referência; filtros e estados vazios; oito estilos; caracteres acentuados; arraste de texto; fontes e logo; desfazer/refazer; versões e comparação; PNG/JPG; PNG correspondente ao canvas; reabertura após recarregar; teclado; movimento reduzido; retomada de pedido sem duplicar POST; exclusão do resultado privado.

Correções encontradas durante a revisão: imagens do carrossel circular cobriam seus controles no desktop; o primeiro ajuste afetou sua largura móvel, que também foi corrigida. Os testes finais passaram nos dois formatos.

A API de teste verifica validação de arquivos, credenciais ausentes, origem externa, token local, idempotência concorrente, orçamento persistente, exclusão e recuperação de pedidos interrompidos. Isso não substitui auditoria de segurança para produção.

Limites: celular emulado, sem aparelho físico; geração real não executada; fidelidade facial, latência e custo faturado de fornecedores não medidos. Adaptação multiusuário e cobrança ainda não implementadas.
