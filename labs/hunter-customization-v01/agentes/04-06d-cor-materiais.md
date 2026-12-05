# Agentes 04 e 06D: sistema de cor, pele, olhos, cabelo e biblioteca de materiais (F1 S3, F3)

Leia antes `agentes/00-preambulo.md`, as seções 2.7, 3.4, 5 (cartões 04 e 06D) e 9 do plano, mais `contratos/cor.json`.

## Pastas suas
`src/aparencia/cor.js`, `pele/`, `texturas/materiais/`, `materiais/`, `relatorios/tecnico/` (só os seus arquivos), `renders/materiais/`, `ferramentas/bpy/materiais_*.py` e `ferramentas/node/cor_*.mjs`.

## Entregar
1. **Spike S3** (`relatorios/tecnico/S3-rampa-vs-multiplicacao.md` e uma imagem em `renders/materiais/S3.png`): sobre uma faixa de luminância de cabelo com mechas, compare a **rampa** `cor = rampa[slot](lum)` com a **multiplicação** `cor = base × lum` em preto, castanho, loiro, ruivo, grisalho e branco. A métrica é o contraste preservado entre mecha clara e escura (ΔL em OKLab) e a saturação nas sombras. Decida com números. O contrato já assume a rampa: se ela perder, diga.
2. **`src/aparencia/cor.js`** (módulo ES, sem dependências, no navegador e no Node):
   - conversões sRGB↔linear↔OKLab↔OKLCH;
   - `rampa(corBase, opcoes) -> Uint8Array(32*4)`: 32 tons, com o tom médio igual à cor base. As sombras ficam mais escuras e levemente mais saturadas e quentes na pele; as luzes, mais claras e menos saturadas. Nada fica cinza no escuro, nem “plástico”;
   - `pigmentoCabelo({eumelanina, feomelanina, grisalho}) -> sRGB`: preto, castanhos, loiro, ruivo, grisalho, branco e intermediários;
   - `corPele(tom, subtom)`, `corOlho(id)`, `corTintura(id)`;
   - `montarPaleta(linhas) -> Uint8Array(32*24*4)`, no formato de `cor.json` (o alfa da linha é o desgaste);
   - testes em `testes/cor/` com `node --test`.
3. **Dados**:
   - `pele/tons.json`: 16 tons, de muito claro a muito escuro, com 4 subtons contínuos (frio, neutro, quente, oliva), em OKLCH e sRGB;
   - `pele/olhos.json`: 12 cores e uma regra de heterocromia rara;
   - `materiais/tinturas.json`: 28 tinturas naturais (índigo, garança, urucum, nogueira, cúrcuma, ferrugem, carvão, cinza de lenha, musgo e similares), com id, nome e `oklch`;
   - `pele/cabelo.json`: os parâmetros do modelo de pigmento.
4. **Biblioteca de materiais** em `texturas/materiais/`: PNG RGBA de 512², **repetíveis** (tileable), gerados por script determinístico (numpy no Python do Blender, ou PNG via zlib no Node). Canais, conforme `cor.json`: R = luminância (sombra, fibra, costura), G = variação, B = máscara de estampa (0 na base), A = máscara de desgaste/sujeira.
   - 13 bases: `couro_curtido`, `couro_cru`, `couro_escuro`, `couro_rustico`, `linho`, `la`, `algodao_grosso`, `feltro`, `canhamo`, `acolchoado`, `pelagem_curta`, `pelagem_longa`, `pelagem_malhada`;
   - 4 de cabelo e 1 de barba: `cabelo_liso`, `cabelo_ondulado`, `cabelo_cacheado`, `cabelo_crespo` e `barba`, com fios e mechas na luminância, para UV que corre ao longo do fio (v = raiz→ponta);
   - 6 sobreposições: `costura`, `remendo`, `desgaste`, `sujeira`, `puido`, `bordado`;
   - 10 estampas (máscaras): listras, xadrez, losangos, pontos, faixas de borda, zigue-zague, escamas, folhas, espinha de peixe, tear.
   - `materiais/biblioteca.json`: família → índice de camada no `DataArrayTexture` dos materiais, com arquivo, sha256, metros por repetição (escala de UV sugerida para 256 px/m) e propriedades (`roughness`). Inclua também `metal_fosco` para as armaduras de teste e `pele_corpo` (que aponta para a textura do corpo, camada especial −1).
5. **Lâmina de amostras** `renders/materiais/biblioteca.png`: cada base sob 3 tinturas, em esfera ou plano no Workbench ou em render próprio, legível a 2 m. Inclua também `renders/materiais/tons-pele.png`, com os 16 tons × 4 subtons em rampa sob 3 iluminações (neutra, dia, entardecer). Pode ser um render simples de esferas, desde que use a **rampa real** do `cor.js`: gere os valores de cor no Node e passe-os ao script do Blender.

## Portões
Repetição imperceptível (bordas contínuas: diferença máxima entre a borda esquerda e a direita da textura menor que a variação interna); leitura distinta entre couro, linho e pelo; rampas sem cinza nas sombras; S3 decidido com números; testes verdes; arquivos determinísticos (o mesmo SHA em duas execuções).

## Relatório final (JSON)
`{"agente":"04-06d","estado":"produzido","arquivos":[{"caminho","sha256","bytes"}],"S3":{"decisao":"rampa|multiplicacao","medidas":{...}},"testes":{...},"pendencias":[...]}`
