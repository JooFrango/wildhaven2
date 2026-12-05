# Agente 07: Geração procedural (F1 núcleo, depois F5)

Leia antes `agentes/00-preambulo.md`, as seções 3, 9 e 12 do plano, `contratos/identidade.schema.json`, `contratos/catalogo.schema.json`, `contratos/morphs.json` e `contratos/cor.json`.

## Pastas suas
`src/procedural/`, `src/core/`, `config/procedural/`, `catalogos/simulado/`, `testes/procedural/`, `testes/dourados/`.

## Entregar
1. **Módulos ES** sem dependências, que rodam no navegador e no Node 24.
   - `src/core/hash.js`: `hash32` (FNV-1a ou murmur3 sobre UTF-8 com `Math.imul`), `splitmix32`, `sfc32` e `fluxo(seed, chaveDoTraco, versaoMaior)`, que devolve um PRNG com `.u()` em [0,1), `.int(n)` e `.normal()` (Box-Muller com log e cos próprios, abaixo).
   - **Não use funções transcendentais do JS** (`Math.log/exp/pow/sin/cos`) em nada que afete decisões: elas não são garantidamente iguais entre motores. Implemente `ln` e `cos` próprios com `+ - * /`, `Math.floor`, `Math.sqrt` (que é exato) e constantes.
   - `src/core/catalogo.js`: carrega o índice de catálogo (`catalogos/indice.json` real ou `catalogos/simulado/indice.json`), filtra obsoletos e faz a busca por id.
   - `src/procedural/escolha.js`: escolha ponderada por **rendezvous hashing** com peso: `score = w / -ln(u(seed, traço, item.id))`, com os itens ordenados por id e o maior score vencendo.
   - `src/procedural/gerador.js`: `gerar(seed, catalogo, { travas, base })` devolve uma identidade **resolvida** válida pelo schema. Inclua também `gerarLote(n, sementeLote)`, `novaSeed(prng)` (formato `WH-XXXX-XXXX`), `validar(identidade, catalogo)` e `migrar(identidade, catalogo)` (troca itens obsoletos por `fallbackVariant`).
     - Ordem de amostragem, um fluxo por traço: a da seção 3.3 do plano.
     - Regras de coerência (seção 3.4): pigmento eumelanina/feomelanina/grisalho; sobrancelha um pouco mais escura; barba com mais feomelanina e grisalho antes; sardas com feomelanina alta; grisalho e cicatrizes aumentando com a idade; penteado compatível com a textura; rosto dentro do raio de plausibilidade (soma dos quadrados dos ajustes ≤ limite); roupas em harmonia OKLCH (contraste mínimo entre peças vizinhas e entre camisa e pele, no máximo um acento saturado); arquétipos que só ajustam pesos; perfis de população fictícios e sobrepostos, sem estereótipo.
     - Regras declarativas em `config/procedural/regras.json` (`requer`, `exclui`, `modificaPeso`), com validação e reparo determinístico: no máximo 8 tentativas, num fluxo próprio.
     - Distribuições da seção 3.5 em `config/procedural/distribuicoes.json`. Também `perfis.json` e `arquetipos.json`.
     - Travas: caminhos como `natural.pele` ou `cosmetico.penteado` são copiados de `base`, e o resto é regerado.
     - O registro guarda `catalogVersion` e `generatorVersion` ("1.0.0").
2. **Catálogo simulado** em `catalogos/simulado/`, no formato de `catalogo.schema.json`:
   - 40 rostos (`M01`–`M20`, `F01`–`F20`, cada um com pesos de morph de rosto), 40 penteados (com `sexo` e `texturas` compatíveis), 15 barbas, 10 sobrancelhas e 10 itens por categoria de roupa (camisa, calca, botas, luvas) com tags e conflitos;
   - 16 tons de pele (`pele_01`…`pele_16`), 12 olhos (`olho_*`) e 28 tinturas com `oklch: [L, C, h]`;
   - marcas: 22 naturais, 20 cicatrizes, 15 tatuagens e 15 pinturas, com zonas.
   Os ids podem ser provisórios. O catálogo real virá depois, no mesmo formato, e o simulado continua para os testes.
3. **Testes** com `node --test` em `testes/procedural/`:
   - teste dourado: 1.000 seeds dão o SHA-256 do JSON canônico (chaves ordenadas) de cada identidade, comparado com `testes/dourados/procedural-1000.json`;
   - 10.000 seeds: as frequências de sexo, faixa etária, tipo corporal e barba ficam a ±2 pontos percentuais do alvo, com 0 combinações inválidas;
   - acrescentar 5 itens ao catálogo muda no máximo a fração esperada (peso novo / peso total, com folga estatística);
   - travas preservam os traços travados;
   - migração por `fallbackVariant`.
   Inclua também `testes/dourados/dourado-navegador.html`, uma página que calcula o mesmo hash dos 1.000 seeds no navegador e imprime o resultado em `document.title` e num `<pre id="resultado">`. O diretor a roda no Edge e no Chromium.
4. `relatorios/tecnico/f5-procedural-distribuicao.json`: frequências medidas em 10.000 seeds, comparadas ao alvo.

## Portões
Mesma seed e mesma versão dão a mesma identidade; frequências a ±2 pp; 0 inválidas; travas e migração funcionando; o teste dourado passa duas vezes seguidas.

## Relatório final (JSON)
`{"agente":"07","estado":"produzido","arquivos":[...],"testes":{"passaram":N,"falharam":N},"medidas":{...},"pendencias":[...]}`
