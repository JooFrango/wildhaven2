# Desempenho — cena de criaturas nos mapas R1

Gerado por `ferramentas/relatorio-desempenho.mjs` a partir de `desempenho/*.json` (`ferramentas/bench.mjs`).

## Máquina e método

- **GPU** ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)
- **CPU** 8 núcleos lógicos; 16 GB informados ao navegador.
- **Navegador** chrome.exe, HeadlessChrome/158.0.0.0, sem cabeça, 1280×720, `devicePixelRatio` 1.
- **Mesmas câmeras em todas as rodadas** (`alto`, `chao`, `perto`, fixas em relação ao centro do recorte) e mesma semente (7). Cada célula: 1 s de aquecimento e 4 s medidos.
- **Quadro:** intervalo entre `requestAnimationFrame`, que inclui a espera da GPU e trava no vsync (60 Hz). Os ms de CPU são tempo de JavaScript por quadro: criaturas = mixers + deslocamento + lógica dos encontros; efeitos = sangue e poças; áudio = disparo de sons + ouvinte; render = `renderer.render`, a submissão.
- **Áudio:** WebAudio com saída real do Chrome sem cabeça (`autoplay-policy=no-user-gesture-required`). A verificação de sincronia é **instrumental**: marcadores despachados, contados e comparados com o resolvedor. Ninguém ouviu.
- **Heap:** `performance.memory` com `--enable-precise-memory-info`.

## Rodadas

| rodada | mapa (SHA confere) | espécies | multidão | encontros simult. | carga mapa / espécies (ms) | MB de GLB | malhas por espécie (fusão) |
|---|---|---|---|---|---|---|---|
| aguas-depois | aguas sim `7db7478bd562` | 3 | 24 | 4 | 412 / 646 | 8.2 | 57.6 → 1.8 |
| bosque-depois | bosque sim `be17a14d2179` | 5 | 24 | 4 | 651 / 1140 | 12.9 | 31.3 → 1.0 |
| cordilheira-depois | cordilheira sim `8087ae60fcfc` | 13 | 24 | 4 | 619 / 2234 | 30.1 | 23.4 → 1.1 |
| deserto-depois | deserto sim `45ad8a9a90a5` | 18 | 24 | 4 | 1643 / 4812 | 82.0 | 38.3 → 1.3 |
| manguezal-depois | manguezal sim `618176e312d5` | 3 | 24 | 4 | 333 / 622 | 8.6 | 57.6 → 1.8 |
| megadunas-depois | megadunas sim `7813cfb5249b` | 9 | 24 | 4 | 559 / 2834 | 40.8 | 28.3 → 1.3 |
| planicies-depois | planicies sim `40d29b7c5a73` | 15 | 24 | 4 | 808 / 3997 | 59.4 | 33.0 → 1.3 |
| savana-antes-base-r2 | savana sim `364260f3decb` | 21 | 24 | 0 | 784 / 2237 | 42.0 | sem fusão |
| savana-antes-base-r3 | savana sim `364260f3decb` | 21 | 24 | 0 | 1505 / 2930 | 42.0 | sem fusão |
| savana-antes-base | savana sim `364260f3decb` | 21 | 24 | 0 | 800 / 2620 | 42.0 | sem fusão |
| savana-depois-r2 | savana sim `364260f3decb` | 21 | 24 | 4 | 902 / 4200 | 71.8 | 45.4 → 1.5 |
| savana-depois-r3 | savana sim `364260f3decb` | 21 | 24 | 4 | 1803 / 6057 | 71.8 | 45.4 → 1.5 |
| savana-depois-sem-fusao-r2 | savana sim `364260f3decb` | 21 | 24 | 4 | 730 / 3377 | 71.8 | sem fusão |
| savana-depois-sem-fusao-r3 | savana sim `364260f3decb` | 21 | 24 | 4 | 12197 / 22476 | 71.8 | sem fusão |
| savana-depois-sem-fusao | savana sim `364260f3decb` | 21 | 24 | 4 | 723 / 3724 | 71.8 | sem fusão |
| savana-depois | savana sim `364260f3decb` | 21 | 24 | 4 | 815 / 4237 | 71.8 | 45.4 → 1.5 |
| savana-estabilidade-300 | savana sim `364260f3decb` | 21 | 24 | 4 | 667 / 4789 | 71.8 | 45.4 → 1.5 |
| savana-multidao-60 | savana sim `364260f3decb` | 21 | 60 | 8 | 815 / 5001 | 71.8 | 45.4 → 1.5 |
| temperada-depois | temperada sim `c709c060d2ee` | 19 | 24 | 4 | 3366 / 4930 | 73.2 | 36.0 → 1.1 |
| vertical-depois | vertical sim `9bae564d5565` | 5 | 24 | 4 | 537 / 2109 | 37.9 | 52.5 → 1.1 |
| video-deserto-lento | deserto sim `45ad8a9a90a5` | 18 | 16 | 1 | 2030 / 4580 | 82.0 | 38.3 → 1.3 |
| video-deserto-normal | deserto sim `45ad8a9a90a5` | 18 | 16 | 1 | 2057 / 4460 | 82.0 | 38.3 → 1.3 |
| video-savana-lento | savana sim `364260f3decb` | 21 | 16 | 1 | 919 / 4630 | 71.8 | 45.4 → 1.5 |
| video-savana-normal | savana sim `364260f3decb` | 21 | 16 | 1 | 1017 / 5170 | 71.8 | 45.4 → 1.5 |
| video-temperada-lento | temperada sim `c709c060d2ee` | 19 | 16 | 1 | 2233 / 4424 | 73.2 | 36.0 → 1.1 |
| video-temperada-normal | temperada sim `c709c060d2ee` | 19 | 16 | 1 | 2914 / 4652 | 73.2 | 36.0 → 1.1 |

## Medições por fase e câmera

fps médio · quadro p50/p95/p99 (ms) · CPU por quadro em ms (criaturas / efeitos / áudio / render) · draw calls · triângulos · instâncias animadas (média)

### aguas-depois

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/17 | 0.019/0.002/0/2.933 | 9 | 17 k | 0 |
| mapa | chao | 60 | 16.7/16.8/17.4 | 0.021/0.004/0/2.955 | 11 | 19 k | 0 |
| mapa | perto | 60 | 16.7/16.8/16.8 | 0.022/0.005/0/2.714 | 18 | 54 k | 0 |
| multidao | alto | 60 | 16.7/16.8/16.9 | 0.799/0.002/0/3.466 | 49 | 165 k | 24 |
| multidao | chao | 60 | 16.7/16.8/16.9 | 0.688/0.002/0/3.454 | 42 | 217 k | 18.9 |
| multidao | perto | 60 | 16.7/16.8/16.9 | 0.503/0.002/0/3.595 | 41 | 196 k | 12.1 |
| encontros | alto | 60 | 16.7/16.8/16.9 | 1.283/0.004/0/4.626 | 61 | 208 k | 30 |
| encontros | chao | 60 | 16.7/16.8/17 | 1.036/0.003/0/4.33 | 53 | 294 k | 23.9 |
| encontros | perto | 60 | 16.7/16.8/17.1 | 0.811/0.003/0/4.038 | 49 | 224 k | 17.9 |
| efeitos | alto | 60 | 16.7/16.8/16.8 | 1.117/0.002/0/3.976 | 62 | 240 k | 30.5 |
| efeitos | chao | 60 | 16.7/16.8/16.9 | 0.822/0.005/0/4.352 | 52 | 289 k | 22 |
| efeitos | perto | 60 | 16.7/16.8/16.9 | 0.861/0.006/0/4.345 | 55 | 250 k | 20.2 |
| efeitos+audio | alto | 60 | 16.7/16.8/17.1 | 1.284/0.009/0.102/4.817 | 67 | 268 k | 31 |
| efeitos+audio | chao | 60 | 16.7/16.8/17.1 | 1.045/0.005/0.104/4.815 | 57 | 304 k | 23.3 |
| efeitos+audio | perto | 60 | 16.7/16.8/16.9 | 1.098/0.005/0.088/5.125 | 58 | 310 k | 23 |

Encontros repetidos, tudo ligado, câmera `chao`: 30 s, 27 encontros. Heap 70.4 → 69.8 MB (mín. 67.7, máx. 72.3). Geometrias 47 → 56, texturas 92 → 92, buffers de áudio 116 → 116. Instâncias vivas: 30.

### bosque-depois

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/16.8 | 0.018/0.004/0/3.531 | 13 | 372 k | 0 |
| mapa | chao | 60 | 16.7/16.8/17.2 | 0.023/0.004/0/3.69 | 25 | 768 k | 0 |
| mapa | perto | 60 | 16.7/16.9/17.7 | 0.028/0.005/0/3.67 | 17 | 466 k | 0 |
| multidao | alto | 60 | 16.7/16.8/16.9 | 1.241/0.004/0/4.678 | 37 | 414 k | 24 |
| multidao | chao | 60 | 16.7/16.8/16.9 | 0.78/0.001/0/3.988 | 41 | 812 k | 16 |
| multidao | perto | 60 | 16.7/16.8/17 | 0.738/0.002/0/4.568 | 31 | 514 k | 13 |
| encontros | alto | 60 | 16.7/16.8/16.9 | 1.715/0.005/0/4.473 | 45 | 431 k | 31 |
| encontros | chao | 60 | 16.7/16.8/16.9 | 1.23/0.003/0/5.064 | 51 | 843 k | 24.1 |
| encontros | perto | 60 | 16.7/16.8/16.8 | 1.165/0.005/0/4.899 | 37 | 527 k | 19 |
| efeitos | alto | 60 | 16.7/16.8/16.8 | 1.689/0.047/0/4.859 | 47 | 436 k | 31.1 |
| efeitos | chao | 60 | 16.7/16.8/17.1 | 1.27/0.038/0/5.084 | 53 | 846 k | 25.2 |
| efeitos | perto | 60 | 16.7/16.8/16.9 | 1.19/0.057/0/5.603 | 40 | 556 k | 20.7 |
| efeitos+audio | alto | 60 | 16.7/16.8/16.9 | 1.414/0.057/0.157/4.352 | 47 | 436 k | 31.2 |
| efeitos+audio | chao | 60 | 16.7/16.8/16.9 | 1.266/0.036/0.156/5.288 | 53 | 850 k | 25.1 |
| efeitos+audio | perto | 60 | 16.7/16.8/17 | 1.153/0.053/0.181/5.379 | 40 | 556 k | 20.4 |

Encontros repetidos, tudo ligado, câmera `chao`: 30 s, 36 encontros. Heap 133.1 → 130.2 MB (mín. 129.6, máx. 134.7). Geometrias 52 → 60, texturas 54 → 54, buffers de áudio 131 → 131. Instâncias vivas: 31.

### cordilheira-depois

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/17 | 0.016/0.001/0/2.485 | 41 | 698 k | 0 |
| mapa | chao | 60 | 16.7/16.8/16.9 | 0.018/0.005/0/1.69 | 7 | 410 k | 0 |
| mapa | perto | 60 | 16.7/16.9/17.1 | 0.02/0.002/0/2.453 | 40 | 668 k | 0 |
| multidao | alto | 60 | 16.7/16.8/17 | 0.566/0.002/0/3.41 | 55 | 771 k | 11.7 |
| multidao | chao | 60 | 16.7/16.8/16.9 | 0.869/0.002/0/3.432 | 30 | 495 k | 21 |
| multidao | perto | 60 | 16.7/16.8/16.9 | 0.283/0/0/2.885 | 44 | 675 k | 4 |
| encontros | alto | 60 | 16.7/16.8/16.9 | 0.82/0.004/0/4.109 | 61 | 762 k | 16.8 |
| encontros | chao | 57.4 | 16.7/16.8/16.9 | 1.086/0.001/0/4.61 | 34 | 472 k | 25.6 |
| encontros | perto | 58.7 | 16.7/16.8/16.9 | 0.41/0.002/0/4.221 | 46 | 721 k | 4 |
| efeitos | alto | 60 | 16.7/16.8/16.9 | 0.824/0.044/0/4.433 | 63 | 789 k | 15.7 |
| efeitos | chao | 60 | 16.7/16.8/17.1 | 1.226/0.034/0/4.138 | 40 | 512 k | 27.8 |
| efeitos | perto | 60 | 16.7/16.8/17 | 0.395/0.026/0/3.469 | 49 | 713 k | 5 |
| efeitos+audio | alto | 60 | 16.7/16.8/16.9 | 0.838/0.033/0.11/4.272 | 64 | 770 k | 17.2 |
| efeitos+audio | chao | 60 | 16.7/16.9/17 | 0.976/0.022/0.112/3.582 | 40 | 560 k | 25.6 |
| efeitos+audio | perto | 60 | 16.7/16.8/17.1 | 0.283/0.012/0.078/3.448 | 47 | 707 k | 2.9 |

Encontros repetidos, tudo ligado, câmera `chao`: 54 s, 56 encontros. Heap 182.7 → 184.7 MB (mín. 180, máx. 186.2). Geometrias 80 → 100, texturas 79 → 88, buffers de áudio 210 → 210. Instâncias vivas: 29.

### deserto-depois

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 56 | 16.7/33.2/33.4 | 0.036/0.004/0/5.346 | 89 | 1939 k | 0 |
| mapa | chao | 59.3 | 16.7/16.9/27.3 | 0.044/0.005/0/4.983 | 87 | 1592 k | 0 |
| mapa | perto | 58.5 | 16.7/17/33.4 | 0.043/0.004/0/5.293 | 91 | 1947 k | 0 |
| multidao | alto | 60 | 16.7/16.8/17 | 1.616/0.008/0/8.201 | 117 | 2062 k | 24 |
| multidao | chao | 60 | 16.7/16.8/17.2 | 1.144/0.002/0/7.157 | 110 | 1704 k | 18.1 |
| multidao | perto | 60 | 16.7/16.9/17.2 | 0.955/0.006/0/7.57 | 107 | 2007 k | 12 |
| encontros | alto | 54.4 | 16.7/17/100 | 2.707/0.006/0/14.679 | 128 | 2102 k | 30.6 |
| encontros | chao | 59.5 | 16.7/16.9/17.2 | 1.797/0.004/0/10.031 | 122 | 1761 k | 25.7 |
| encontros | perto | 57.3 | 16.7/17/18.4 | 1.356/0.003/0/9.61 | 114 | 2006 k | 15.2 |
| efeitos | alto | 43.8 | 16.7/33.5/83.6 | 3.024/0.091/0/12.439 | 131 | 2283 k | 30.2 |
| efeitos | chao | 47.2 | 16.7/33.4/33.8 | 2.074/0.083/0/12.884 | 118 | 1926 k | 22.8 |
| efeitos | perto | 56.8 | 16.7/33.1/33.5 | 1.353/0.083/0/8.489 | 111 | 2030 k | 14.9 |
| efeitos+audio | alto | 56.5 | 16.7/17/50 | 2.151/0.087/0.133/11.064 | 127 | 2101 k | 31 |
| efeitos+audio | chao | 57.2 | 16.7/16.8/17.5 | 1.554/0.073/0.157/10.037 | 117 | 1731 k | 23.5 |
| efeitos+audio | perto | 60 | 16.7/16.9/17.1 | 1.29/0.05/0.138/8.088 | 113 | 2061 k | 16.1 |

Encontros repetidos, tudo ligado, câmera `chao`: 93 s, 91 encontros. Heap 536.5 → 537.2 MB (mín. 534.9, máx. 549.1). Geometrias 157 → 188, texturas 124 → 135, buffers de áudio 247 → 247. Instâncias vivas: 31.

### manguezal-depois

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/16.8 | 0.017/0.005/0/1.433 | 17 | 94 k | 0 |
| mapa | chao | 60 | 16.7/16.8/17.2 | 0.021/0.005/0/1.414 | 22 | 132 k | 0 |
| mapa | perto | 60 | 16.7/16.8/17.9 | 0.019/0/0/1.439 | 18 | 95 k | 0 |
| multidao | alto | 60 | 16.7/16.8/17.3 | 1.062/0.001/0/3.655 | 57 | 260 k | 24 |
| multidao | chao | 60 | 16.7/16.8/17 | 0.868/0.001/0/3.092 | 53 | 346 k | 18.8 |
| multidao | perto | 60 | 16.7/16.8/16.9 | 0.597/0.003/0/2.788 | 38 | 223 k | 11.5 |
| encontros | alto | 60 | 16.7/16.8/17.2 | 1.501/0.004/0/4.456 | 71 | 324 k | 30.8 |
| encontros | chao | 60 | 16.7/16.8/17.1 | 1.163/0.002/0/4.497 | 66 | 437 k | 23.2 |
| encontros | perto | 60 | 16.7/16.8/17 | 0.916/0.001/0/3.896 | 52 | 341 k | 17.8 |
| efeitos | alto | 60 | 16.7/16.9/17.7 | 1.273/0.021/0/4.307 | 75 | 338 k | 31.1 |
| efeitos | chao | 60 | 16.7/16.8/17 | 0.99/0.014/0/4.069 | 64 | 421 k | 21.9 |
| efeitos | perto | 60 | 16.7/16.8/17 | 0.967/0.012/0/3.765 | 58 | 362 k | 20.1 |
| efeitos+audio | alto | 60 | 16.7/16.8/16.9 | 1.339/0.033/0.119/4.217 | 75 | 350 k | 31.1 |
| efeitos+audio | chao | 60 | 16.7/16.8/16.9 | 1.037/0.034/0.106/3.684 | 71 | 475 k | 25.7 |
| efeitos+audio | perto | 60 | 16.7/16.8/17 | 0.852/0.033/0.091/3.346 | 59 | 348 k | 22 |

Encontros repetidos, tudo ligado, câmera `chao`: 30 s, 28 encontros. Heap 74 → 74.3 MB (mín. 72.9, máx. 76.2). Geometrias 47 → 53, texturas 90 → 90, buffers de áudio 115 → 115. Instâncias vivas: 31.

### megadunas-depois

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/17 | 0.016/0.003/0/4.081 | 38 | 482 k | 0 |
| mapa | chao | 60 | 16.7/16.8/16.9 | 0.028/0.005/0/3.92 | 31 | 350 k | 0 |
| mapa | perto | 60 | 16.7/16.8/16.9 | 0.024/0.007/0/3.948 | 39 | 459 k | 0 |
| multidao | alto | 60 | 16.7/16.8/17.4 | 1.666/0.007/0/6.361 | 67 | 587 k | 24 |
| multidao | chao | 60 | 16.7/16.8/16.9 | 1.112/0.005/0/6.718 | 56 | 461 k | 20 |
| multidao | perto | 60 | 16.7/16.8/17.3 | 0.965/0.002/0/6.255 | 61 | 560 k | 16.4 |
| encontros | alto | 52 | 16.7/19.7/100 | 2.319/0.008/0/15.15 | 78 | 639 k | 29.9 |
| encontros | chao | 57 | 16.7/16.9/33.3 | 1.822/0.004/0/10.494 | 67 | 519 k | 25.9 |
| encontros | perto | 59.7 | 16.7/16.8/17.1 | 1.439/0.005/0/7.622 | 68 | 579 k | 20.7 |
| efeitos | alto | 60 | 16.7/16.8/16.9 | 1.903/0.045/0/7.513 | 77 | 629 k | 30.2 |
| efeitos | chao | 60 | 16.7/16.8/16.8 | 1.446/0.033/0/7.672 | 66 | 515 k | 24.5 |
| efeitos | perto | 60 | 16.7/16.8/16.8 | 1.202/0.033/0/8.072 | 69 | 578 k | 20 |
| efeitos+audio | alto | 60 | 16.7/16.8/16.9 | 1.725/0.059/0.115/7.655 | 78 | 623 k | 29.6 |
| efeitos+audio | chao | 60 | 16.7/16.8/17.3 | 1.332/0.028/0.125/7.585 | 64 | 489 k | 23.1 |
| efeitos+audio | perto | 60 | 16.7/16.8/17 | 1.342/0.018/0.12/7.843 | 71 | 605 k | 21.9 |

Encontros repetidos, tudo ligado, câmera `chao`: 43 s, 43 encontros. Heap 170.6 → 167.9 MB (mín. 165.2, máx. 172). Geometrias 83 → 100, texturas 85 → 87, buffers de áudio 166 → 166. Instâncias vivas: 31.

### planicies-depois

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/16.9 | 0.019/0.003/0/7.298 | 36 | 613 k | 0 |
| mapa | chao | 60 | 16.7/16.8/17.3 | 0.018/0.004/0/6.375 | 36 | 700 k | 0 |
| mapa | perto | 60 | 16.7/16.8/16.8 | 0.025/0.003/0/7.266 | 34 | 593 k | 0 |
| multidao | alto | 60 | 16.7/16.8/17.1 | 1.11/0.002/0/9.458 | 64 | 779 k | 22.1 |
| multidao | chao | 59.8 | 16.7/16.8/17.3 | 0.92/0.002/0/8.543 | 59 | 886 k | 19 |
| multidao | perto | 60 | 16.7/16.8/16.9 | 0.605/0.002/0/8.552 | 44 | 700 k | 9 |
| encontros | alto | 59.8 | 16.7/16.8/17.1 | 1.55/0.005/0/9.76 | 72 | 941 k | 29.5 |
| encontros | chao | 57.1 | 16.7/16.8/33.4 | 1.638/0.005/0/8.429 | 69 | 963 k | 26.6 |
| encontros | perto | 57.4 | 16.7/16.8/17.5 | 0.748/0.001/0/8.245 | 50 | 731 k | 11.6 |
| efeitos | alto | 59.8 | 16.7/16.8/16.9 | 1.456/0.044/0/7.993 | 77 | 846 k | 29.8 |
| efeitos | chao | 57 | 16.7/16.8/100 | 1.336/0.063/0/10.646 | 73 | 1021 k | 24.9 |
| efeitos | perto | 60 | 16.7/16.8/17.8 | 1.203/0.062/0/8.715 | 55 | 730 k | 12.1 |
| efeitos+audio | alto | 60 | 16.7/16.9/18 | 1.876/0.046/0.164/10.32 | 74 | 949 k | 29.8 |
| efeitos+audio | chao | 60 | 16.7/16.8/17.2 | 1.65/0.049/0.149/9.242 | 66 | 1067 k | 25.1 |
| efeitos+audio | perto | 60 | 16.7/16.8/17.1 | 0.936/0.042/0.117/8.202 | 54 | 745 k | 12.8 |

Encontros repetidos, tudo ligado, câmera `chao`: 72 s, 72 encontros. Heap 303.9 → 304 MB (mín. 299.2, máx. 313.4). Geometrias 97 → 122, texturas 121 → 134, buffers de áudio 227 → 227. Instâncias vivas: 31.

### savana-antes-base-r2

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/16.9 | 0.018/0.002/0/5.626 | 19 | 368 k | 0 |
| mapa | chao | 60 | 16.7/16.8/16.9 | 0.013/0.004/0/6.532 | 52 | 604 k | 0 |
| mapa | perto | 60 | 16.7/16.8/16.9 | 0.007/0.002/0/5.811 | 39 | 398 k | 0 |
| multidao | alto | 50 | 16.7/33.5/33.6 | 0.867/0.004/0/16.465 | 1007 | 572 k | 24 |
| multidao | chao | 59.5 | 16.7/16.8/18.6 | 0.57/0.003/0/14.969 | 705 | 797 k | 16 |
| multidao | perto | 60 | 16.7/16.8/17.2 | 0.545/0.004/0/13.835 | 508 | 539 k | 13 |

### savana-antes-base-r3

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/17.6 | 0.019/0.004/0/6.274 | 19 | 368 k | 0 |
| mapa | chao | 60 | 16.7/16.9/17.3 | 0.028/0.007/0/6.055 | 52 | 604 k | 0 |
| mapa | perto | 59.3 | 16.7/16.9/17.1 | 0.033/0.004/0/6.905 | 39 | 398 k | 0 |
| multidao | alto | 41.6 | 16.8/33.4/33.6 | 0.987/0.004/0/21.29 | 1007 | 572 k | 24 |
| multidao | chao | 25.9 | 31.9/100/100 | 2.14/0.001/0/42.202 | 705 | 797 k | 16 |
| multidao | perto | 30.3 | 33.1/83.3/100 | 1.289/0.004/0/29.357 | 508 | 538 k | 13 |

### savana-antes-base

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/17.3 | 0.017/0.003/0/5.416 | 19 | 368 k | 0 |
| mapa | chao | 60 | 16.7/16.8/16.9 | 0.017/0.004/0/5.367 | 52 | 604 k | 0 |
| mapa | perto | 60 | 16.7/16.8/17.3 | 0.017/0.001/0/5.814 | 39 | 398 k | 0 |
| multidao | alto | 48.8 | 16.7/33.5/33.6 | 0.95/0.005/0/17.386 | 1007 | 572 k | 24 |
| multidao | chao | 59.8 | 16.7/16.8/17.1 | 0.608/0.002/0/12.545 | 705 | 797 k | 16 |
| multidao | perto | 60 | 16.7/16.8/17.7 | 0.498/0.003/0/12.809 | 509 | 539 k | 13 |

### savana-depois-r2

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/16.9 | 0.018/0.006/0/6.434 | 19 | 368 k | 0 |
| mapa | chao | 60 | 16.7/16.8/17 | 0.029/0.004/0/7.049 | 52 | 604 k | 0 |
| mapa | perto | 60 | 16.7/16.8/16.9 | 0.022/0.004/0/7.211 | 39 | 398 k | 0 |
| multidao | alto | 60 | 16.7/16.8/17.1 | 1.535/0.004/0/7.704 | 52 | 572 k | 24 |
| multidao | chao | 60 | 16.7/16.8/16.9 | 1.25/0.005/0/8.936 | 77 | 815 k | 18 |
| multidao | perto | 59.8 | 16.7/16.8/17.1 | 0.66/0.003/0/7.649 | 54 | 509 k | 10.4 |
| encontros | alto | 57.4 | 16.7/16.8/20.7 | 1.786/0.006/0/8.751 | 60 | 749 k | 30.5 |
| encontros | chao | 57.4 | 16.7/16.8/17.4 | 1.475/0.004/0/7.213 | 86 | 878 k | 23.5 |
| encontros | perto | 57.4 | 16.7/16.8/17.1 | 1.259/0.005/0/8.493 | 63 | 587 k | 16.6 |
| efeitos | alto | 60 | 16.7/16.8/17.1 | 2.155/0.078/0/6.781 | 68 | 613 k | 30.4 |
| efeitos | chao | 57.8 | 16.7/17.6/33.4 | 1.839/0.082/0/9.659 | 92 | 910 k | 23.8 |
| efeitos | perto | 56.2 | 16.7/18.3/33.3 | 1.537/0.084/0/10.008 | 66 | 672 k | 17.4 |
| efeitos+audio | alto | 59.3 | 16.7/16.9/33.1 | 1.747/0.101/0.152/8.392 | 65 | 649 k | 30.9 |
| efeitos+audio | chao | 60 | 16.7/16.9/17 | 1.13/0.076/0.13/8.071 | 94 | 868 k | 23.7 |
| efeitos+audio | perto | 57.1 | 16.7/16.9/33.4 | 1.357/0.076/0.148/9.164 | 73 | 649 k | 20.2 |

Encontros repetidos, tudo ligado, câmera `chao`: 104 s, 98 encontros. Heap 340.2 → 350.2 MB (mín. 336.7, máx. 353.1). Geometrias 126 → 155, texturas 176 → 190, buffers de áudio 278 → 278. Instâncias vivas: 30.

### savana-depois-r3

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 59.5 | 16.7/16.9/24.4 | 0.053/0.005/0/5.508 | 19 | 368 k | 0 |
| mapa | chao | 60 | 16.7/16.8/17.9 | 0.031/0.004/0/5.703 | 52 | 604 k | 0 |
| mapa | perto | 60 | 16.7/16.8/18.6 | 0.034/0.002/0/5.528 | 39 | 398 k | 0 |
| multidao | alto | 59.3 | 16.7/17.2/25.8 | 2.264/0.003/0/8.325 | 52 | 584 k | 24 |
| multidao | chao | 60 | 16.7/16.9/18.3 | 1.561/0.004/0/8.663 | 78 | 837 k | 18.2 |
| multidao | perto | 60 | 16.7/16.8/18.4 | 0.863/0.002/0/6.887 | 53 | 498 k | 11.8 |
| encontros | alto | 56.8 | 16.7/16.9/35.8 | 2.098/0.002/0/9.273 | 65 | 628 k | 30.4 |
| encontros | chao | 60 | 16.7/16.8/19.2 | 1.841/0.004/0/7.906 | 85 | 831 k | 22.5 |
| encontros | perto | 59.5 | 16.7/16.8/21.1 | 0.968/0.003/0/6.977 | 62 | 591 k | 15.2 |
| efeitos | alto | 59.3 | 16.7/16.8/30.2 | 1.522/0.078/0/8.012 | 69 | 715 k | 31.3 |
| efeitos | chao | 58.5 | 16.7/16.8/19.7 | 1.193/0.077/0/7.112 | 82 | 853 k | 20.5 |
| efeitos | perto | 59.8 | 16.7/16.8/17.3 | 0.943/0.049/0/7.175 | 67 | 635 k | 16.6 |
| efeitos+audio | alto | 59.7 | 16.7/16.8/16.9 | 1.465/0.097/0.111/8.075 | 68 | 651 k | 30.7 |
| efeitos+audio | chao | 56.8 | 16.7/16.9/33.4 | 1.346/0.055/0.109/9.671 | 85 | 880 k | 21.3 |
| efeitos+audio | perto | 60 | 16.7/16.8/17.8 | 1.174/0.061/0.13/10.058 | 67 | 754 k | 20.9 |

Encontros repetidos, tudo ligado, câmera `chao`: 104 s, 96 encontros. Heap 341 → 349.5 MB (mín. 337.5, máx. 351.6). Geometrias 126 → 157, texturas 169 → 185, buffers de áudio 278 → 278. Instâncias vivas: 30.

### savana-depois-sem-fusao-r2

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.9/17 | 0.015/0.003/0/7.191 | 19 | 368 k | 0 |
| mapa | chao | 60 | 16.7/16.9/17 | 0.018/0.005/0/7.174 | 52 | 604 k | 0 |
| mapa | perto | 60 | 16.7/16.9/17.1 | 0.019/0.002/0/7.288 | 39 | 398 k | 0 |
| multidao | alto | 49.3 | 16.7/33.4/33.6 | 0.943/0.002/0/18.731 | 1007 | 572 k | 24 |
| multidao | chao | 55 | 16.7/33.3/33.5 | 0.869/0.003/0/16.519 | 725 | 822 k | 16.5 |
| multidao | perto | 58.3 | 16.7/17.1/33.4 | 0.61/0.002/0/15.505 | 533 | 525 k | 11.8 |
| encontros | alto | 33.9 | 33.3/33.5/100 | 1.577/0.003/0/27.447 | 1445 | 744 k | 30.7 |
| encontros | chao | 40 | 16.8/33.4/100 | 1.313/0.004/0/25.791 | 930 | 843 k | 23 |
| encontros | perto | 50.2 | 16.7/33.4/100 | 0.97/0.001/0/18.501 | 601 | 551 k | 17.5 |
| efeitos | alto | 37.9 | 33.1/33.5/46.7 | 1.53/0.036/0/24.017 | 1172 | 610 k | 30.4 |
| efeitos | chao | 29.9 | 33.3/50/66.6 | 1.905/0.052/0/30.887 | 1328 | 918 k | 24.6 |
| efeitos | perto | 43.6 | 16.7/33.4/100 | 1.002/0.057/0/21.499 | 1024 | 632 k | 17.6 |
| efeitos+audio | alto | 36 | 33.3/33.4/50 | 1.529/0.045/0.099/25.31 | 1313 | 637 k | 30.7 |
| efeitos+audio | chao | 38.5 | 33.2/33.4/33.8 | 1.315/0.04/0.11/23.071 | 1148 | 911 k | 24.3 |
| efeitos+audio | perto | 49.4 | 16.7/33.4/100 | 0.905/0.041/0.086/18.519 | 759 | 590 k | 18.1 |

Encontros repetidos, tudo ligado, câmera `chao`: 104 s, 96 encontros. Heap 372.6 → 361.2 MB (mín. 350.9, máx. 391.9). Geometrias 1587 → 1651, texturas 257 → 334, buffers de áudio 278 → 278. Instâncias vivas: 30.

### savana-depois-sem-fusao-r3

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/17 | 0.015/0.004/0/7.135 | 19 | 368 k | 0 |
| mapa | chao | 59.5 | 16.7/16.8/16.8 | 0.027/0.005/0/7.83 | 52 | 604 k | 0 |
| mapa | perto | 60 | 16.7/16.8/17 | 0.027/0.003/0/6.943 | 39 | 398 k | 0 |
| multidao | alto | 37.4 | 33.2/33.6/66.7 | 1.264/0.003/0/22.78 | 1007 | 580 k | 24 |
| multidao | chao | 45.3 | 16.8/33.4/37.1 | 1.085/0.004/0/20.092 | 758 | 831 k | 18 |
| multidao | perto | 60 | 16.7/16.8/17 | 0.707/0.002/0/12.354 | 466 | 530 k | 12 |
| encontros | alto | 34.2 | 33.3/50/100 | 1.575/0.002/0/28.819 | 1139 | 625 k | 30.9 |
| encontros | chao | 48.9 | 16.7/33.4/100 | 1.362/0.003/0/18.575 | 754 | 833 k | 25 |
| encontros | perto | 52.6 | 16.7/33.4/33.6 | 0.983/0.002/0/17.177 | 597 | 545 k | 14.5 |
| efeitos | alto | 35.3 | 33.3/35.3/50.1 | 1.645/0.036/0/25.806 | 1545 | 704 k | 31.8 |
| efeitos | chao | 37.4 | 33/33.6/100 | 1.316/0.037/0/25.537 | 1178 | 876 k | 24.6 |
| efeitos | perto | 47 | 16.7/33.4/49.8 | 1.188/0.053/0/19.34 | 670 | 626 k | 18.6 |
| efeitos+audio | alto | 34.3 | 33.2/50/67.1 | 1.552/0.042/0.106/26.178 | 1313 | 641 k | 30.2 |
| efeitos+audio | chao | 37.8 | 33.2/33.4/35.5 | 1.207/0.041/0.135/23.539 | 931 | 857 k | 24.5 |
| efeitos+audio | perto | 35.1 | 33.3/33.8/50 | 1.42/0.043/0.172/25.04 | 1063 | 710 k | 23.3 |

Encontros repetidos, tudo ligado, câmera `chao`: 104 s, 96 encontros. Heap 364.2 → 365.1 MB (mín. 350, máx. 391.4). Geometrias 1600 → 1628, texturas 313 → 387, buffers de áudio 278 → 278. Instâncias vivas: 32.

### savana-depois-sem-fusao

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/17.1 | 0.022/0.002/0/7.954 | 19 | 368 k | 0 |
| mapa | chao | 60 | 16.7/16.8/16.8 | 0.023/0.003/0/8.404 | 52 | 604 k | 0 |
| mapa | perto | 60 | 16.7/16.8/16.8 | 0.025/0.002/0/7.705 | 39 | 398 k | 0 |
| multidao | alto | 50.6 | 16.7/33.4/33.5 | 0.908/0.002/0/18.3 | 1007 | 572 k | 24 |
| multidao | chao | 49.8 | 16.7/33.3/33.7 | 0.848/0.004/0/18.551 | 834 | 832 k | 18.8 |
| multidao | perto | 58.3 | 16.7/16.9/33.4 | 0.581/0/0/15.337 | 545 | 531 k | 12 |
| encontros | alto | 39 | 16.9/33.6/100 | 1.418/0.001/0/23.543 | 1445 | 754 k | 30.8 |
| encontros | chao | 45 | 16.7/33.4/100 | 1.188/0.001/0/22.002 | 913 | 845 k | 22.6 |
| encontros | perto | 54.1 | 16.7/33.3/33.4 | 1.012/0.002/0/16.794 | 593 | 573 k | 18 |
| efeitos | alto | 34.4 | 33.3/34.3/66.6 | 1.798/0.049/0/26.226 | 1189 | 624 k | 30.5 |
| efeitos | chao | 31.2 | 33.3/50/50 | 1.641/0.056/0/29.601 | 1304 | 921 k | 22.6 |
| efeitos | perto | 50.1 | 16.7/33.4/100 | 1.036/0.055/0/18.981 | 713 | 609 k | 18.8 |
| efeitos+audio | alto | 37.5 | 33.2/33.4/50.2 | 1.53/0.037/0.102/24.055 | 1313 | 646 k | 30.6 |
| efeitos+audio | chao | 42.3 | 16.8/33.4/34.3 | 1.189/0.054/0.098/21.262 | 1026 | 903 k | 23.7 |
| efeitos+audio | perto | 48.6 | 16.7/33.4/100 | 0.871/0.035/0.068/18.665 | 739 | 608 k | 16.6 |

Encontros repetidos, tudo ligado, câmera `chao`: 104 s, 95 encontros. Heap 349.6 → 362.6 MB (mín. 348.6, máx. 395.6). Geometrias 1622 → 1651, texturas 311 → 370, buffers de áudio 278 → 278. Instâncias vivas: 30.

### savana-depois

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/17 | 0.017/0.002/0/6.557 | 19 | 368 k | 0 |
| mapa | chao | 60 | 16.7/16.8/17.3 | 0.026/0.005/0/6.387 | 52 | 604 k | 0 |
| mapa | perto | 60 | 16.7/16.8/16.8 | 0.022/0.001/0/6.052 | 39 | 398 k | 0 |
| multidao | alto | 60 | 16.7/16.8/16.9 | 1.29/0.002/0/7.477 | 52 | 572 k | 24 |
| multidao | chao | 60 | 16.7/16.8/17 | 0.854/0.001/0/8.509 | 76 | 810 k | 17 |
| multidao | perto | 60 | 16.7/16.8/16.8 | 0.599/0.002/0/7.446 | 52 | 517 k | 9.6 |
| encontros | alto | 57.1 | 16.7/16.9/33.3 | 1.733/0.008/0/9.647 | 60 | 761 k | 30.5 |
| encontros | chao | 57.4 | 16.7/16.8/18.1 | 1.241/0.002/0/7.924 | 83 | 825 k | 20.9 |
| encontros | perto | 57.4 | 16.7/16.8/19.1 | 1.051/0.001/0/7.574 | 62 | 562 k | 15.5 |
| efeitos | alto | 60 | 16.7/16.8/17 | 1.99/0.086/0/6.947 | 68 | 628 k | 30.4 |
| efeitos | chao | 56.7 | 16.7/19.6/33.5 | 1.553/0.076/0/8.739 | 90 | 925 k | 23 |
| efeitos | perto | 56.8 | 16.7/17/33.4 | 1.2/0.08/0/9.524 | 65 | 635 k | 15.9 |
| efeitos+audio | alto | 59.5 | 16.7/16.8/17 | 1.607/0.077/0.145/7.495 | 65 | 659 k | 30.8 |
| efeitos+audio | chao | 60 | 16.7/16.8/16.9 | 0.909/0.052/0.098/6.166 | 93 | 925 k | 22.5 |
| efeitos+audio | perto | 57.4 | 16.7/16.8/16.9 | 0.822/0.048/0.095/6.143 | 73 | 642 k | 20.1 |

Encontros repetidos, tudo ligado, câmera `chao`: 104 s, 98 encontros. Heap 339 → 346 MB (mín. 337, máx. 353.4). Geometrias 127 → 155, texturas 172 → 187, buffers de áudio 278 → 278. Instâncias vivas: 30.

### savana-estabilidade-300

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/17.1 | 0.018/0.005/0/6.583 | 19 | 368 k | 0 |
| mapa | chao | 60 | 16.7/16.8/17 | 0.025/0.005/0/6.665 | 52 | 604 k | 0 |
| mapa | perto | 60 | 16.7/16.8/17 | 0.024/0.005/0/6.573 | 39 | 398 k | 0 |
| multidao | alto | 59.5 | 16.7/16.8/17.2 | 1.371/0.006/0/7.924 | 52 | 584 k | 24 |
| multidao | chao | 60 | 16.7/16.8/17 | 0.9/0.002/0/7.717 | 77 | 815 k | 17.5 |
| multidao | perto | 60 | 16.7/16.8/17 | 0.587/0.002/0/7.299 | 54 | 540 k | 10.1 |
| encontros | alto | 57.2 | 16.7/16.9/33.4 | 1.848/0.005/0/8.664 | 60 | 746 k | 30.6 |
| encontros | chao | 57.5 | 16.7/16.8/17.4 | 1.288/0.005/0/6.592 | 88 | 828 k | 22.8 |
| encontros | perto | 57.4 | 16.7/16.9/18.4 | 1.127/0.004/0/7.035 | 64 | 574 k | 16 |
| efeitos | alto | 59.8 | 16.7/16.9/17.9 | 2.443/0.066/0/7.944 | 68 | 612 k | 30.4 |
| efeitos | chao | 58 | 16.7/17/33.5 | 1.679/0.053/0/9.039 | 91 | 941 k | 22.8 |
| efeitos | perto | 56.8 | 16.7/17/33.4 | 1.419/0.062/0/9.304 | 69 | 677 k | 18.7 |
| efeitos+audio | alto | 59 | 16.7/17.1/33.3 | 2.409/0.06/0.158/7.812 | 65 | 635 k | 30.7 |
| efeitos+audio | chao | 60 | 16.7/16.9/17.3 | 1.592/0.051/0.165/7.251 | 91 | 871 k | 23.8 |
| efeitos+audio | perto | 57.4 | 16.7/17/19.7 | 1.171/0.05/0.117/7.545 | 65 | 596 k | 17.1 |

Encontros repetidos, tudo ligado, câmera `chao`: 300 s, 279 encontros. Heap 336.9 → 344.4 MB (mín. 336.8, máx. 352.3). Geometrias 114 → 114, texturas 171 → 196, buffers de áudio 278 → 278. Instâncias vivas: 31.

### savana-multidao-60

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/16.9 | 0.028/0.003/0/10.368 | 19 | 368 k | 0 |
| mapa | chao | 60 | 16.7/16.9/17.2 | 0.022/0.001/0/11.451 | 52 | 604 k | 0 |
| mapa | perto | 59.5 | 16.7/16.9/17.1 | 0.02/0.003/0/10.33 | 39 | 398 k | 0 |
| multidao | alto | 47.4 | 16.8/33.4/33.5 | 2.974/0.002/0/17.321 | 105 | 848 k | 60 |
| multidao | chao | 51.8 | 16.7/33.4/33.5 | 2.231/0.002/0/16.072 | 117 | 1102 k | 45.6 |
| multidao | perto | 57.8 | 16.7/17.2/33.4 | 1.771/0.002/0/14.607 | 93 | 826 k | 37.2 |
| encontros | alto | 49.6 | 16.7/33.4/100 | 3.233/0.003/0/16.544 | 126 | 1082 k | 73.3 |
| encontros | chao | 41.7 | 16.8/49.9/68.2 | 3.286/0.002/0/19.567 | 145 | 1224 k | 58.8 |
| encontros | perto | 56.8 | 16.7/17.2/33.6 | 2.276/0.004/0/14.011 | 106 | 961 k | 47.4 |
| efeitos | alto | 47.2 | 16.7/33.4/100 | 3.459/0.076/0/18.108 | 131 | 996 k | 73.4 |
| efeitos | chao | 42.6 | 16.8/33.4/34.4 | 2.905/0.058/0/19.644 | 127 | 1251 k | 52.9 |
| efeitos | perto | 52.5 | 16.7/33.3/33.4 | 2.613/0.042/0/15.451 | 112 | 875 k | 48.8 |
| efeitos+audio | alto | 49.3 | 16.7/33.4/34.2 | 3.301/0.042/0.124/15.942 | 135 | 1037 k | 74.3 |
| efeitos+audio | chao | 47.8 | 16.7/33.4/34 | 2.544/0.042/0.196/15.406 | 135 | 1181 k | 51.8 |
| efeitos+audio | perto | 49.8 | 16.7/33.4/33.5 | 2.416/0.019/0.159/14.53 | 111 | 987 k | 45.3 |

Encontros repetidos, tudo ligado, câmera `chao`: 60 s, 114 encontros. Heap 356 → 365.6 MB (mín. 350.1, máx. 367.7). Geometrias 140 → 175, texturas 283 → 287, buffers de áudio 278 → 278. Instâncias vivas: 74.

### temperada-depois

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/17.1 | 0.023/0.002/0/4.759 | 30 | 2175 k | 0 |
| mapa | chao | 60 | 16.7/16.8/16.9 | 0.021/0.004/0/4.329 | 23 | 1808 k | 0 |
| mapa | perto | 60 | 16.7/16.8/16.9 | 0.021/0.001/0/4.71 | 43 | 2547 k | 0 |
| multidao | alto | 60 | 16.7/16.8/16.9 | 0.906/0.004/0/6.747 | 49 | 2273 k | 16.9 |
| multidao | chao | 60 | 16.7/16.8/17 | 0.907/0.002/0/6.883 | 43 | 1949 k | 18.2 |
| multidao | perto | 60 | 16.7/16.8/17.4 | 0.365/0.002/0/5.654 | 47 | 2579 k | 3 |
| encontros | alto | 60 | 16.7/16.9/17.2 | 1.363/0.003/0/8.047 | 58 | 2303 k | 24.5 |
| encontros | chao | 59.8 | 16.7/16.8/17.2 | 1.49/0.003/0/8.401 | 54 | 2050 k | 25.8 |
| encontros | perto | 58.8 | 16.7/16.8/33.3 | 0.813/0.002/0/8.725 | 49 | 2639 k | 4.2 |
| efeitos | alto | 59 | 16.7/16.9/33.2 | 1.644/0.05/0/11.585 | 62 | 2499 k | 24.2 |
| efeitos | chao | 54.5 | 16.7/33.3/33.5 | 1.603/0.064/0/9.165 | 58 | 2090 k | 24.4 |
| efeitos | perto | 58.8 | 16.7/17/33.3 | 0.814/0.05/0/8.077 | 52 | 2598 k | 5.3 |
| efeitos+audio | alto | 60 | 16.7/16.9/17.3 | 1.2/0.041/0.098/8.643 | 59 | 2311 k | 25 |
| efeitos+audio | chao | 60 | 16.7/16.9/17.3 | 1.183/0.029/0.158/8.063 | 52 | 2008 k | 22.5 |
| efeitos+audio | perto | 58 | 16.7/16.8/50.1 | 0.806/0.025/0.128/10.066 | 50 | 2696 k | 5.8 |

Encontros repetidos, tudo ligado, câmera `chao`: 68 s, 71 encontros. Heap 672.8 → 683.8 MB (mín. 671.3, máx. 686.4). Geometrias 111 → 140, texturas 124 → 141, buffers de áudio 276 → 276. Instâncias vivas: 31.

### vertical-depois

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|
| mapa | alto | 60 | 16.7/16.8/17 | 0.015/0.003/0/8.478 | 28 | 831 k | 0 |
| mapa | chao | 60 | 16.7/16.8/16.8 | 0.017/0.003/0/7.219 | 22 | 708 k | 0 |
| mapa | perto | 60 | 16.7/16.8/16.9 | 0.017/0.003/0/7.676 | 28 | 831 k | 0 |
| multidao | alto | 60 | 16.7/16.8/17 | 1.159/0.003/0/10.05 | 57 | 1161 k | 24 |
| multidao | chao | 59.7 | 16.7/16.8/16.9 | 0.716/0.002/0/10.177 | 36 | 941 k | 11 |
| multidao | perto | 60 | 16.7/16.8/17 | 0.505/0.001/0/9.171 | 40 | 1018 k | 7.6 |
| encontros | alto | 60 | 16.7/16.8/16.9 | 1.592/0.004/0/9.913 | 67 | 1207 k | 30.3 |
| encontros | chao | 59.5 | 16.7/16.8/16.9 | 1.218/0.002/0/12.419 | 49 | 1238 k | 20 |
| encontros | perto | 60 | 16.7/16.8/16.8 | 0.77/0.002/0/9.949 | 48 | 1128 k | 12.8 |
| efeitos | alto | 60 | 16.7/16.8/17 | 1.41/0.03/0/10.755 | 68 | 1279 k | 29.6 |
| efeitos | chao | 59.5 | 16.7/16.8/17.1 | 1.128/0.026/0/12.911 | 49 | 1224 k | 18.9 |
| efeitos | perto | 60 | 16.7/16.8/17.3 | 0.744/0.034/0/11.619 | 43 | 1007 k | 8.5 |
| efeitos+audio | alto | 56.5 | 16.7/32.9/33.4 | 1.926/0.04/0.126/14.306 | 66 | 1285 k | 27.9 |
| efeitos+audio | chao | 57.7 | 16.7/17.1/33.4 | 1.355/0.019/0.13/13.26 | 55 | 1281 k | 22.8 |
| efeitos+audio | perto | 60 | 16.7/16.8/17 | 0.669/0.011/0.083/9.727 | 48 | 1021 k | 11.7 |

Encontros repetidos, tudo ligado, câmera `chao`: 32 s, 32 encontros. Heap 239.4 → 242.8 MB (mín. 237.3, máx. 243). Geometrias 71 → 85, texturas 86 → 90, buffers de áudio 133 → 133. Instâncias vivas: 30.

### video-deserto-lento

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|

### video-deserto-normal

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|

### video-savana-lento

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|

### video-savana-normal

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|

### video-temperada-lento

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|

### video-temperada-normal

| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |
|---|---|---|---|---|---|---|---|

## Antes × depois na savana (mesmas câmeras, mesma multidão de 24)

- **antes** = GLBs aprovados atuais, com os clipes originais, sem encontros e sem efeitos.
- **depois sem fusão** = GLBs do lab.
- **depois** = GLBs do lab com fusão de malhas no carregamento.

Cada variante rodou 3/3/3 vezes. Cada célula traz a **mediana** de fps (com a faixa mín.–máx. entre as repetições), a mediana dos ms de CPU de render e os draw calls.

| câmera | fase | antes | depois sem fusão | depois |
|---|---|---|---|---|
| alto | multidao | 48.8 fps (41.6–50) · 17.4 ms · 1007 calls | 49.3 fps (37.4–50.6) · 18.7 ms · 1007 calls | 60 fps (59.3–60) · 7.7 ms · 52 calls |
| chao | multidao | 59.5 fps (25.9–59.8) · 15.0 ms · 705 calls | 49.8 fps (45.3–55) · 18.6 ms · 758 calls | 60 fps (60–60) · 8.7 ms · 77 calls |
| perto | multidao | 60 fps (30.3–60) · 13.8 ms · 508 calls | 58.3 fps (58.3–60) · 15.3 ms · 533 calls | 60 fps (59.8–60) · 7.4 ms · 53 calls |
| alto | efeitos+audio | 48.8 fps (41.6–50) · 17.4 ms · 1007 calls | 36 fps (34.3–37.5) · 25.3 ms · 1313 calls | 59.5 fps (59.3–59.7) · 8.1 ms · 65 calls |
| chao | efeitos+audio | 59.5 fps (25.9–59.8) · 15.0 ms · 705 calls | 38.5 fps (37.8–42.3) · 23.1 ms · 1026 calls | 60 fps (56.8–60) · 8.1 ms · 93 calls |
| perto | efeitos+audio | 60 fps (30.3–60) · 13.8 ms · 508 calls | 48.6 fps (35.1–49.4) · 18.7 ms · 759 calls | 57.4 fps (57.1–60) · 9.2 ms · 73 calls |

Na linha `efeitos+audio`, a coluna "antes" repete a multidão: os GLBs aprovados não têm clipes de encontro.

## Encontros e som (instrumental)

- **Encontros concluídos em todas as rodadas:** 2265, por resultado: Acerto 681, Erro 645, Esquiva 613, Fuga 280, Interrompido 46.
- **Com áudio ligado:** 1669 encontros.
  - Contatos esperados: 357. Não despachados porque a instância estava além do alcance de LOD (não renderizada): 0. Não despachados porque o bench desligou o áudio no meio do encontro (encontros abertos no carregamento, antes da 1ª fase sem áudio): 16 (audio desligado: 11). Despachados ao motor: 341. Tocados: 268.
  - Cortados pela mixagem: 68 por distância, 5 pelo limite de vozes. Sem som e sem motivo: **0**.
- **Duplicados:** 0. **Impacto fora de contato** (som falso): 0. **Som ou marcador do ataque após interrupção:** 0, em 46 interrupções.
- **Tempo:** maior diferença entre o marcador de contato do clipe e o contato do resolvedor: 0 ms. Sangue e som de contato no mesmo quadro: 170/170.
- **O que é só instrumental:** a sincronia é contada em tempo de clipe e no quadro do disparo. A latência de saída do WebAudio (Chrome sem cabeça informa base 10 ms e saída 48 ms) não foi medida acusticamente, e ninguém ouviu as cenas.

## Estabilidade de memória (savana, 300 s de encontros repetidos)

| s | heap MB | geometrias | texturas | buffers de áudio | vozes |
|---|---|---|---|---|---|
| 0 | 337.6 | 114 | 166 | 278 | 15 |
| 60 | 345.1 | 114 | 183 | 278 | 5 |
| 120 | 338.9 | 114 | 191 | 278 | 15 |
| 180 | 342.4 | 114 | 194 | 278 | 16 |
| 240 | 343.2 | 114 | 196 | 278 | 10 |
| 299 | 341.7 | 114 | 196 | 278 | 14 |

279 encontros concluídos; 89 instâncias criadas no total (o resto vem do pool).

- Geometrias e buffers de áudio ficam constantes.
- As texturas sobem até cerca de 180 s e param: são as texturas de ossos das instâncias do pool e de LODs vistos pela primeira vez.

**Nota:** o procurador do Hunter criava geometria a cada encontro; foi corrigido para geometria compartilhada depois das rodadas por setor. Esta rodada de 300 s já usa a correção. Nas outras rodadas o contador de geometrias sobe por causa disso, e o efeito no quadro é desprezível: uma cápsula de 100 triângulos por encontro.
