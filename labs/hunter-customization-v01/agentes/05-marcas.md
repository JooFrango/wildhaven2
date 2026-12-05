# Agente 05: cicatrizes, tatuagens, pinturas, marcas naturais, sobrancelhas e sombra de barba (decalques, F3)

Leia antes `agentes/00-preambulo.md`, as seções 2.7, 3.4, 3.6, 5 (cartões 03B e 05) e 9 do plano, mais `contratos/cor.json`.

## Pastas suas
`marcas/`, `catalogos/marcas.json`, `catalogos/sobrancelhas.json`, `src/aparencia/decalques.js`, `testes/decalques/`, `renders/marcas/`, `ferramentas/bpy/marcas_*.py` e `ferramentas/node/marcas_*.mjs`.

## Contexto
Os decalques são **carimbos** em tons de cinza num atlas compartilhado. Por Hunter, `src/aparencia/decalques.js` compõe uma `CanvasTexture` RGBA de 512² sobre a **UV do corpo**. A UV nova da Base Paramétrica ainda está sendo feita pelo diretor, que vai publicar `contratos/uv-zonas.json` com retângulos orientados por zona (rosto, testa, bochecha_e/d, pescoço, peito, costas, braço_e/d, antebraço_e/d, mão_e/d, coxa_e/d, canela_e/d). Até lá, use uma **UV simulada** com essas zonas e leia as zonas sempre do JSON, nunca fixas no código. O formato do JSON é: `{"tamanho":512,"zonas":{"rosto":{"centro":[u,v],"eixoU":[du,dv],"eixoV":[du,dv],"meiaLargura":w,"meiaAltura":h}}}`, com UV de 0 a 1 e `v` para cima, como no glTF invertido do canvas (documente a convenção).

## Entregar
1. **Atlas de decalques** `marcas/atlas_decalques.png` (2048² ou menor; R = intensidade ou alfa; G = relevo/brilho opcional) e `marcas/atlas_decalques.json` (id → retângulo no atlas, tamanho físico em cm e zonas permitidas). Desenhe em canvas por código (Node com PNG via zlib, ou numpy no Blender), de forma determinística:
   - 20 cicatrizes: corte, garra (3 riscos), mordida (arco de pontos), queimadura (mancha irregular), perfuração, sutura (linha com pontos), raspão. Rosto 6, pescoço 1, peito 3, costas 3, braços 3, mãos 2, pernas 2.
   - 15 tatuagens originais de fauna e flora do Wildhaven, faixas, constelações e marcas de expedição, **sem símbolos sagrados reais nem de culturas reais**.
   - 15 pinturas: ocre, carvão, argila e índigo; camuflagem, máscara dos olhos, mãos, pontos, listras.
   - 22 marcas naturais: 4 sardas, 8 pintas, 4 manchas de nascença, 3 vitiligo, 3 níveis de linhas de idade.
   - 10 sobrancelhas: formas com densidade de fios.
   - 2 sombras de barba (rala e cerrada) e 1 por fazer, sobre a zona do rosto ou maxilar.
2. **Catálogos** `catalogos/marcas.json` e `catalogos/sobrancelhas.json`, no formato de `contratos/catalogo.schema.json`, com `zonas`, `linhaCor` (linha da paleta em `cor.json`: tatuagem 20, pintura 21, cicatriz 22, sobrancelha 5, barba 4; marcas naturais derivam da pele) e o modo de mistura (`escurecer`, `clarear`, `tinta`).
3. **`src/aparencia/decalques.js`** (módulo ES; no navegador usa `OffscreenCanvas` ou `canvas`; a composição pura deve ser testável no Node sobre um buffer RGBA):
   - `comporDecalques(identidade, atlasImg, atlasJson, zonasUV, paletaRGBA) -> RGBA 512²`: coloca cada carimbo em `zona.centro + uv local`, com rotação e escala físicas. Sobrancelha e sombra de barba entram com a cor das linhas 5 e 4.
   - `adicionarCicatriz(identidade, {id, zona, uv, rot})`: devolve uma nova identidade com a cicatriz acrescentada. A lista é só de acréscimo.
   - testes `node --test` em `testes/decalques/`.
4. **Lâminas** `renders/marcas/atlas.png` (atlas com ids legíveis) e `renders/marcas/veterano.png` (composição de exemplo de um “Hunter veterano” sobre a UV simulada). As lâminas no modelo 3D serão feitas pelo diretor depois da UV real.

## Portões
Nada de costura visível dentro de uma zona (carimbos com borda suave e alfa zerado nas margens); legível no tamanho máximo; nenhum novo modelo corporal; arquivos determinísticos; testes verdes.

## Relatório final (JSON)
`{"agente":"05","estado":"produzido","arquivos":[...],"contagens":{"cicatrizes":20,...},"testes":{...},"pendencias":[...]}`
