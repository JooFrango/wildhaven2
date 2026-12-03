# Varrisco — rugido v01

Som do rugido do Varrisco feito por **síntese procedural fonte-filtro**, sem gravações nem bancos de sons.
Primeira versão, sincronizada ao clipe `roar` do GLB v11. **Aprovação artística pendente; não integrado** ao
Hunter Lab, à Alpha ou ao gameplay.

![Forma de onda, espectrograma e envelope × mandíbula](previews/varrisco-rugido-v01-espectrograma.png)

## Arquivos

| Arquivo | Conteúdo | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| `varrisco-rugido-v01.wav` | mestre: WAV PCM 16 bits, 48 kHz, mono, 2,80 s | 268.844 | `28c3f96da8249dbab78f6a1c7c9d66497710dee9d790499465f767f1f9aec3be` |
| `varrisco-rugido-v01.ogg` | versão leve para Web Audio: Ogg Vorbis q6, mono, 2,80 s | 30.782 | `520f74f4e94f0beb7d215d5aaf011a555a0aa00d19a7b4aadd9cee35fbe35cfb` |
| `previews/varrisco-rugido-v01-espectrograma.png` | forma de onda, espectrograma, RMS × abertura da mandíbula | ver manifesto | ver manifesto |
| `manifest.json` | bytes, SHA-256, hash de blob Git, métricas, sincronia e QA | | |
| `source/gerar_rugido_v01.py` | gerador (numpy + scipy; ffmpeg para o OGG) | | |
| `source/validar_rugido_v01.py` | validação, prévia e manifesto | | |
| `source/validar_navegador.cjs` | decodificação no Chromium (Playwright) | | |

Pico −1,0 dBTP, loudness integrada −11,6 LUFS, RMS −13,0 dBFS, nenhuma amostra saturada.

## Sincronia

O instante 0 do arquivo é o início do clipe `roar` (2,0 s). Toque o som junto com o clipe, sem atraso: no Hunter
Lab o clipe entra no estado `rugindo` (`labs/hunters/src/visual-monstro.js`), disparado com o evento
`monstro_rugido` (`labs/hunters/src/monstro-varrisco.js`).

| Tempo (s) | Clipe `roar` (GLB v11) | Som |
| --- | --- | --- |
| 0,00–0,50 | o corpo agacha, a cabeça baixa, a mandíbula fica entreaberta (até 4°) | rosnado grave de boca fechada (0–0,33) e inspiração áspera (0,27–0,545) cortada em seco |
| 0,53–0,63 | a mandíbula abre de 9° para 56° | explosão do rugido e golpe grave de peito |
| 0,63–1,53 | boca aberta, com tremor da mandíbula de ~15 Hz | rugido aberto: altura 126 → 154 → 123 Hz; vibrato e trêmulo seguem o tremor; os formantes recuam no fim ("aaa-ou") |
| 1,53–1,70 | a mandíbula fecha | a voz cai e vira rosnado |
| 1,60–2,15 | volta ao repouso | chocalho de garganta (30 → 13 pulsos/s) e expiração pelas narinas |
| 2,00–2,80 | clipe encerrado | cauda curta de reverberação externa |

Medido no WAV: a explosão (janela de 20 ms a até 10 dB do pico RMS) começa em **0,570 s**; a mandíbula passa de 28°
(metade da abertura) em 0,585 s. A janela de atordoamento do Hunter Lab (`AJUSTE.rugido.ativo` = 0,6–1,6 s) fica a
−9,0 dBFS RMS, contra −21,4 dBFS antes dela. O envelope em dB acompanha a abertura da mandíbula entre 0,4 e 1,9 s
com correlação r = 0,896.

## Como foi feito

- **Fonte glotal:** pulsos de Rosenberg gerados ciclo a ciclo a 192 kHz, com jitter, shimmer, dobra de período
  (sub-harmônicos) e trechos caóticos, as não linearidades que dão aspereza a rugidos reais.
- **Vozes:** a voz principal é um coro irregular de três vozes levemente desafinadas. Uma segunda voz, independente e
  mais aguda (bifonação, como uma siringe de dois lados), dá identidade de predador de linhagem dinossauriana.
- **Trato vocal:** cascata de 5 formantes (ressonadores de Klatt) e boca (passa-baixa de 0,7 a 7 kHz), guiados quadro
  a quadro pela abertura da mandíbula extraída do GLB. Os formantes são baixos (F1 de 260 a 640 Hz) por causa do
  pescoço longo e do porte de 55–85 kg (`creatures/species/varrisco.json`).
- **Camadas:** aspiração pulsada, inspiração, golpe de peito, sopro agudo, chocalho e expiração, mais saturação suave
  sobreamostrada e reverberação externa curta (reflexo do chão e cauda de ~0,7 s, a −14 dB).
- **Master:** passa-alta de 28 Hz, presença de +3 dB em 2,2 kHz, passa-baixa de 10 kHz, limitador suave, pico −1 dBTP e pontilhamento TPDF.
- **Semente fixa** (20261203): no mesmo ambiente, a regeneração produz bytes idênticos (conferido pelo validador).
  Outras versões de numpy, scipy ou ffmpeg podem mudar bits; o manifesto registra as versões usadas e os hashes
  publicados.

## Reproduzir

```bash
pip install numpy scipy matplotlib
python assets/audio/creatures/varrisco/v01/source/gerar_rugido_v01.py     # WAV e OGG (ffmpeg com libvorbis)
python assets/audio/creatures/varrisco/v01/source/validar_rugido_v01.py   # manifesto, prévia e testes
```

`--seco` gera uma variante sem reverberação (`varrisco-rugido-v01-seco.*`, não publicada) para motores que aplicam a
própria acústica. `--semente N` gera uma tomada com outras microvariações e a mesma estrutura. O teste no navegador
usa o Playwright com Chromium; `--sem-navegador` o pula.

## Validação (2026-12-03)

- WAV: 1 canal, 16 bits, 48 kHz, 134.400 amostras (2,80 s), sem amostras saturadas.
- OGG decodificado pelo ffmpeg: mesma duração e envelope igual ao do WAV (r = 1,000).
- Chromium 158 (`decodeAudioData` do Web Audio): WAV e OGG decodificados com 2,80 s, 48 kHz, mono.
- A tabela da mandíbula no gerador confere com o clipe `roar` do GLB v11 (61 quadros-chave, diferença < 0,06°); a
  duração do clipe é igual a `AJUSTE.rugido.dur` (2,0 s), e `visual-monstro.js` toca `roar` no estado `rugindo`.
- Regeneração em pasta temporária: WAV e OGG com SHA-256 idênticos aos publicados.
- **Escuta:** quem gerou avaliou o som por espectrograma, envelope e medições, não por audição. A aprovação depende
  da escuta do diretor.

## Status e limitações

- Validação técnica aprovada; aprovação artística pendente.
- Não integrado. O Hunter Lab (`labs/hunters/src/apresentacao-combate.js`) ainda não toca arquivos de áudio; usar
  este som no evento `monstro_rugido` exige integração e validação próprias.
- É um som sintético: soa como criatura original, mas sem a riqueza de uma gravação real processada.
- Mono, com reverberação curta embutida; espacialização e atenuação por distância ficam por conta do motor.
- Uma única tomada: repetições idênticas podem ser percebidas em caçadas longas.
- Feito para o clipe `roar` de 2,0 s da v11 (o mesmo da v08 e da v10). Se o clipe mudar, regenerar com a nova
  tabela da mandíbula.
