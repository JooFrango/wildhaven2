# F9 — Benchmark de multidão na Iris Xe

Data: 2026-12-05. A medição foi feita de verdade nesta máquina. Os números abaixo são só o que foi medido.

## Como foi medido

- **Hardware:** Intel Core i7-1165G7 (8 threads), Intel Iris Xe Graphics (0x9A49), 19,7 GB de RAM. Ligado na tomada.
- **Navegador:** Chrome 158 em modo headless com GPU real: `ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 …)`. O executor recusa SwiftShader.
- **Flags:** `--use-angle=d3d11 --disable-gpu-vsync --disable-frame-rate-limit` e sem throttling de segundo plano.
  - Sem vsync, o FPS não fica preso em 60. Acima de 60, o número mostra a folga.
- **Área de render:** 986 × 768 px, `devicePixelRatio` 1. A interface ocupa o resto de uma janela de 1366 × 768.
- **Cena:** seed `WH-BENC-0001` com catálogo real (roupas, cabelos e barbas). Cada Hunter anima um clipe do V05.
  - Grade com câmera fixa e 3 s de aquecimento, seguidos de 10 s de medição.
- **Tempos medidos:**
  - CPU: `atualizar` (mixer, esqueleto) mais `renderer.render`, sem a espera do quadro.
  - GPU: `EXT_disjoint_timer_query_webgl2` em volta do render.
- **Carga da máquina no início:** 45% (LOD automático) e 31% (LOD0), medida por `Win32_Processor.LoadPercentage`. Os processos do próprio app Claude estavam abertos e nenhum Blender rodava. A máquina não estava totalmente ociosa, então os números são conservadores.
- **Dados brutos:** `F9-bench-iris-auto.json` e `F9-bench-iris-lod0.json`.
- **Como reproduzir:**

  ```
  node testes/bench/iris.mjs <saida.json> "<query>"
  ```

## Resultados (fundido = 1 SkinnedMesh por Hunter, o padrão)

| Hunters | LOD | FPS médio | ms/quadro p95 | CPU ms (média/p95) | GPU ms (média/p95) | draw calls | triângulos |
|---|---|---|---|---|---|---|---|
| 1 | 0 | 564 | 3,7 | 0,59 | 0,89 | 1 | 2.860 |
| 10 | 0 | 298 | 5,5 | 1,95 | 2,12 | 10 | 24.757 |
| 25 | 0 | 172 | 8,1 | 4,19 | 4,12 | 25 | 63.592 |
| **50** | **0 (qualidade total)** | **116** | **12,0** | **7,36 / 10,2** | **5,79 / 6,22** | 50 | 123.115 |
| 100 | 0 | 52 | 36,4 | 17,7 / 22,9 | 10,3 / 17,1 | 100 | 246.605 |
| 50 | auto (50 em LOD1) | 103 | 11,6 | 8,63 / 10,5 | 5,09 / 5,58 | 50 | 62.641 |
| 100 | auto (70 LOD1 / 30 LOD2) | 52 | 35,4 | 18,4 / 22,1 | 8,37 / 9,03 | 100 | 122.394 |
| **200** | **auto (13 LOD1 / 187 LOD2)** | **34** | **32,9** | **28,5 / 32,0** | **12,7 / 13,8** | 200 | 227.332 |

## Comparação com as metas do plano

| Meta do plano (desempenho na Iris Xe) | Medido | Situação |
|---|---|---|
| 60 FPS com 50 Hunters em qualidade total | 116 FPS, p95 de 12,0 ms | **Atingida** |
| 60 FPS com 200 Hunters com LOD | 34 FPS, p95 de 32,9 ms | **Não atingida** |
| ≤ 4 ms de GPU por quadro com 50 Hunters | 5,8 ms (LOD0) e 5,1 ms (auto) | **Não atingida** (+27–45%) |
| ≤ 2 ms de CPU por quadro com 50 Hunters | 7,4 ms (LOD0) e 8,6 ms (auto) | **Não atingida** (3,7–4,3×) |

- **Gargalo:** é a CPU.
  - O custo cresce linearmente, cerca de 0,15 ms por Hunter: mixer e esqueleto de 19 ossos por Hunter, mais um draw call por Hunter.
  - Entre 100 e 200 Hunters, o LOD2 reduz pouco a CPU, porque a animação continua sendo calculada para todos.
- **Spike S2, fundido × multi-malha:** o fundido vence em todos os cenários. Com 50 Hunters em LOD0: 116 × 84 FPS, 50 × 313 draw calls. Com 200 em auto: 34 × 29 FPS. **Decisão: manter o fundido.**
- **Montagem, sem cache, média por Hunter:**
  - 4,1–8,1 ms com um LOD;
  - 9,5–25 ms montando os 3 LODs, no modo auto.
  - Isso passa o gatilho de 4 ms das decisões iniciais, que previa um Web Worker. O Worker **não foi implementado** na V01 (ver limitações).

## O que ajudaria a atingir as metas (não implementado; fica para a integração)

1. Atualizar a animação de Hunters distantes a 1/2 ou 1/4 da taxa de quadros. É o maior ganho de CPU.
2. Fazer instancing de LOD2 com textura de animação baked (VAT) e congelar o mixer fora da tela.
3. Montar fora da thread principal (Worker) ou espalhar a montagem em fatias de ≤ 4 ms por quadro.
4. Medir dentro do jogo real, junto com terreno e fauna. O orçamento de 4 + 2 ms foi definido por isso.
