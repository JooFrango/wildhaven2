# Laboratório de áudio das criaturas (v01)

Visualizador de teste **independente** para produzir e validar o som das animações da fauna do Wildhaven.
Escolha **animal → animação → ▶ tocar com som**, repita o clipe e confira passadas, vozes e golpes na linha do tempo.

- Os GLBs são **só lidos**. Nenhum modelo foi reexportado ou modificado.
- Áudio e marcadores de sincronização ficam **fora dos GLBs**, em `kit/` e `manifest/`.
- **Não toca** o cliente jogável, o servidor Rust, a IA nem os arquivos de build. A integração ao jogo depende de aprovação futura.

## Abrir

Na raiz do repositório:

```powershell
node labs/audio-criaturas/tools/servir.mjs
```

Depois abra <http://127.0.0.1:8090/labs/audio-criaturas/>. O navegador exige um clique antes de liberar o áudio.

- `?especie=torvalho&clipe=walk` abre direto num clipe.
- `?demo=1` roda a demonstração roteirizada. `?demo=1&gravar=1` também grava um WebM com som em `demo/`.

O Three.js vem do jsDelivr pelo importmap, no mesmo padrão dos visualizadores de `assets/models/creatures/*/viewer/`.

## O que o visualizador faz

| controle | para que serve |
|---|---|
| Animal / LOD / Animação | 34 espécies da Build Real e 4 só do laboratório; cada clipe mostra a classe e o nº de marcadores |
| Repetir clipe, Do início, Velocidade | conferir a emenda do loop e o sincronismo de 0,25× a 2× |
| Interromper agora com… | cross-fade no meio do clipe; os marcadores restantes do clipe interrompido não tocam |
| Som de contato: acerto / erro / alternar | o movimento (sopro, mandíbula) toca sempre; o impacto só toca com acerto confirmado |
| Solo | troca a camada compartilhada da passada: terra, areia, vegetação ou água |
| Manada + Câmera vai e volta | várias instâncias fora de fase, troca de LOD por distância (28/75 m, como a Build Real), limite de vozes |
| Descarregar tudo | remove as instâncias e libera os buffers de áudio (contador em "Motor") |
| Gravar demo | WebM (vídeo + áudio do motor) salvo em `demo/` pelo servidor local |

## Como os marcadores são feitos

`tools/analisar-clipes.mjs` lê cada GLB (leitor glTF próprio, sem dependências), avalia a animação a 60 Hz e marca:

- **passada**: o pé (folha do rig mais baixa em repouso) desce abaixo de 25% da amplitude. Ele só rearma acima de 60%, para não contar duas vezes;
- **asa**: a ponta da asa cruza o meio do curso descendo;
- **voz**: a mandíbula passa de 50% da abertura máxima. Sem mandíbula móvel, a voz entra em 10% do clipe;
- **golpe**: o *sopro* sai no início do pico de velocidade do efetor (mandíbula, garra, cauda, pinça). O *impacto* (`contato: true`) sai no fim do golpe ou no fechamento da mandíbula;
- **queda/morte**: o ponto mais baixo do corpo.

Os tempos ficam em `[0, dur)`. O último quadro de um loop é o mesmo instante do primeiro, então a emenda nunca duplica.
No disparo (`src/marcadores.js`), o intervalo é semiaberto e acompanha velocidade, pausa, repetição, interrupção e troca de LOD.
Os testes ficam em `test/marcadores.test.mjs`.

O analisador detectou: LODs com os mesmos clipes em todas as espécies (o áudio é compartilhado entre LODs),
e rigs do laboratório com eixo Z para cima. Onde a animação não ergue as pernas, o clipe fica sem passada e com
nota "revisar animação". Isso fica visível em [COBERTURA.md](COBERTURA.md).

## Identidade sonora

`manifest/perfis.json` define, por espécie, o tipo de pé (casco, pata, garra, ave, quitina, nenhum) e o preset de voz.
A escolha vem da ficha, da massa e dos clipes. A massa do catálogo dá:

- **altura** das camadas compartilhadas: `taxa = (70 kg / massa)^(1/6)`, limitada a 0,4–1,8;
- **peso**: ganho e alcance das passadas, quedas e impactos.

Assim um Arumbar de 3,5 t e um Tufrilo de 4 kg usam o mesmo kit de passadas e soam diferentes.
Cada voz é sintetizada para a espécie, com altura ajustada pela massa relativa ao porte nominal do preset.

Níveis (RMS do arquivo; o motor ainda aplica distância de referência e máximo por grupo):

| grupo | RMS | referência → máximo (m) |
|---|---:|---|
| passada | −27 dBFS | 1,5 → 25 (× peso) |
| camada de solo | −31 dBFS | 1,5 → 20 |
| foley (comer, cavar, farejar…) | −28 dBFS | 1 → 15 |
| impacto | −18 dBFS | 3 → 50 |
| chamado | −18 dBFS | 5 → 150 |
| rugido | até −12 dBFS | 12 → 350 |

## Desempenho e regras da caçada

- Marcadores guardados **uma vez por espécie e clipe**, no manifesto. As instâncias só guardam o tempo anterior (`Rastreador`).
- **Carga por proximidade**: a primeira instância a menos de 160 m retém os buffers da espécie; a última a sair os libera.
- **Limite de vozes**: 24 no total, 8 por espécie, 4 passadas por espécie. A de menor prioridade (ganho/distância) é roubada.
- **Servidor e IA**: a audição da IA na Build Real é calculada no servidor Rust por dados da ficha
  (`audicao_m`, gritos de armadilha em `creature.rs`), sem depender de som no cliente.
  Este laboratório é cosmético e não emite nada para a IA: a percepção do Hunter funciona com o jogo no mudo,
  e um efeito sonoro não revela a criatura.
- **Na integração futura**: o impacto deve ouvir um evento de acerto **confirmado pelo servidor**.
  Hoje o cliente só recebe `events` de `kind: "combate"` em texto livre. Um campo estruturado no evento existente resolve.

## Arquivos

```
index.html, src/          visualizador (app.js), motor de áudio (audio.js), disparo de marcadores (marcadores.js)
manifest/perfis.json      identidade sonora (escrito à mão)
manifest/especies/*.json  classe e marcadores de cada clipe (gerado)
manifest/kit.json         arquivos, SHA-256, níveis e distâncias (gerado)
manifest/indice.json      resumo por espécie (gerado)
kit/                      301 WAV (16-bit, mono, 22,05 kHz): compartilhado/ e especies/<id>/
tools/                    analisar-clipes.mjs, sintetizar.mjs, cobertura.mjs, servir.mjs, gltf.mjs
test/                     node --test labs/audio-criaturas/test/marcadores.test.mjs
demo/                     demonstração gravada com som (WebM)
COBERTURA.md              tabela por espécie, variante, modelo, clipe e integração
LICENCA-AUDIO.md          origem (síntese original) e licença CC0 do kit
```

Para regenerar tudo (determinístico):

```powershell
node labs/audio-criaturas/tools/analisar-clipes.mjs
node labs/audio-criaturas/tools/sintetizar.mjs
node labs/audio-criaturas/tools/cobertura.mjs
node --test labs/audio-criaturas/test/marcadores.test.mjs
```

## Pendências conhecidas

- Os sons são **sintéticos e provisórios**. As vozes soam estilizadas. Substituir por gravações é só trocar o arquivo e a entrada em `kit.json`.
- WAV em vez de OGG porque não havia codificador na máquina. Converter quando o kit for para o cliente.
- Marcadores automáticos: confira no visualizador os clipes com nota, as aves e as espécies de nós rígidos (sem skin).
- 12 criaturas animadas fora do catálogo e do laboratório ficaram de fora (lista em COBERTURA.md).
