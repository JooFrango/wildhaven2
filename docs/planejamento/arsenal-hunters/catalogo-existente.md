# Catálogo do que já existe: armas, empunhadura, rodeio e longa distância

Levantamento feito em 2026-12-03, lendo os arquivos reais.

| Fonte inspecionada | Versão |
|---|---|
| `main` | `d29079c` |
| Build Real V04.2, branch publicada (`feat/build-real-v04-2-segunda-varredura`) | `da5b124` |
| `fix/v04-2-1-critical-stability` | `27d3f12` |

As duas branches do V04.2 têm o **mesmo código de combate, armas e dados de gameplay**. Diferem só em espera de terreno, métricas e gravação. **O Build Real V04.2 não está na `main`.** Os caminhos `game/build-real-v04-2/…` abaixo valem para essas branches.

Caminhos abreviados neste catálogo: `wh-core/…` e `wh-server/…` ficam em `game/build-real-v04-2/server/crates/`; `client/…` fica em `game/build-real-v04-2/client/`.

## Resumo

1. **Não existe nenhum modelo 3D de arma separado** no repositório. `docs/migracao/INVENTARIO-ARMAS.md` (gerado em 2026-11-26) chega à mesma conclusão: zero GLBs de arma.
2. A única arma com geometria é a **espada de uma mão PvP12**, com 60 triângulos e **embutida no GLB do Hunter**. O cliente V04.2 a mostra o tempo todo, inclusive caminhando e sentado na carroça.
3. O servidor V04.2 só usa **"espada"**: todos os Hunters do JSON provisório levam `"arma": "espada"`.
4. O **rodeio** existe no código como aproximação agachada pelas costas, seguida de golpe de espada a 2,6 m. **Não há salto nem montaria.**
5. A categoria **"arma de longa distância" não está definida** em nenhum documento, dado ou código. As opções estão em [decisões pendentes](decisoes-pendentes.md#d1--funcionamento-da-arma-de-longa-distância).

## 1. Armas e equipamento existentes

| Item | Caminho | Versão / estado | O que é de fato |
|---|---|---|---|
| Espada PvP12 (uma mão) | `labs/hunters/assets/hunter-pve-v01/hunter_pve_v01.glb`, nó `PvP12_OneHanded_Sword` filho de `WeaponSocket_Right_PvP12` (filho de `RightHand`) | Manifesto `pve-v01-lote1-espada`, `status: pending-director-approval`, sha256 `9c94bcdb…5e09`, 2.410.876 bytes. O servidor V04.2 entrega este arquivo em `/glb/hunter.glb` (`wh-server/src/config.rs`, `WH_HUNTER_GLB`) | 5 malhas, 60 triângulos (`swordTriangles: 60`). Empunhadura de −0,135 a 0,115 m, guarda ±0,085 m, lâmina até 0,93 m em +Z. **Medido nesta etapa.** |
| Armas do laboratório | `labs/hunters/config/equipamento.json` | "Conjunto reduzido de teste" | `maos`, `lanca` (2,1 m), `espada` (1,05 m), `montante` (duas mãos, 1,7 m), `escudo` (no antebraço esquerdo), armaduras `leve` e `pesada`. Os visuais são **marcadores de depuração**. O próprio arquivo diz: "Nenhum equipamento tem modelo 3D oficial". |
| Armas do Build Real V04.2 (dados) | `game/build-real-v04-2/data/gameplay-provisorio-v04.json` → `combate.armas` | Todas `provisorio: true`. O arquivo inteiro se declara "nenhum número é regra aprovada" | `espada` (ataque 6, bônus 0,5), `lanca` (5; 0,45; `alcanceM` 2,6), `espadao` (8,5; 0,6; `alcanceM` 2,2). Nota do arquivo: "lança e espadão: PROVISÓRIOS … ataque/bonus sem aprovação". |
| Arma no servidor Rust | `game/build-real-v04-2/server/crates/wh-core/src/`: `data.rs` (`struct Arma`), `combat.rs` (`strike`), `game.rs` (`hunter_strike`) | V04.2 | `Arma` só tem `ataque` e `bonus_por_nivel`: **`alcanceM` é ignorado**. `strike` usa alcance fixo de 2,6 m e recarga de 1,2 s, regra portada de `game/alpha01/src/combat/combat.ts`. Dano = 3 + força × 0,65 + ataque da arma. O Hunter guarda a arma como `arma: String` (`hunter.rs`). |
| Troca de arma pelo jogador | Servidor: `Order::Equipar { hunter, arma }` em `wh-core/src/game.rs`. Cliente: painel "Equipamento" em `client/src/ui.ts`, com ícones `espada`, `lanca` e `espadao` em `client/src/icons.ts` | V04.2 | O jogador escolhe a arma de cada Hunter **só na vila** (ou descansando). O servidor recusa arma fora de `combate.armas` e cria a habilidade da arma no nível 1. É o ponto de partida natural para "o jogador prepara a expedição". |
| Oficina do Hunter: armas | `assets/hunters/hunter-workshop/weapons/README.md` | Só o README | "Futuro catálogo". Regras da oficina para acessórios rígidos: seguem `RightHand`/`LeftHand`/`Head`, declaram `slot` e `conflicts`, teto provisório de 3.500 vértices para o avatar equipado. |
| Oficina do Hunter: animações | `assets/hunters/hunter-workshop/animations/README.md` | Só o README | "O Hunter original não inclui animação de ataque". Os ataques estão no PvE v01, nos labs. |
| Rig v13 | `labs/hunters/assets/hunter-rig-v13/`, `labs/hunters/docs/RIG-V13-E0.md` | "validação técnica feita; aprovação de forma e de rig pendente". Nenhum clipe de jogo | 42 juntas. **`WeaponSocket_R`, `WeaponSocket_L` e `Sheath_Back`** com "posição provisória". IK e `CTRL_weapon` (duas mãos) existem só no `.blend`. |
| Armadura de referência | `assets/hunters/hunter-workshop/armor/concepts/torvardo-v01/` | "CONCEITO / AGUARDANDO APROVAÇÃO ARTÍSTICA". Ilustração 2D, não GLB | Set Torvardo: capacete com chifres, ombreiras largas com gola de crina, cinturão, coxas, grevas. Usado aqui para prever conflitos com armas. |
| Lança | Clipes `spear_*` (17) e entrada `lanca` nos dados | Provisória | **Não está entre as seis categorias oficiais.** Ver decisão [D2](decisoes-pendentes.md#d2--destino-da-lança-legada). |

## 2. Animações do Hunter que o jogo carrega

O GLB `hunter_pve_v01.glb` tem **105 clipes**, contados nesta etapa:

| Família | Qtd. | Clipes | Serve para |
|---|---|---|---|
| Locomoção | 5 | `Running`, `Walking`, `hunter_walk`, `hunter_jog`, `hunter_run` | Todas as categorias, com a arma guardada |
| Combate genérico | 19 | `combat_guard`, `combat_step_*` (4), `combat_turn_*` (2), `combat_block`, `combat_dodge`, `combat_hit`, `_light`, `_heavy`, `combat_stagger`, `combat_knockdown`, `combat_get_up`, `combat_death`, `combat_surrender`, `combat_recover`, `combat_guard_recoil` | Todas |
| Espada PvE | 12 | `pve1_b_sword_guard`, `_step_*` (4), `pve1_a_sword_run`, `pve1_b_sword_block`, `_dodge_left/right`, `pve1_c_sword_light/heavy`, `pve1_b_sword_recover` | Espada e escudo. **É o que o cliente V04.2 toca em combate.** |
| Espada PvP | 10 | `pvp12_guard`, cortes horizontal, reverso, diagonal, estocada, bloqueio, passos | Espada e escudo |
| Espada (família antiga) | 14 | `sword_light`, `follow`, `finish`, `heavy`, cada um com `_high` e `_low`, mais `guard_sword` e `recover_sword` | Espada e escudo |
| Espada grande | 14 | `greatsword_*` com `_high` e `_low`, `guard_greatsword`, `recover_greatsword` | Espadão e, com novo tempo, katana |
| Lança | 17 | `spear_*`, `guard_spear`, `recover_spear` | Nenhuma das seis categorias |
| Desarmado | 14 | `unarmed_*`, `guard_unarmed`, `recover_unarmed` | Base para recarga e manuseio |

**Não existe nenhum clipe** de arco, besta, canhão, katana própria, escudo próprio, sacar, guardar, rodeio montado ou tiro.

As poses `agachar`, `sentar` e `descansar` do cliente são **poses provisórias** geradas por código em `game/build-real-v04-2/client/src/actors.ts` (deltas de rotação sobre o repouso). A pose `sentar` ergue o braço direito do Hunter, como se vê nas pranchas. Isso vem da pose atual, não desta proposta.

## 3. Que espada e que empunhadura o rodeio suporta hoje

**Documentação.**
- `build real/08-estrategias-emboscada-armadilhas.md`, estratégia A, CONFIRMADA: saltar sobre a criatura, ficar montado em combate estilo rodeio e "causa dano **com a espada**".
- Ficam pendentes no mesmo documento: "Quais espadas e equipamentos permitem atacar montado?" e "Quais classes de tamanho e formas anatômicas aceitam rodeio?".
- `build real/05-roadmap-aceitacao.md`, item 10, também pendente: "anatomias e armas adequadas ao rodeio montado".
- `build real/11-habilidades-hunters.md` confirma Rodeio como habilidade: "executar ataques montados respeitando anatomia e arma real".

**Servidor V04.2** (`wh-core/src/game.rs`, linhas da branch publicada):
- `maybe_engage` (l. 864) escolhe entre "armadilha + grito" (predador + conhecimento/armadilhas suficientes) e "aproximação agachada e rodeio" / "aproximação e rodeio **com espada**". O texto fixo diz espada para qualquer arma.
- Na aproximação (l. 1318–1353), o Hunter agacha conforme o conhecimento da espécie e contorna até `rodeioDistanciaM` (5 m) atrás da criatura, no ponto cego. A menos de 10 m vai direto e agachado. A `distanciaAtaqueRodeioM` (2,4 m, ou no mínimo 3 m) entra em `Combatendo` e pratica a habilidade "rodeio".
- A ≤ 2,6 m chama `hunter_strike` (l. 961), que lê `combate.armas[h.arma]`, aplica a regra da Alpha e grava `anim = golpe_leve | golpe_pesado` para o cliente.
- Ao subir de nível, o evento diz "**espada** subiu para N … animação pendente", texto fixo qualquer que seja a arma.
- **Conclusão:** o "rodeio" atual é um **ataque pelas costas a pé**. Não há salto, montaria, equilíbrio nem queda.

**Cliente V04.2** (`client/src/actors.ts`):
- Gestos fixos: `golpe_leve → pve1_c_sword_light`, `golpe_pesado → pve1_c_sword_heavy`, `desvio_1 → pve1_b_sword_dodge_left`, `desvio_5 → pve1_b_sword_dodge_right`. Base de combate: `pve1_b_sword_guard`.
- O cliente recebe o campo `arma` (`client/src/contracts.ts`) e o mostra na interface (ícone e nível), mas **não troca modelo nem clipe por arma**: lança e espadão tocam os mesmos clipes de espada.

**Empunhadura suportada.**
- **Uma mão, mão direita**, socket `WeaponSocket_Right_PvP12`.
- O cabo atravessa a palma em diagonal (cerca de 75°, conforme os registros de PvP do laboratório).
- Não há mão esquerda no cabo, escudo, nem socket de costas ou de quadril no GLB do jogo.

**Na prática**, só a espada de uma mão é compatível com o rodeio de hoje, e ela cabe na Guarda-Torva sem alterar o servidor.

## 4. Arma de longa distância

- Nenhum documento do Build Real, de gameplay ou dos laboratórios define essa categoria.
- `build real/11-habilidades-hunters.md` só usa "arco" como exemplo de que cada arma tem proficiência própria.
- Não há entrada de dados, código, clipe, conceito ou modelo para arco, besta, arma de fogo ou outra arma de projétil.
- O servidor não tem projéteis: `strike` é estritamente corpo a corpo, a 2,6 m.

As opções para decisão estão em [D1](decisoes-pendentes.md#d1--funcionamento-da-arma-de-longa-distância). A Ficha 05 desenvolve a opção recomendada (besta pesada) sem tirar da categoria o nome "Arma de longa distância".

## 5. Criaturas de origem escolhidas

Critério: a criatura tem conceito aprovado ou referência de forma indicada pelo diretor, está no Build Real V04.2 com item caçável confirmado (provisório) e tem uma parte anatômica que forma a peça funcional da arma.

| Ficha | Criatura | Modelo no Build Real V04.2 | Referência de forma usada | Estado | Item confirmado (provisório) |
|---|---|---|---|---|---|
| 01 | Raizauro | `raizauro-savanna-animated-v02-LOD0.glb` | piloto v03 (render real) e v02 | `approvedConcept: true`, modelo em revisão artística | Pele de Raizauro |
| 02 | Varrisco | `assets/models/creatures/varrisco/v11/varrisco-animated-v11-LOD0.glb` | arte conceitual de referência | `asset_in_review_not_integrated` | Pele de Varrisco |
| 03 | Torvardo | `torvardo-savanna-animated-v02-LOD0.glb` | piloto v03, referência principal (`AGENTS.md`) | `approvedConcept: true`, modelo em revisão artística | Pele de Torvardo |
| 04 | Arraia-de-Areia (+ Folhisco) | `arraia-de-areia-v03-rig-animated-LOD0.glb` | v03 animado (render real) | Conceito e forma v01 aprovados (README v03) | Pele de Arraia-de-Areia, Penas de Folhisco |
| 05 | Escarvão | `escarvao_cobre_rig_anim_v02.glb` | v02 cobre (render real) | Conceito v01 aprovado (README v02) | Pele de Escarvão |
| 06 | Garruva | `garruva-savanna-animated-v02-LOD0.glb` | piloto v03 (exemplo do diretor) e v02 | `approvedConcept: true`, modelo em revisão artística | Pele de Garruva |

**Itens confirmados.** Em todo o JSON V04.2, cada espécie tem só **pele e carne**; o Folhisco tem penas. Nenhuma parte específica (placa, chifre, garra, crânio, cauda) é obtível hoje. Todos os drops dessas partes nas fichas são **propostas**, marcadas como tal.

## 6. Observações de continuidade

- O `AGENTS.md` manda ler `docs/prompts/README.md`, `CONTINUIDADE.md`, `MAPAS.md`, `referencias/estado-verificado.md` e `referencias/exemplos-criaturas-v03.md`. **Esses arquivos não existem na `main` em `d29079c`.** Só existem `docs/prompts/CRIATURAS.md` e `docs/prompts/prompt-mestre-criaturas.md`. As referências v03 (Torvardo, Mastélio, Garruva) foram lidas diretamente nas pastas `assets/models/creatures/*-v03-pilot/`.
- Nada nesta etapa altera mapa, modelos, servidor, cliente ou dados existentes. Só foram criados arquivos dentro de `docs/planejamento/arsenal-hunters/`.
