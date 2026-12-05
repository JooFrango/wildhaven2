# Spike S1: ossos auxiliares

Data: 2026-12-05. Pergunta: a Base Paramétrica precisa de ossos auxiliares além dos 19 do V05?

## Decisão recomendada

**Manter os 19 ossos e os pesos atuais.**

- Nenhuma variante com até 4 auxiliares faz passar um portão que os pesos sozinhos não façam passar.
- A torção e o ombro continuam reprovados em todas as variantes.
- O V05 aprovado reprova os mesmos portões com a mesma régua.
- O ganho real dos auxiliares (torção do antebraço) não paga a mudança de contrato e de pipeline nesta rodada.

Opção pronta, caso a avaliação artística aponte o “papel de bala” no antebraço: `axialTorcao2`, com 2 auxiliares `LeftForeArmTwist` e `RightForeArmTwist` (alfa 0,75) mais pesos axiais. O total sobe para 21 ossos.

Sugestão ao diretor: os limiares de `orcamentos.json` vêm de um teste sintético da Rig v13 (pronação controlada). Sobre os 83 clipes reais, nem o V05 os cumpre. Convém recalibrar o portão técnico como não-regressão contra o V05 no p01 e manter os limiares atuais como meta da Rig v13.

## Números-chave

Pior corpo entre Atlético M, Pesado M, Magro F e Pesado F. Cada célula traz `min / p01 / % de quadros abaixo do limiar`. Para a torção: `max / p99 / % de quadros acima de 15°`.

| Variante | Ossos | Ombro (0,75) | Dobra do cotovelo (0,70) | Antebraço perto do cotovelo (0,80) | Joelho (0,65) | Torção (≤ 15°) |
|---|---|---|---|---|---|---|
| V05 (referência) | 19 | 0,59 / 0,63 / 18% | 0,49 / 0,56 / 31% | 0,62 / 0,67 / 50% | **0,60** / 0,74 / 0,3% | 147° / 62° / 18% |
| **base (atual)** | 19 | 0,57 / 0,60 / 18% | 0,49 / 0,55 / 21% | 0,58 / 0,63 / 59% | 0,69 / 0,71 / 0% ✔ | 152° / 64° / 20% |
| pesos (suavização) | 19 | 0,59 / 0,61 / 18% | 0,47 / 0,53 / 21% | 0,58 / 0,62 / 62% | 0,68 / 0,71 / 0% | 150° / 67° / 21% |
| pesosAxiais | 19 | 0,57 / 0,60 / 18% | 0,55 / 0,60 / 17,5% | 0,98 / 0,98 / 0% ✔ | 0,70 / 0,71 / 0% | 142° / 64° / **28%** |
| torcaoAntebraco2a75 | 21 | 0,57 / 0,60 / 18% | 0,54 / 0,60 / 18% | 0,45 / 0,61 / 56% | 0,69 / 0,71 / 0% | 52° / 26° / 7% |
| meiaDobra4 (cotovelo + joelho) | 23 | 0,57 / 0,60 / 18% | 0,61 / 0,68 / 1,3% | 0,62 / 0,69 / 46% | 0,74 / 0,77 / 0% | 166° / 57° / 21% |
| axialTorcao2 | 21 | 0,57 / 0,60 / 18% | 0,59 / 0,63 / 16% | 0,70 / 0,93 / 0,1% | 0,70 / 0,71 / 0% | 61° / 29° / 8,5% |
| axialMisto4 (meia + twist no antebraço) | 23 | 0,57 / 0,60 / 18% | 0,61 / 0,64 / 2,8% | 0,70 / 0,93 / 0,1% | 0,70 / 0,71 / 0% | 61° / 29° / 8,5% |

Os valores por corpo, por lado e com o quadro do pior caso estão em `medidas.json` e em `relatorios/tecnico/S1-ossos-auxiliares.json`.

Leitura:

- **Joelho**: passa sem auxiliar em todos os corpos (min 0,69–0,72). Já é melhor que o V05 (0,60).
- **Ombro**: reprova em tudo, inclusive no V05. Nenhum dos auxiliares do plano (twist, meia dobra) resolve. O braço passa a maior parte dos clipes abaixado a partir do bind em T, e isso pede corretivo de deltoide e clavícula, ou pesos e topologia do ombro.
- **Antebraço perto do cotovelo**: a causa é a faixa de mistura larga dos pesos atuais (até 45% de `Arm` a 3–9 cm dentro do antebraço), não a falta de osso. Os pesos axiais resolvem sozinhos, mas concentram a torção no laço do cotovelo.
- **Torção**: só os auxiliares de torção baixam a torção, de 64° para 26–29° no p99. O máximo (48–61°) continua muito acima de 15°, porque os clipes giram o antebraço até 142° em relação ao braço. Para atender os 15° seriam precisos dois ossos de torção por antebraço, como na Rig v13.
- **Escorregamento do pé**: o deslocamento extra contra o V05 fica abaixo de 1 cm em todos os corpos (portão de 3 cm). Ele não depende dos auxiliares.

## Custo

- **Ossos**: 19 hoje; 21 com a opção pronta; 23 com 4 auxiliares. O teto é 29.
- **Tempo dos drivers**: medido com o código do spike, que aloca matrizes, em máquina compartilhada. Com 2 auxiliares: 14–16 µs por Hunter e quadro. Com 4: 25–28 µs. Para 16 Hunters, isso dá 0,22–0,45 ms por quadro. Com `Quaternion` do three.js sem alocação, a estimativa (sem medida) é de menos de 5 µs por Hunter.
- **Pipeline**: é o custo real. Exige:
  - contrato v1.1, com skin de 21–23 juntas e IBMs novas;
  - mudança em `ESQUELETO` e em `lerGlb` do núcleo, que hoje rejeitam osso fora do contrato;
  - ajuste em `adaptarEsqueleto` e `rebind`;
  - Bones e drivers no montador;
  - base e LODs reexportados;
  - pesos de todas as peças retransferidos;
  - portão técnico atualizado.

  O `transferir.py` herda os grupos da base sem mudança de código.

Fórmula dos drivers no runtime, por Hunter e quadro, depois do mixer. Nenhum canal novo entra nos clipes.

- **twist**: `qd = conj(q_bind_C) · q_local_C`; `θ = 2·atan2(qd.y, qd.w)`; `aux.quaternion = (0, sin(−α·θ/2), 0, cos(−α·θ/2))`. O auxiliar é filho de C, com bind igual ao de C.
- **meia dobra**: `aux.quaternion = slerp(q_bind_C, q_local_C, 0,5)`; `aux.position = C.position`. O auxiliar é filho de P, com bind igual ao de C.

## Como cada métrica é calculada

- **Mesma matemática do runtime** (`src/montagem/nucleo.js`): `bakeMorphs`, `adaptarEsqueleto` (deltas de juntas), `rebind` e LBS de 4 influências. Os clipes do V05 passam pelo filtro do runtime: ficam só as trilhas `.quaternion` e `Hips.position × k`. Os 83 clipes são amostrados a 30 fps, o que dá 3.212 quadros. A interpolação LINEAR usa slerp; a STEP é respeitada.
- **Corpos**:
  - `atletico_m = {}`;
  - `pesado_m = {corpo_m_pesado: 1}`;
  - `magro_f = {corpo_sexo_feminino: 1, corpo_f_magro: 1}`;
  - `pesado_f = {corpo_sexo_feminino: 1, corpo_f_pesado: 1}`;
  - `v05_referencia` = malha e pesos do próprio V05.
- **Razão de volume**: para cada junta e lado, o anel é formado pelas posições de repouso únicas (vértices de costura de UV contam uma vez) que cumprem três condições: coordenada axial `s` ao longo do osso filho C dentro da faixa, peso P + C ≥ 0,5 e lado certo. A razão é a média da distância dos vértices posados à polilinha posada (cabeça de P → cabeça de C → fim de C) dividida pela mesma média no repouso. No antebraço, a distância é ao segmento de C. Faixas (m):

  | Junta | Osso C | Faixa (m) |
  |---|---|---|
  | ombro | `Arm` | [−0,03; 0,04] |
  | dobra do cotovelo | `ForeArm` | [−0,04; 0,04] |
  | antebraço perto do cotovelo | `ForeArm` (segmento) | [0,03; 0,09] |
  | punho | `Hand` | [−0,03; 0,03] |
  | joelho | `Leg` | [−0,06; 0,06] |
  | quadril | `UpLeg` | [−0,06; 0,04] |

- **Estatísticas**: `min` é o pior quadro, ou seja, o portão literal. Também entram o p01, o p05 e a parcela de quadros abaixo do limiar. Vale o pior lado.
- **Torção da superfície**: é medida no anel do antebraço perto do cotovelo, em relação ao braço. Soma θ_ForeArm (swing-twist em Y do delta local `q_bind⁻¹·q_pose`) com a média circular da variação angular dos vértices em torno do eixo Y do antebraço, no referencial do antebraço, pose contra repouso.
- **Escorregamento do pé**: usa os 9 clipes de locomoção. As janelas de contato vêm do esqueleto do V05 (pé até 2 cm acima do mínimo). Em cada janela, mede-se o deslocamento horizontal do pé desde o início da janela no Hunter, menos o mesmo deslocamento no V05.

## Aproximações (honestidade)

- **Anéis pequenos**: a malha é low-poly e cada anel tem só 5 a 23 posições únicas. Os laços de corte de `regioes.json` são serrilhados, por isso o anel é uma faixa axial. A razão aproxima o raio médio, não a área da seção.
- **Dobras extremas**: dobras acima de ~140° são impossíveis de preservar com qualquer pele LBS; `hunter_run` dobra o cotovelo a 156–161°. Por isso o p01 e a fração de quadros acompanham o `min`.
- **Auxiliares só na matemática**: foram prototipados em Node, sem GLB com ossos novos. As lâminas usam as posições dessa matemática, exportadas para GLB, reimportadas no Blender e renderizadas em Workbench com a textura da base.
- **Variantes descartadas**: `torcao4` (twist também no braço) e `misto4`/`torcaoAntebraco2` (alfa 0,5) foram medidas e estão em `medidas.json`. Ficam abaixo de `axialTorcao2` e `axialMisto4`.

## Lâminas

Ficam em `renders/spikes/s1/`, com corpo Pesado F. Cada linha é uma variante, de cima para baixo: `base`, `pesosAxiais`, `axialTorcao2` e `axialMisto4`. Cada coluna é uma vista.

- `s1_torcao_antebraco_d_pesado_f.png`: `hunter_run@0.533`, com torção de 152° no antebraço direito. Vistas: frente, lado direito e costas.
- `s1_dobra_cotovelo_e_pesado_f.png`: `greatsword_follow_low@0.1`, a pior dobra do cotovelo esquerdo.
- `s1_ombro_d_pesado_f.png`: `unarmed_follow_low@0.133`, o pior ombro direito.
- `s1_joelho_pesado_f.png`: `Running@0.2`.

Leitura visual (não é aprovação): as diferenças entre as variantes são sutis nesta malha facetada. O ombro com o braço erguido e o cotovelo dobrado além de 150° amassam em todas as variantes.

## Reproduzir

```
node spikes/s1/medir.mjs spikes/s1/medidas.json        # todas as variantes (~1 min)
node spikes/s1/resumo.mjs                              # relatorios/tecnico/S1-ossos-auxiliares.json
node spikes/s1/poses.mjs <tmp>/poses.json
blender -b --factory-startup -P spikes/s1/laminas.py -- <tmp>/poses.json <lab>/renders/spikes/s1 <tmp>
```

Nada em `base/`, `contratos/` ou no V05 foi alterado.
