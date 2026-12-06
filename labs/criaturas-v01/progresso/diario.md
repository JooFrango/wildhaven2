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
