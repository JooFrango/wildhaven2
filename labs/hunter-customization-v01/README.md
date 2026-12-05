# Laboratório de Personalização dos Hunters — V01

Branch `feat/hunter-customization-v01`, criada a partir de `origin/main` `d80c8b0`. Não houve PR nem mescla. Tudo o que mudou está em `labs/hunter-customization-v01/`.

Entrega da V01 conduzida de F0 a F11 com autonomia delegada em 2026-12-05.
- Decisões iniciais: [`DECISOES-V01.md`](DECISOES-V01.md).
- Plano: [`PLANO-V01.html`](PLANO-V01.html).
- Diário de execução: [`progresso/diario.md`](progresso/diario.md).

**A aprovação artística é do responsável e está pendente.** As duas revisões artísticas independentes sugerem **reprovar** a V01 como está. Os detalhes estão abaixo.

## Como abrir

```
node testes/montagem/servir.mjs 8708
```

Depois, abra `http://127.0.0.1:8708/hunter-customization-v01/index.html`. A página tem as abas Manual, Procedural, Visualizador, Diagnóstico e Multidão.

**Testes:** `node --test "testes/<suite>/**/*.test.mjs"`, com as suítes procedural, montagem, decalques, ui e cor. Resultado: 49/49.

## Tabela de estados

As colunas seguem o plano:
- **Produzido:** o arquivo existe.
- **Validado:** passou nos portões técnicos.
- **Aprovado interno:** veredito do avaliador artístico independente.
- **Publicado:** bytes e SHA-256 conferidos pela URL do GitHub.
- **Usuário:** aprovação artística do responsável.
- **Integrado:** está no jogo.

| Família | Qtd. | Produzido | Validado (técnico) | Aprovado interno (arte) | Publicado | Usuário | Integrado |
|---|---|---|---|---|---|---|---|
| Base Paramétrica V01 (LOD0/1/2, 37 morphs) | 3 GLB | sim | sim: 1.242 tri, desvio médio de 1,8 mm do V05, determinística | sem revisão própria; F8 nota 3 em identidade | sim | pendente | não |
| Corpos (tipos × sexo, via morphs) | 10 | sim | sim; 36 de 180 extremos dobram face visível (limitação 3) | F8: distribuição 4 | sim, na base | pendente | não |
| Rostos (presets) | 40 | sim | sim (`02-rostos.json`) | F8: mesmo crânio em todos (problema 3) | sim | pendente | não |
| Penteados (+10 variantes sob capacete, peso 0) | 40 (+10) | sim | sim: portão 130/130, sem atravessamento | F8: crespo parece pedra; nenhuma revisão dedicada | sim | pendente | não |
| Barbas | 15 | sim | sim | F8: barbas longas em cone | sim | pendente | não |
| Sobrancelhas | 10 | sim | sim | F8: quase invisíveis em 4 de 8 closes | sim | pendente | não |
| Pele, olhos e heterocromia | 16 tons, olhos, linha 23 | sim | sim (testes de cor e montagem) | F8: pele boa | sim | pendente | não |
| Marcas: cicatrizes, tatuagens, pinturas, naturais | 75 | sim | sim (decalques 10/10) | F8: estampas berrantes fogem do V05 | sim | pendente | não |
| Materiais e texturas | 35 camadas, 28 tinturas | sim | sim: sem costura, determinísticos | r2: textura 2 → 3 | sim | pendente | não |
| Roupas (camisa, calça, bota, luva) | 4 × 10 (80 GLB) | sim | parcial: bind ok (46/263 pares viram conflito medido; 61,4% das combinações válidas); pose: calças 9/10 em walk e 5/10 em run | **reprovado** (r2: média 2,58) | sim | pendente | não |
| Armaduras de teste | 8 (16 GLB) | sim | sim: portão 16/16; 41/320 pares viram conflito | sem revisão dedicada | sim | pendente | não |
| Gerador procedural e índice | — | sim | sim: dourado de 1.000 seeds; 0 inválidos | — | sim | pendente | não |
| Montador, interface e bench | — | sim | sim (montagem 14, ui 5) | — | sim | pendente | não |
| População (100 Hunters) | — | sim | sim: 100 válidos | **reprovado** (F8: média 2,71) | sim | pendente | não |

**Publicação:** os 229 GLBs (3 da base, 80 de roupas, 130 de cabelos e barbas, 16 de armaduras) tiveram bytes e SHA-256 conferidos pela URL raw do GitHub no commit `32bd197`: 229/229 iguais. Resultado em [`relatorios/tecnico/F11-verificacao-remota.json`](relatorios/tecnico/F11-verificacao-remota.json), gerado por `node ferramentas/node/verificar_remoto.mjs <commit> <saida>`.

## Evidências principais

- **Determinismo (G1):** base, cabelos, barbas, armaduras e roupas foram gerados de novo e comparados com os bytes publicados. Nenhum GLB diferente (diário, F11).
  - Três causas de não determinismo do Blender 5.3 foram corrigidas: ordem do BMesh, DECIMATE e iteração de `set`.
- **Encaixe:**
  - [`06-encaixe.json`](relatorios/tecnico/06-encaixe.json): roupas em bind, com 10 corpos e extremos de morph.
  - [`F10-pose-medidas.json`](relatorios/tecnico/F10-pose-medidas.json): roupas em 7 poses do V05.
  - [`03-encaixe.json`](relatorios/tecnico/03-encaixe.json): cabelos e barbas.
  - [`09-compatibilidade.json`](relatorios/tecnico/09-compatibilidade.json): armaduras.
- **Custo:** [`F9-benchmark.md`](relatorios/tecnico/F9-benchmark.md). Medição real na Iris Xe (Chrome com ANGLE/D3D11, sem vsync):

  | Cenário | Medido | Meta |
  |---|---|---|
  | 50 Hunters em LOD0 | 116 FPS, GPU 5,8 ms, CPU 7,4 ms | 60 FPS: atingida. GPU ≤ 4 ms e CPU ≤ 2 ms: não atingidas |
  | 200 Hunters com LOD | 34 FPS | 60 FPS: não atingida |

  O formato fundido (1 draw call por Hunter) vence o multi-malha.
- **Arte:**
  - [`10-roupas.md`](relatorios/arte/10-roupas.md) e [`10-roupas-r2.md`](relatorios/arte/10-roupas-r2.md): roupas.
  - [`F8-global.md`](relatorios/arte/F8-global.md): população, com as lâminas em `renders/f8/`.
- **Isolamento:**
  - `git diff --name-only d80c8b0..HEAD` só toca `labs/hunter-customization-v01/`.
  - O V05 continua com SHA-256 `1824a6c4…77ab3`.
  - Não houve arquivos em `.claude/`.

## Limitações reais

1. **Arte reprovada nas duas revisões independentes**, por problemas estruturais que não são correções automáticas:
   - silhueta quase única: as 10 camisas compartilham a mesma malha; as calças leem como legging ou balão;
   - luvas sem polegar;
   - remendos geométricos em triângulo;
   - rostos com o mesmo crânio;
   - crespo e barbas longas;
   - ruído do tricô e estampas berrantes.

   Cada item tem uma sugestão concreta em `F8-global.md` e `10-roupas-r2.md`.
2. **Desempenho abaixo do orçamento:**
   - com 50 Hunters: CPU 7,4 ms (meta 2) e GPU 5,8 ms (meta 4); com 200, 34 FPS. O gargalo é o mixer e o esqueleto por Hunter.
   - A montagem leva de 4 a 8 ms por Hunter, acima do gatilho de 4 ms. O Web Worker previsto não foi implementado.
   - Propostas no `F9-benchmark.md`: animação a meia taxa, VAT no LOD2 e montagem fatiada.
3. **Base:**
   - Lascas de face no Basis invertem em 36 dos 180 extremos de corpo (axila, virilha, topo do ombro), até 0,1% da pele.
   - A correção exige regerar a base e tudo o que deriva dela (`F10-dobras-base.json`).
4. **Encaixe em pose:**
   - Calças em run: 5 das 10 acima de 1% (pior 2,0%). Luvas: 6/10 passam.
   - Camisas sem portão de pose confiável: a métrica de sinal de normal falha em áreas côncavas.
   - O cós em V foi mantido: o cós horizontal piorava camisa × calça de 9 para 33 pares no corpo pesado.
5. **Conflitos medidos limitam combinações:**
   - 46 de 263 pares de roupa;
   - o peitoral só combina com 2 camisas, porque o modo rígido não acompanha os extremos de massa e gordura;
   - braçadeiras × luvas longas.
6. **Cabelo:**
   - rígido em Head; o caimento longo pode atravessar o torso em animação;
   - sem morphs de tipo corporal;
   - nenhum penteado oculta a calota (falta sub-região no contrato).
   - O capacete aberto oculta o cabelo inteiro (`ocultar_tudo`). As 10 variantes sob capacete ficam sem uso; 4 delas passam do limite de casca de 18 mm.
7. **Runtime:** `ocultar_coroa` e `manter_inferior` ainda não cortam por sub-região. Nenhuma peça da V01 usa essas políticas.
8. **Esqueleto:** mantidos os 19 ossos (S1). Os limiares de deformação da Rig v13 ficam como meta; o portão usado é "não piorar em relação ao V05".
9. **Fora do escopo desta rodada:**
   - etapa B de quantidades;
   - KTX2;
   - IndexedDB;
   - sombra de barba e barba rala como geometria;
   - integração no jogo e na Build Real.

## Próximo passo sugerido

Antes de qualquer integração, decidir artisticamente:
- se a direção das roupas e dos rostos segue com retrabalho (lista priorizada nos relatórios de arte);
- se o orçamento de CPU pede o Worker e a animação a meia taxa.
