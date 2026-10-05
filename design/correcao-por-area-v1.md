# Correção por área · versão 1

05/10/2026 · implementação local; sem teste pago.

## Objetivo
O teste real de correção (ver validacao-qualidade.md) alterou rosto, pele e mãos além do pedido. A correção por área limita a mudança à região escolhida pelo usuário e garante, por composição local, que o resto da imagem seja o da versão anterior.

## Como funciona
1. O usuário pinta a área em Selecionar área para IA. A máscara é um PNG 1280 × 720 (branco = pode mudar) guardado em `pendingEdit.mask` do projeto, de modo que a retomada após recarregar reenvia o mesmo pedido.
2. O servidor valida a máscara (PNG, até 4 MB, cobertura entre 0,5% e 90%) **antes** de reservar orçamento e calcula uma descrição da região (caixa delimitadora em porcentagens), usada no prompt.
3. OpenAI: a máscara é enviada no campo `mask` (alfa 0 na área editável, mesma dimensão da imagem base normalizada). Google: sem máscara; a região vai apenas descrita no prompt.
4. Com o resultado em mãos, o servidor recompõe: `saída = original × (1 − α) + resultado × α`, onde α é a máscara binarizada com feather gaussiano aplicado só para dentro da área (σ ≈ largura/256). Fora da área α = 0, portanto os pixels são idênticos aos da imagem anterior.

## Limites conhecidos
- A recomposição garante o que fica fora da área; **não** garante qualidade dentro dela nem coerência de luz nas bordas. Revisar o resultado e comparar versões.
- **Confirmado em teste real:** se o rosto estiver dentro da área, o modelo o reconstrói e a pessoa deixa de ser reconhecível. Use a correção em área para fundo, objetos e cenário, não para alterar o rosto.
- A base é a imagem do projeto na resolução guardada; imagens de gerações antigas podem ter menos resolução.
- Não se sabe ainda se os modelos usados respeitam o campo `mask`; por isso a recomposição é feita sempre, independentemente do fornecedor.
- Seleção por pincel exige ponteiro/toque; teclado usa os atalhos de região. Não há seleção por contorno de pessoa ou objeto.
- Texto incorporado na imagem por IA fica sujeito à mesma regra: só muda se estiver dentro da área.

## Validação
Contratos e recomposição em `server/generation.test.mjs` (pixels dentro e fora da área, máscara enviada ao fornecedor, rejeição antes do orçamento). Interface em `tests/area-edit.spec.ts`. Rodada paga com foto real autorizada em 05/10/2026: fora da área 0 pixels diferentes; dentro da área, com o rosto selecionado, a identidade NÃO foi preservada. Ver validacao-qualidade.md.

## Proteger rosto · 05/10/2026

Consequência do teste de identidade: a seleção ganhou uma segunda camada, **Proteger rosto** (azul). A máscara enviada à IA passa a ser *área pintada (ou a imagem inteira, se nada foi pintado) menos a zona protegida*. Assim:
- uma área pintada por engano sobre o rosto tem essa parte retirada, e a interface avisa;
- uma correção sem área (por exemplo, "fundo mais escuro") deixa de regenerar a imagem inteira: só o que está fora da zona protegida pode mudar, e o rosto permanece idêntico pela recomposição;
- a proteção fica salva no projeto (`project.protect`) e continua valendo nas correções seguintes; a área pintada é consumida a cada correção.

Limites: o usuário marca o rosto à mão (pincel ou atalhos de região); não há detecção automática de rostos. O que a IA reconstrói fora da zona protegida continua sujeito a revisão. A proteção não permite mudar a expressão: para isso ainda não existe um caminho que preserve a identidade (ver validacao-qualidade.md). Testado em tests/area-edit.spec.ts (máscara efetiva = área − proteção, proteção persistente), sem chamadas pagas; ainda não validado em rodada real paga.
