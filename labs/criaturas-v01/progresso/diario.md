# Diário · Laboratório de Criaturas v01

Pedido: `C:\Users\jfran\Documents\Codex\2026-12-05\files-pasted-by-the-user-f8\outputs\claude-criaturas.txt` (2026-12-05).
Escopo: biologia, ecologia, animação, combate, aparência e áudio de todas as criaturas, em laboratório independente.
A revisão artística do responsável acontece só no fim.

## Esforço por fase

- **Planejamento:** pedido em Opus 5.5 Extra. Pelo app (`get_session`), a sessão estava em **high (Alto)** quando o plano foi feito, então o plano saiu em Alto. A sessão não muda o próprio esforço por fase sem o responsável pedir.
- **Execução:** em Opus 5.5 Alto, como pedido, a partir de 2026-12-05.

## Plano (resumo aprovado: "execute integralmente o plano")

| fase | entrega | validação |
|---|---|---|
| F0 | inventário canônico, versão de mapa com SHA, máquina, skins acordadas | contagens batem com a auditoria; cada ID classificado |
| F1 | `biologia/<id>.json` por espécie: habitat, dieta, água, sentidos, abrigo, rotina, sociabilidade, clima, relações, sinais e rastros | esquema testado; cada dado com fonte (ficha ou "proposto") |
| F2 | repertório por espécie, de 20 a 30 clipes principais, mais ataques para combatentes | nenhum clipe novo é cópia, mudança de velocidade ou skin (comparação de curvas) |
| F3 | rig das espécies estáticas, em cópias | pesos somam 1; todos os vértices influenciados |
| F4 | sintetizador de movimento por anatomia e GLBs novos versionados | deslize do pé, pé firme no contato, emenda do loop, transições e interrupções, determinismo por SHA |
| F5 | encontros por contexto (Hunter, presa, território, outro carnívoro) e crate Rust do laboratório | `cargo test` e navegador: acerto, erro, interrupção |
| F6 | skins acordadas, arranhões que acompanham a pele, sangue estilizado com pool, LOD e descarte | custo com e sem efeitos; heap estável |
| F7 | sons das novas ações | sem impacto falso, sem duplicação, nada depois de interrupção; medidas de nível e sincronismo |
| F8 | testes nos mapas reais (recortes), biomas coerentes, multidões, encontros simultâneos | "testado" só no mapa identificado pelo SHA |
| F9 | desempenho antes e depois com as mesmas câmeras | relatório com JSON bruto |
| F10 | matriz, vídeos com áudio em câmera normal e lenta, fontes, publicação verificada e PR sem merge | SHA remoto conferido antes de anunciar |

Regras:
- Branch `feat/criaturas-completo-v01` (base 270b181 = laboratório de áudio, PR #12), worktree `C:\Users\jfran\wildhaven-criaturas-v01` com sparse-checkout.
- Nada muda nos originais aprovados, no checkout crítico, no `main` local (que está quebrado), na sessão de mapas nem no servidor de produção.
- Teto de cerca de 3 GB de disco.

## F0 · Auditoria (2026-12-05)

**Repositório e trabalho concorrente.**

| caminho | branch | papel | regra |
|---|---|---|---|
| `wildhaven2` | `main` | 4.778 deleções em stage de outro fluxo | não tocar |
| `wildhaven-critical-v0421` | `fix/v04-2-1-critical-stability` | checkout crítico | só leitura |
| `wildhaven-audio-lab` | `feat/audio-criaturas-lab-v01` | PR #12, base deste laboratório | |
| `wildhaven2-hunters-v01` | `feat/hunter-customization-v02` | concorrente | não tocar |
| `wildhaven-cacada` | `feat/cacada-rastros-ram` | concorrente | não tocar |

**Mapas** (`manifest/mapas.json`, gerado por `ferramentas/mapas.mjs`):
- Origem: sessão "mapas", pasta `C:\Users\jfran\wildhaven-continente-novo`, local e não publicada.
- Cena testável "depois-R1": 11 GLBs em `setores/`.
- Originais "New Word": 9 GLBs.
- A V2 não tem terreno aprovado e **não é usada**.
- Os GLBs de mapa não são copiados para o repositório.

**Máquina:**
- Intel Core i7-1165G7 a 2,8 GHz, GPU integrada Intel Iris Xe (driver 31.0.101.5333), 19,7 GB de RAM.
- Windows 11 Home, tela de 1920 px a 60 Hz.
- Rust 1.100 (só o target MSVC, sem wasm32), Node 24.21, Blender 5.3. Não há Python.

**Disco:** só o C:, com 9,2 GB livres depois do checkout. Disputa com a sessão de mapas, que pede 12 GB.

**Inventário canônico** (`manifest/inventario.json`, gerado por `ferramentas/inventario.mjs`): **60 espécies**.

| origem | qtd |
|---|---:|
| Build Real v04-2 (catálogo) | 34 |
| laboratório IA v4 (brotarro, cipria, tumbira, velufim) | 4 |
| GLB animado fora do catálogo | 10 |
| lote detritívoros (cascarrumo, dunebrio, nivelio) | 3 |
| só blockout estático | 9 |

- Rigs: 37 com skin, 14 de nós rígidos (sem skin, partes animadas por nó) e 9 sem rig.
- Clipes existentes nas versões canônicas: 890.
- 34 espécies estão abaixo de 20 clipes.
- Fora da contagem, com motivo no manifesto: 4 pilotos v03 (garruva, mastelio, raizauro e torvardo, que são referências de forma da mesma espécie) e o lote `temperate-wildlife-pair-v01` (cópias de carniroca e tufrilo).

**Skins acordadas** (correção do plano: o Varrisco **não** tem variantes; o `"skins": 1` da ficha é o rig):

| espécie | variantes | fonte |
|---|---|---|
| Nharuk | temperado/planícies, tropical | `creatures/species/nharuk.md` §2 |
| Silvarano | temperado, tropical | `silvarano.md` §3 (mesma malha e mesmo rig) |
| Cavoru | floresta, planícies | `cavoru.md` e GLBs |
| Rocantraz | deserto, floresta | `rocantraz-v04.json` `variants` e GLBs |
| Escarvão | cobre, oliva, rubro | `escarvao/v02/README.md` (uma malha, uma textura por variante) |

Dodarro (montaria/selvagem) e Wyvern (macho/fêmea, montaria/selvagem) são variantes de **modelo**, com blockouts diferentes. O laboratório rigga a versão selvagem (para o Wyvern, o macho selvagem) e lista as outras como pendentes.

**Servidor Rust** (`game/build-real-v04-2/server/crates/wh-core`):
- `combat::strike` tem alcance de 2,6 m e cooldown de 1,2 s, com resultado `Hit`, `Killed`, `OutOfRange` ou `NotReady`.
- `AttackRequest` e `PreyAttack` só carregam o dano.
- Não existem antecipação, janela, erro, esquiva ou interrupção. O laboratório resolve essas fases num crate próprio, que lê o `wh-core` por `path` sem editá-lo.

### Decisões da F0
1. Versão-base de cada espécie: catálogo da Build Real, depois laboratório IA v4, depois o GLB animado com mais clipes (no empate, o que tem mais LODs e a versão mais nova), depois o blockout selvagem mais novo.
2. Os GLBs novos acrescentam clipes por cima dos originais copiados byte a byte. Os clipes antigos ficam intactos e o arquivo novo ganha nome versionado (`lab-v01`).

### Correção da F0: versões reprovadas
- **Brejáveo**: forma v01 e rig v02 foram rejeitados visualmente pelo diretor (`brejaveo/v03/README.md`). A base passa a ser o blockout `v03`, que não tem rig.
- **Sirocauro**: a v04 foi reprovada e o README pede "não reutilizar animação da v04 sem novo skinning" (`sirocauro/v05/README.md`). A base passa a ser o blockout `v05`.
- Com isso ficam 11 espécies estáticas para riggar: branquelope, brejaveo, casquim, clavascarnio, dodarro, gelfaro, nevisco, quedravo, sirocauro, tufrino e wyvern_montanha.
- As 60 espécies se dividem em 35 com skin, 14 de nós rígidos e 11 sem rig.

## F1 · Biologia (2026-12-05)
- Ferramentas: `ferramentas/biologia.mjs` e `biologia/propostas.mjs`. Saída: `biologia/<id>.json` e `biologia/BIOLOGIA.md`.
- Fontes cruzadas: fichas `creatures/species`, catálogo da Build Real, configs de ecologia da IA v4 (18 espécies), inventário de migração e READMEs dos assets.
- Ao todo são 660 campos (60 espécies × 11 dimensões). **442 deles (67%) são propostos**, sem fonte, e ficam marcados assim. O restante cita o arquivo de onde veio.
- O dossiê também registra, por espécie, a reação a cada um dos quatro contextos de encontro, a classe de anatomia do sintetizador e as armas naturais.
- Validação: `test/biologia.test.mjs` passou. Ele confere 60 dossiês completos, que cada fonte citada existe e que nenhuma presa herbívora tem comportamento de caça.

## F2 · Núcleo de movimento e clipes (2026-12-05/06)
- Pipeline: `movimento/rig.mjs` detecta os papéis dos ossos. `sintese.mjs` cuida da IK com saturação suave acima de 0,96 do alcance. `passada.mjs` simula a passada com aquecimento para clipes que começam em movimento. `executor.mjs` faz as passadas e métricas, com fps por espécie de 30 a 60, conforme a perna mais rápida. `repertorio.mjs` define os clipes e os encontros. `ferramentas/sintetizar.mjs` valida e grava GLB + manifesto.
- **Validação técnica por clipe:**
  - limites: deriva 0,03, erro 0,04, penetração 0,03, emenda 0,1, salto 0,35 (rígidos 0,08/0,15);
  - distinção: menos de 0,015 rad = "quase cópia", não conta;
  - falhas marcadas no manifesto e em `extras.lab.problemas`, nunca escondidas.
- **Correções que mudaram o resultado:**
  - loop com a última pose apontando para o mesmo objeto da primeira (compensação dupla no quadro 0): andar de 29 para 40 ok, corrida de 17 para 40;
  - falta de aquecimento em tropeço/arrancar: de 25 para 35 ok;
  - pitch descontrolado: limite de ±0,3;
  - fps por espécie: viradas de pé do velufim.
- **Verificação:** `ferramentas/verificar.mjs` relê o GLB contra os quadros (rot ≤ 0,0016 rad, pos ≤ 0,0005). Determinismo: mesmo SHA em dois processos (torvardo, escarvão).

## F3 · Rig das 11 estáticas (2026-12-06)
- `rig-estaticas/rigar.mjs` + `config.json`, por um subagente (um por vez, pedido do responsável). Esqueleto por marcos da espécie, pesos por distância aos segmentos e autoverificação de pose de repouso (pior erro 3,8e-7).
- Avisos para a arte:
  - **gelfaro:** os membros traseiros não tocam o chão no blockout, então foi animado como bípede;
  - **sirocauro:** joelho adiantado para dar alcance à investida;
  - **quedravo:** a nomeação `legs_R`/`flight_R` está espelhada.
- O quedravo tinha `mergulho_aereo` garras/agarrar idênticos. O agarrar agora ergue a presa (no erro, tateia).

## F5 · Encontros (2026-12-06)
- **Matriz:** `ferramentas/matriz.mjs` gera 240 linhas (60 × 4 contextos) com 116 ataques. Alcance e investida são medidos no clipe.
- **Crate:** `encontros-rs` (wh-core por `path`, sem edição) não foi compilado: falta `link.exe` e Windows SDK.
- **Espelho JS:** `encontros/resolver.mjs`, com 505/505 cenários (Acerto 116, Erro 116, Esquiva 116, Fuga 116, Interrompido 41).
- Contrato e pendências em `encontros/INTEGRACAO-SERVIDOR.md`.

## F7 · Som (2026-12-06)
- **Síntese:** `som/sintetizar.mjs` reaproveita o sintetizador do lab de áudio (exportado, com `main` protegido) e gera as vozes que faltavam e os sons novos: chifres, descarga, gás, língua, tamborilar e rasgar.
- **Marcadores:** `som/especies/<id>.json` deriva os marcadores dos eventos do clipe. Contato vira impacto da arma (`contato: true`, só toca com acerto). Pulsos do ritual levam `pulso: true`. Golpe vazio só faz estalo de mordida/bico/pinça.
- **Checagens instrumentais** em `som/RELATORIO.json`: nenhum impacto em clipe de erro, todo ataque com contato, eventos fora do clipe descartados e relatados (10 passos no fim de tropeço/arrancar/fuga).
- **Bug corrigido no `EQUIV`:** `comer` casava `eat` dentro de "thr*eat*en", "br*eat*hing" e "d*eat*h". 8 espécies usavam ameaça/respiração/morte como "comer". Agora o padrão é ancorado, e essas espécies ganham `lab_comer` sintetizado.

## F6/F8/F9 · Cena nos mapas R1, efeitos, áudio e desempenho (2026-12-06)
- **Mapas:** `ferramentas/servir.mjs` serve os mapas da sessão "mapas" só para leitura e só os arquivos de `manifest/mapas.json`. A cena confere o SHA-256 no navegador antes de usar: os 11 R1 conferem.
- **Setores testados:** 10, todos com espécies. A caverna ficou de fora: nenhuma espécie tem a caverna como bioma na biologia.
- **Cena (`cena/`):**
  - grade de altura das malhas `Terreno_*`;
  - multidão por bioma e encontros simultâneos pelo `resolver.mjs`, em fila de cobertura: todos os ataques do setor, com acerto na 1ª volta e os outros resultados em seguida;
  - marcas de garra calculadas na pose de ligação do vértice, por isso seguem a pele animada;
  - sangue instanciado (384 gotas) com poças que se juntam (96, em anel);
  - LOD por distância e corte de animação fora do frustum;
  - pool de instâncias;
  - MotorAudio do lab de áudio.
- **Otimização medida (`cena/fundir.js`):** funde as malhas de cada espécie no carregamento, uma SkinnedMesh por material. Partes rígidas viram pele com peso 1, e materiais simples ficam com a cor assada no vértice. Resultado: 28 malhas por criatura em média, até 144, passam para 1–2.
  - `cena/teste-fusao.html`: 138 GLBs, desvio ≤ 3e-8 da diagonal.
  - Achado de bug: malha não-osso com filhos (pescoço → cabeça do cromatil) levava a subárvore junto.
- **Medição:** Chrome sem cabeça via CDP (`ferramentas/medir-cena.mjs`, `bench.mjs`). O painel do app, oculto, estrangula o rAF para cerca de 12 Hz, então não serve para medir. Máquina: Intel Iris Xe, 8 núcleos lógicos, 16 GB.
- **Bugs achados pela instrumentação e corrigidos:**
  - contato de bico pedia `impacto_bicada`, ausente no kit, e o motor calava sem avisar. O som ganhou o alias e uma checagem "id existe no kit";
  - `boneTexture` sem reuso: entrou o pool;
  - o procurador do Hunter criava geometria a cada encontro;
  - sangue e contato caíam em quadros diferentes: a ordem de atualização foi corrigida;
  - `comer` casava `eat` em threaten/breathing/death.
- **Resultados** em `desempenho/RELATORIO.md`. Na savana, antes × depois (3 repetições, mesmas câmeras): de 1007 para 52 draw calls com a fusão, 60 fps estáveis. Encontros e som: 0 contatos sem motivo, 0 duplicados, 0 impactos falsos, 0 sons após interrupção, sangue e som no mesmo quadro em 143/143.
- **Vídeos:** `videos/<setor>-normal|lento.webm` (savana, deserto, temperada), 40 s, VP9 + Opus, com resultados alternados. O WebM do MediaRecorder não grava a duração no cabeçalho.

## F10 · Publicação (2026-12-06)
- Síntese final em `assets/models/creatures/<pasta>/lab-v01/`: 60 espécies, 138 GLBs, mínimo de 20 clipes funcionais (cascarrumo), média 34,6. Inclui manifesto e README por pasta.
- A pasta segue a que o projeto já usa (`arraia-de-areia`, `lagarto-papagaio`, `pica-termita`, `wyvern-montanha`). Os detritívoros saem da pasta de grupo para pastas próprias.
- Matriz por espécie em `MATRIZ-ESPECIES.md`: 60 em mapa R1; as 51 que atacam rodaram todos os seus contextos em cena; áudio conferido em 1669/1669 encontros.
