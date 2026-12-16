<div align="center">

<img src="public/favicon.svg" width="64" alt="" />

# Thumbnail Studio

**Thumbnails para YouTube no estilo dos canais que mais crescem no seu nicho.**
Descreva o vídeo, escolha uma referência e receba uma imagem pronta para editar, com texto 3D de verdade, camadas editáveis e o seu rosto tratado como requisito de qualidade.

![React 19](https://img.shields.io/badge/React-19-ed9888?style=flat-square&logo=react&logoColor=white&labelColor=16181d)
![Vite 8](https://img.shields.io/badge/Vite-8-ed9888?style=flat-square&logo=vite&logoColor=white&labelColor=16181d)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-ed9888?style=flat-square&logo=typescript&logoColor=white&labelColor=16181d)
![Tailwind 4](https://img.shields.io/badge/Tailwind-4-ed9888?style=flat-square&logo=tailwindcss&logoColor=white&labelColor=16181d)
![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20RLS-ed9888?style=flat-square&logo=supabase&logoColor=white&labelColor=16181d)
![Playwright](https://img.shields.io/badge/Playwright-120%2B%20testes-ed9888?style=flat-square&logo=playwright&logoColor=white&labelColor=16181d)

<br/>

<img src="docs/media/landing.png" alt="Página inicial do Thumbnail Studio" width="100%" />

</div>

---

## Por que existe

A maioria das thumbnails virou a mesma fórmula: foto em alta, texto grande, contorno preto e uma cor gritante. Quando todo mundo faz igual, o olho cansa.

O Thumbnail Studio parte do que já funciona **no seu nicho e no seu país**: você junta as capas dos canais que admira, descreve o seu vídeo e a IA segue a composição, o enquadramento e o ritmo da referência. O resultado nunca é uma imagem fechada: cada texto continua editável, com efeitos e um motor de **texto 3D com perspectiva real** feito no próprio navegador.

## O que ele faz

| | |
|---|---|
| **Estúdio guiado** | Três passos: descreva o vídeo, escolha uma referência (opcional), gere e ajuste. A cena vira uma frase que você completa ("2 pessoas, cara de surpresa, em casa, clima épico"). |
| **Referências por @** | Digite o @ do canal e o campo completa sozinho com foto, nome, país e inscritos. Um @ que não existe no YouTube é avisado na hora. Só as capas entram no acervo, sem baixar vídeos. |
| **Texto 3D de verdade** | Não é sombra empilhada: o texto vira um plano no espaço, inclinado com perspectiva, extrudado em profundidade, espelhável e girável. Ângulos prontos (Chão, Parede, Herói) e ajuste fino. |
| **Editor por camadas** | Alças no canvas para escalar, girar e esticar; formas, logo, ajustes de imagem, estilos de texto, histórico de versões e prévia de como fica no YouTube (início, busca, celular). |
| **Correção por área** | Pinte só o pedaço que a IA deve refazer; o resto da imagem fica intocado. Proteção automática de rosto com detecção local. |
| **Créditos transparentes** | 3 créditos por dia no plano grátis. Operação manual nunca gasta crédito; pedido pago de IA é sempre explícito e confirmado. Uma imagem por geração confirmada. |
| **Privado por padrão** | Projetos ficam no navegador; contas com Supabase e RLS. Exportar e apagar os próprios dados (LGPD) direto em Ajustes. |

<table>
<tr>
<td width="50%"><img src="docs/media/studio.png" alt="Estúdio: descreva o vídeo e escolha uma referência" /></td>
<td width="50%"><img src="docs/media/dashboard.png" alt="Painel com créditos, ritmo e limites" /></td>
</tr>
<tr>
<td align="center"><sub>Estúdio em três passos</sub></td>
<td align="center"><sub>Painel de vidro com dados reais</sub></td>
</tr>
</table>

## Tecnologia que chama atenção

- **Renderizador próprio em Canvas 2D.** Toda a thumbnail (fundo, formas, logo e textos) é desenhada no mesmo motor que exporta em 1280, 1920, 2560 e 3840 px. O texto 3D projeta o texto numa malha de triângulos com mapeamento afim por pedaço, rotação nos eixos X/Y, perspectiva e extrusão em camadas sombreadas, sem WebGL e sem biblioteca 3D.
- **Visão computacional no navegador.** Detecção de rostos com MediaPipe Tasks Vision rodando localmente, para proteger a identidade nas correções por IA sem enviar a foto para lugar nenhum além do pedido confirmado.
- **API Node enxuta e auditável.** Servidor HTTP sem framework (`server/app.mjs`) com token por sessão, limite de taxa, reserva e conferência de orçamento por pedido, recomposição de máscara com `sharp` e bloqueio de hosts fora da lista.
- **Créditos com contabilidade.** Cada geração reserva, confirma ou devolve valor; o painel mostra orçamento, pedidos e acervo em tempo real.
- **Interface com movimento e acessibilidade.** React 19, Motion e GSAP para transições; tudo com teclado, foco visível e `prefers-reduced-motion` respeitado. Componentes adaptados do 21st.dev à identidade do estúdio (vidro ajustável, holofote, feixe de borda).
- **Pronto para produção.** PWA, Open Graph, sitemap e `robots.txt` gerados no build, página 404 própria, CI no GitHub Actions.
- **Qualidade medida.** Mais de 120 testes Playwright em desktop e celular (com guarda de rede que reprova qualquer chamada externa), além de testes de API, unidade e conta em `node:test`.

| Camada | Escolha |
|---|---|
| Interface | React 19 · TypeScript · Vite 8 · Tailwind CSS 4 · Motion · GSAP · Lucide/Tabler |
| Edição | Canvas 2D próprio · 24 famílias tipográficas locais (`@fontsource`) |
| Visão | MediaPipe Tasks Vision (rosto, local) |
| Servidor | Node.js (HTTP nativo) · sharp |
| Contas | Supabase Auth (Google) · Postgres com RLS · exclusão de conta via RPC |
| Testes | Playwright · node:test · GitHub Actions |

## Como rodar

Requisitos: Node.js 22+ e npm.

```bash
git clone https://github.com/mourivs/thumbnailstudio.git
cd thumbnailstudio
npm install          # também prepara o detector de rostos local
npm run dev          # interface em http://127.0.0.1:5174 e API em 127.0.0.1:5175
```

Sem chaves de API, o estúdio funciona com a **imagem demo**: editor, texto 3D, formas, exportação e referências locais. A geração por IA só liga com as variáveis do fornecedor em `.env.local` e nunca é chamada pelos testes.

| Comando | Para quê |
|---|---|
| `npm run build` | Checagem de tipos e build de produção |
| `npm test` | Suíte Playwright isolada (desktop e celular) |
| `npm run test:api` | Testes do servidor: geração, créditos, orçamento, acervo |
| `npm run test:unit` / `npm run test:account` | Estado de geração, salvamento e conta |

## Como está organizado

```
src/
  components/   telas (Estúdio, Editor, Referências, Painel, site) e ui/ reutilizável
  lib/          renderizador, modelo da cena, créditos, contas, fontes, detecção de rosto
server/         API local: geração, acervo de referências, fotos de canal, créditos
tests/          Playwright e testes de unidade
design/         direção visual aprovada, fluxos, auditorias e plano de lançamento
```

## Princípios do produto

- Uma imagem por geração confirmada; nada de gerar em lote escondido.
- Textos sempre editáveis depois da geração.
- Projetos privados por padrão.
- Operação manual e pedido pago de IA sempre separados e claros.
- Preservar a identidade das pessoas é requisito de qualidade, sem prometer fidelidade infalível ou viralidade garantida.

## Estado

Em desenvolvimento ativo, rumo ao beta privado. Fornecedores, preços e limites finais ainda estão sendo definidos. O histórico completo de entregas está em [CHANGELOG.md](CHANGELOG.md) e o roteiro em [design/plano-mestre-lancamento-v1.md](design/plano-mestre-lancamento-v1.md).

<div align="center"><sub>Feito no Brasil por <a href="https://github.com/mourivs">@mourivs</a>.</sub></div>
