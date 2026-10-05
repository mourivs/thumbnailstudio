# Validação de qualidade para uso diário

Registrar para cada resultado: modelo, qualidade, briefing, consentimento/origem dos materiais, tempo, tokens, custo estimado e revisão humana. Usar as mesmas entradas ao comparar modelos. Nada de nota automática de viralidade.

## Casos mínimos

1. Objeto/IRL sem pessoa e sem texto: respeitar exclusão, hierarquia, proporção e leitura a 320px.
2. Vlog com foto autorizada: comparar anatomia facial, cabelo, tom de pele e marcas com a origem; cenário e roupa só quando pedidos.
3. Gameplay: dois personagens, mãos, interação física, objetos e geometria coerentes.
4. Texto incorporado: frase exata, acentos, contraste e ausência de texto extra.
5. Correção: mudar só o que foi solicitado; comparar rosto e composição antes/depois; preservar camadas manuais e versões.
6. Referência de estilo: aproveitar composição/cor sem copiar rosto, texto, logo ou identidade do canal de referência.

Classificação por critério: aprovado, revisar ou rejeitado, com motivo. Falha relevante de identidade, texto incorreto ou alteração fora do pedido rejeita o resultado. Salvar a versão anterior e não gerar nova tentativa automaticamente.

Nesta implementação, os contratos e a persistência são testados com respostas simuladas. Isso não comprova fidelidade visual. O histórico já contém um teste sem pessoas que gerou uma pessoa indevidamente. A orientação foi reforçada; a eficácia depende de novo teste real.

Para validar identidade pessoal, ainda falta uma foto do fundador explicitamente destinada a esse teste. A ilustração burger-demo.png pode testar continuidade de um personagem sintético, mas não substitui avaliação com foto real. Não gastar em uma bateria completa até revisar os primeiros resultados.

## Teste real econômico · 19/09/2026

Duas chamadas OpenAI Flare em qualidade low, usando o personagem sintético de public/assets/burger-demo.png e uma referência importada do acervo. Nenhuma foto pessoal foi usada.

| Etapa | Tempo do pedido | Custo estimado por uso |
| --- | --- | --- |
| Geração com a frase ISSO É COMIDA? | 14,956 s | US$ 0,015481 |
| Correção para fundo azul mais escuro | 13,572 s | US$ 0,020384 |
| Total | | US$ 0,035865 |

Valores calculados a partir do uso retornado, não conciliados com fatura. Evidências privadas em .local/daily-validation/create.png, edit.png e respectivos JSONs. Saídas normalizadas em 1280 × 720.

Revisão visual: texto solicitado legível e com acento; composição e assunto reconhecíveis. A edição conservou o texto e a estrutura geral, mas também modificou detalhes do rosto, pele e mãos além da mudança de fundo solicitada. Resultado rejeitado para o critério estrito de correção localizada e preservação de identidade. Nitidez excessiva e pele com aparência ilustrada exigem revisão. Não apresentar a continuidade de personagem como identidade garantida.

Próxima melhoria de qualidade: edição por área/máscara e composição que conserve pixels fora da região escolhida, seguida de comparação visual. **Implementada em 05/10/2026** (ver correcao-por-area-v1.md), ainda sem teste real pago. Ainda pendentes os testes reais de gameplay, exclusão de pessoas e identidade com foto pessoal autorizada. Nenhuma nova chamada paga deve ser feita automaticamente para compensar a falha.

## Teste de identidade com foto autorizada · 05/10/2026

Foto de um cliente que joga Call of Duty, enviada pelo proprietário do projeto com a informação de que o cliente autorizou o uso. Duas chamadas OpenAI Flare em qualidade low, sem repetição automática. Evidências privadas em .local/identity-test/ (foto original não copiada; gen.png, edit.png, mask.png, compare.png).

| Etapa | Tempo | Custo estimado por uso |
| --- | --- | --- |
| 1. Geração com a foto como referência de identidade (gameplay, sem texto) | 12,4 s | US$ 0,010078 |
| 2. Correção em área: expressão para sorriso, com o rosto dentro da área (elipse, 22% da imagem) | 17,9 s | US$ 0,010963 |
| Total | | US$ 0,021041 |

Estimativas calculadas do uso retornado, não conciliadas com fatura.

**Geração (1): revisar, tendendo a aprovado.** Piercing na sobrancelha, bigode, pintas, tatuagem, corrente, regata e cabelo preso foram mantidos; reconhecível como a mesma pessoa. Mudanças: pele mais lisa e nítida, expressão de choque pedida no briefing. A IA inventou um emblema que lembra marca de jogo e um cronômetro; conferir antes de usar.

**Correção em área (2): rejeitada para identidade dentro da área.**
- Fora da área: 0 de 1.029.400 pixels diferentes (delta máximo 0). A recomposição cumpre o que promete.
- Dentro da área: 92% dos pixels mudaram além de 8 níveis. O rosto deixou de ser reconhecível como o mesmo: formato do rosto e do queixo, tom de pele mais claro, olhos castanhos viraram claros, sobrancelhas, nariz e linha do cabelo diferentes. Mantiveram-se só acessórios e bigode.
- Sem costura visível na borda da elipse. O problema não é a recomposição, é o modelo reconstruindo o rosto inteiro quando ele está na área.

Conclusão: a correção em área protege o que fica fora dela, mas **não** preserva a identidade do que está dentro. Para mudar a expressão com fidelidade, esta abordagem não serve. Não prometer o contrário.

Próximas ações propostas (sem chamadas pagas automáticas): avisar, antes de confirmar, quando a área cobrir um rosto; oferecer a área já excluindo o rosto por padrão; e investigar para expressão faciais um caminho que mantenha o rosto original (por exemplo, nova geração a partir da foto, ou composição preservando o recorte original do rosto).
