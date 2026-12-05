# Plano de animação e de integração com o servidor Rust

Este é um plano para aprovação. **Nada aqui foi implementado.** Servidor, cliente, dados, mapa e modelos existentes não foram alterados nesta etapa.

Toda estrutura de código abaixo é **proposta**. Todo número de gameplay é **PENDENTE**. As estimativas de memória são **cálculos de tamanho de tipo**, não medições.

## Parte 1 — Animação

### 1.1 O que já existe e pode ser reaproveitado

| Categoria | Clipes existentes no `hunter_pve_v01.glb` | Uso |
|---|---|---|
| Espada e escudo | 36 de espada: 12 `pve1_*`, 10 `pvp12_*`, 14 `sword_*` | **Prontos para a espada.** O cliente V04.2 já toca `pve1_b_sword_guard`, `pve1_c_sword_light` e `pve1_c_sword_heavy`. |
| Espada grande | 14 `greatsword_*` (`light`, `follow`, `finish`, `heavy` com `_high`/`_low`, guarda, recuperação) | Prontos, depois de medir a mão esquerda e criar o deslocamento de empunhadura (Ficha 01). |
| Katana | Nenhum próprio | Base de postura nos `greatsword_*`, com outro tempo. |
| Arco, longa distância, canhão | Nenhum | Só locomoção, desvio, impactos, queda e morte. |
| Todas | 5 de locomoção, 19 `combat_*`, poses provisórias `agachar`, `sentar` e `descansar` do cliente | Base comum. |

### 1.2 O que falta, por categoria

| Categoria | Clipes que faltam | Qtd. |
|---|---|---|
| Espada grande | Sacar e guardar (costas), locomoção com a arma guardada, aproximação agachada, golpe pesado em altura de flanco, puxada com a serra, soltar lâmina presa, bloqueio de duas mãos | 7 |
| Katana | Saque do quadril (com e sem corte), embainhar, cortes rápidos (leve, encadeado, finalização), corte de tendão, contra-ataque depois do desvio, guarda e passos próprios | 6 |
| Espada e escudo | Guarda com escudo, bloqueio de investida, golpe com escudo, escudo para as costas e de volta, andar com escudo | 5 |
| Rodeio (espada) | Saltar, segurar, equilibrar, golpear montado, cair | 5 |
| Arco | Sacar, pegar a flecha, encaixar, puxar e mirar (com altura), soltar, tiro agachado, recuar mirando, guardar | 8 |
| Longa distância (besta) | Sacar, mirar (com altura), disparar, rearmar com o estribo, mirar agachado, guardar | 6 |
| Canhão | Tirar das costas e apoiar, apontar, disparar, recarregar, recolher, andar carregando, abandonar a posição | 7 |
| **Total** | | **44** |

Clipes que podem ser compartilhados, se a direção de arte aceitar:
- **Sacar e guardar das costas**: espadão, escudo, arco, besta e canhão. Uma base com variações de altura e de mão.
- **Sacar e guardar do quadril**: espada e katana.
- **Mirar com variação de altura**: arco e besta. Pode ser feito com IK de braço e cabeça no cliente, em vez de vários clipes.

### 1.3 Pontos de fixação (sockets)

| Socket | Osso | Estado | Usado por |
|---|---|---|---|
| `WeaponSocket_Right_PvP12` | `RightHand` | **Existe no GLB do jogo** (PvE v01) | Espada, espadão, katana, corda do arco, punho da besta |
| `WeaponSocket_R`, `WeaponSocket_L` | Mãos | Só no rig v13, com "posição provisória" | Arco (mão esquerda) |
| `Sheath_Back` | Coluna | Só no rig v13, com "posição provisória" | Espadão, escudo, arco, besta, canhão guardados |
| `Sheath_Hip_L` | `Hips` | **Proposto** | Espada e katana guardadas |
| `Shield_ForeArm_L` | `LeftForeArm` | **Proposto** | Escudo em uso |
| `Quiver_Back_R` | `Spine02` | **Proposto** | Aljava do arco, virotes |
| Alvo de IK da mão esquerda | Arma | **Proposto** (não é socket do Hunter, é um ponto na arma) | Espadão, katana, besta, canhão |

Regras para a produção:
- Todo GLB de arma usa o **mesmo referencial** da espada PvP12: empunhadura na origem, ponta em +Z, largura em X, espessura em Y. Os esboços já seguem isso.
- Cada arma declara um **deslocamento de empunhadura** próprio. O espadão precisa disso porque, em `guard_greatsword`, o +Z do socket aponta para trás e para cima.
- A espada PvP12 está **embutida** no GLB do Hunter (`PvP12_OneHanded_Sword`). O cliente precisa escondê-la quando outra arma estiver equipada.
- Peças rígidas, sem ossos, exceto a corda do arco, que segue a mão direita por um efeito no cliente.
- As armas declaram `slot` e `conflicts`, como a oficina do Hunter já pede para acessórios rígidos.

### 1.4 Conflitos encontrados nos esboços

| Conflito | Armas afetadas | Proposta |
|---|---|---|
| Sentado na carroça, a arma das costas bate no arco da lona | Espadão, escudo, arco, besta e, no pior caso, canhão | Armas longas viajam no **compartimento da carroça** (`Wagon.storage` já existe). Ver [D6](decisoes-pendentes.md#d6--armas-longas-viajam-na-carroça). |
| Ombreiras largas do Set Torvardo v01 | Espadão (cabo), besta (coronha), arco (braço estendido) | Faixa diagonal livre nas costas; recorte na ombreira direita. |
| Máscara integral do Set Torvardo v01 | Arco (puxada junto ao rosto) | Ponto de ancoragem lateral. |
| Cinturão e proteção de coxas | Bainhas de quadril (espada, katana) | Slot de quadril com conflito declarado. |
| Agachado | Bainhas de quadril apontam para trás; armas das costas sobem acima da cabeça | Girar a bainha ao agachar (só apresentação); aceitar a silhueta alta como custo de furtividade. |
| Pose provisória `sentar` ergue o braço direito | Todas | Vem do cliente atual, não desta proposta. Corrigir a pose antes de validar as armas na carroça. |

### 1.5 Ordem de produção proposta

| Fase | Entrega | Depende de |
|---|---|---|
| P0 | **Espada da Guarda-Torva**: GLB da arma, LODs, troca da espada embutida no cliente. Nenhum clipe novo. | Aprovação da forma |
| P1 | Escudo da Guarda-Torva: `Shield_ForeArm_L`, guarda, bloqueio, escudo para as costas | P0 |
| P2 | Placarraiz e Foiçarra: deslocamento de empunhadura, IK da mão esquerda, `Sheath_Back`, `Sheath_Hip_L`, clipes da katana | Sockets do rig v13 aprovados |
| P3 | Mantarco e Escarvesta: todos os clipes, mira por IK, projéteis | Decisão D1 e caminho de projéteis no servidor |
| P4 | Bocarruva | Decisão sobre pólvora (D8) |
| À parte | Rodeio montado | Pendências dos documentos 05 e 08 do Build Real |

Fluxo por arma, conforme o `AGENTS.md`: conceito aprovado → blockout GLB reimportado e três renders reais → aprovação da forma → refinamento → LODs. Armas são peças rígidas: não precisam de rig próprio.

## Parte 2 — Servidor Rust

### 2.1 Princípios

1. **O jogador prepara a expedição; o Hunter decide.** O jogador escolhe a arma na vila (a ordem `Order::Equipar` já existe e só funciona na vila) e, se aprovado, munição e carga da carroça. Em campo, a IA escolhe estratégia, distância, momento de agir e de recuar.
2. **Definições compartilhadas por tipo.** Cada arma é lida uma vez do JSON e fica num vetor somente leitura, compartilhado por todos os Hunters.
3. **Por Hunter, só o estado individual da simulação.** Índice da definição, postura, se está armada e munição. Os tempos já existentes (`cooldown_s`, `busy_until_s`) são reaproveitados.
4. **Modelos, texturas, VFX e sons ficam no cliente.** O servidor só conhece o id da arma. O cliente tem sua própria tabela de apresentação.
5. **Nenhum valor entra em jogo sem aprovação.** Um campo pendente fica `null` no JSON, e o servidor recusa equipar uma arma com campo obrigatório nulo.

### 2.2 Como é hoje (V04.2)

Arquivos em `game/build-real-v04-2/server/crates/wh-core/src/`, nas branches do V04.2.

| Item | Código |
|---|---|
| Definição de arma | `data.rs`: `struct Arma { ataque, bonus_por_nivel }`, em `combate.armas: BTreeMap<String, Arma>` |
| Arma do Hunter | `hunter.rs`: `arma: String`, `skills: BTreeMap<String, Skill>` |
| Golpe | `combat.rs`: `strike` com alcance fixo de 2,6 m e recarga de 1,2 s. `game.rs`: `hunter_strike` busca a arma por `String` a cada golpe e clona a definição |
| Estratégias | `game.rs`: `maybe_engage` escolhe "armadilha + grito" ou "aproximação agachada e rodeio" |
| Gesto para o cliente | `anim` (`golpe_leve`, `golpe_pesado`, `desvio_1`, `desvio_5`, `atingido`, `armadilha`) e `anim_t` |
| Protocolo | `wire.rs`: JSON por diferenças; listas com `id` ou `seq` viajam como atualizações |

### 2.3 Definição compartilhada: `WeaponDef` (proposta)

```rust
// data.rs — lido uma vez do JSON; somente leitura; compartilhado por todos os Hunters.
pub enum CategoriaArma { EspadaGrande, Katana, EspadaEscudo, Arco, LongaDistancia, Canhao, Legado }
pub enum Empunhadura { UmaMao, UmaMaoEscudo, DuasMaos, Apoiada }
pub enum Transporte { Quadril, Costas, Compartimento }

pub struct WeaponDef {
    pub id: String,                      // "guarda_torva": também a chave da tabela visual do cliente
    pub categoria: CategoriaArma,
    pub empunhadura: Empunhadura,
    pub transporte: Transporte,
    // Valores de gameplay: todos PENDENTES. None = não aprovado.
    pub ataque: Option<f64>,
    pub bonus_por_nivel: Option<f64>,
    pub alcance_m: Option<f64>,          // hoje: 2,6 m fixos
    pub alcance_min_m: Option<f64>,      // projéteis
    pub preparo_s: Option<f64>,
    pub recuperacao_s: Option<f64>,      // hoje: 1,2 s fixos
    pub recarga_s: Option<f64>,
    pub municao: Option<MunicaoDef>,     // item e quantidade por expedição
    pub ruido_m: Option<f64>,            // raio de alerta do disparo ou golpe
    pub peso_kg: Option<f64>,
    pub penalidade_furtividade: Option<f64>,
    // Regras de decisão (sem números): decididas pelo diretor.
    pub permite_rodeio: bool,            // proposta: só a espada de uma mão
    pub sustenta_armada: bool,           // besta: fica armada na aproximação
    pub exige_apoio: bool,               // canhão: bipé em chão firme
    pub provisorio: bool,
}

pub struct GameData {
    // ...
    pub armas: Vec<WeaponDef>,           // índice u16 = posição no vetor
    pub armas_por_id: HashMap<String, u16>,
}
```

Compatibilidade: as entradas atuais `espada`, `lanca` e `espadao` continuam válidas. Campos novos usam `#[serde(default)]`, e as atuais são lidas como `Legado`, com o comportamento de hoje.

### 2.4 Estado por Hunter: `WeaponState` (proposta)

```rust
// hunter.rs — só o que muda durante a simulação.
pub enum Postura { Guardada, EmMaos, Apoiada, NaCarroca }   // u8

pub struct WeaponState {
    pub def: u16,       // índice em GameData.armas
    pub postura: Postura,
    pub armada: bool,   // besta ou canhão carregados
    pub municao: u16,   // projéteis levados na expedição
}
```

- Tempos de preparo, recarga e recuperação usam os campos que o Hunter já tem: `cooldown_s` e `busy_until_s`.
- No protocolo e no save, a arma continua aparecendo como `"arma": "<id>"`, o que mantém compatível o cliente atual (`contracts.ts`) e os saves existentes.
- O nível de habilidade continua em `skills`, com a chave do id da arma, como hoje.

### 2.5 Projéteis sem física por quadro no servidor (proposta)

- No disparo, o servidor verifica linha de visão (já existe `line_of_sight`), linha de tiro livre de aliados e munição. Depois registra um projétil pendente.
- O projétil vive numa fila curta só durante o voo: `{ alvo: u64, dono: u32, arma: u16, ponto_mirado: (f32, f32, f32), impacto_em_s: f64 }`.
- No instante do impacto, o servidor decide o acerto pela distância entre a criatura e o ponto mirado. O raio de acerto e o tempo de voo ficam **PENDENTES**.
- O cliente recebe o disparo como evento e desenha o voo. Nenhuma trajetória é simulada quadro a quadro no servidor.
- **O ruído reaproveita o grito.** O disparo gera um `Shout { x, z, t }`, o mesmo mecanismo da estratégia "armadilha + grito", com raio por arma. As criaturas já reagem pela `audicao_m` da espécie.

### 2.6 Entradas da IA

| Entrada | Existe no V04.2? | Onde | Armas que dependem dela |
|---|---|---|---|
| Distância até a criatura | Sim | `Mover::dist` | Todas |
| Se a criatura percebeu o Hunter | Parcial: chance de detecção por segundo; `HunterView` com `crouched` e `stealth` | `creature.rs`, `data.rs` (`Furtividade`) | Besta, arco, espadão |
| Ângulo em relação ao ponto cego | Sim: `ponto_cego_traseiro_graus` por espécie | `data.rs` (`Species`) | Besta, espadão, rodeio |
| Porte | Sim: `massa_kg` | `Species` | Escudo (segurar ou não), canhão, rodeio |
| Papel da espécie | Sim: `papel` | `Species` | Escolha de estratégia |
| Estado da criatura | Sim: `immobilized_until_s`, `cooldown_s`, `target_hunter`, `sprint_left_s` | `Creature` | Janela do espadão e do canhão; contra-ataque da katana; investida contra o escudo |
| Linha de visão e cobertura | Sim: `line_of_sight`, `cover` do terreno | `game.rs`, terreno | Arco, besta, canhão |
| Clima e noite | Sim: `climate.effects(...).visao`, `night` | `climate.rs` | Alcance efetivo dos projéteis |
| Conhecimento de Monstros | Sim | `bestiary.rs` | Estratégia |
| Habilidades (arma, desvio, furtividade, rastreamento, armadilhas, rodeio) | Sim | `skills` | Todas |
| Vida do Hunter | Sim: `hp` | `Hunter` | Recuo |
| Fadiga do Hunter | **Não existe** | — | Recuo do espadão, da katana e do escudo |
| Posição dos aliados | Sim | `hunters` | Linha de tiro e arco do giro |
| Papel dos aliados por arma | **Não existe** | Derivado da `CategoriaArma` | Formação |
| Armadilhas disponíveis e armadas | Sim | `traps` | Espadão, canhão |
| Inclinação e firmeza do terreno | Parcial: altura amostrável; firmeza não | `terrain.rs` | Canhão (bipé), espadão (giro) |
| Munição e arma armada | **Não existe** | `WeaponState` | Arco, besta, canhão |
| Distância da carroça | Sim | `Wagon` | Canhão e armas longas no compartimento |

### 2.7 Eventos para o cliente

O formato atual (`anim` + `anim_t`) continua. A proposta acrescenta:

| Campo ou valor | Tipo | Para que serve |
|---|---|---|
| `arma` | já existe | Id da arma. O cliente escolhe o GLB na sua tabela visual. |
| `arma_postura` | novo: `guardada`, `em_maos`, `apoiada`, `na_carroca` | Escolhe o socket (mão, costas, quadril) ou esconde a arma. |
| `anim: sacar` / `guardar` | novo valor | Troca de postura. |
| `anim: golpe_leve` / `golpe_pesado` | já existe | Golpes. O cliente escolhe o clipe pela categoria da arma. |
| `anim: tecnica:<id>` | novo valor | Técnica desbloqueada nos níveis 1 a 20. Hoje o evento diz "animação pendente". |
| `anim: bloqueio`, `mirar`, `disparo`, `recarga`, `apoiar`, `recolher`, `escudo_costas` | novos valores | Escudo, projéteis e canhão. |
| `disparos` | nova lista com `seq` | `{ seq, hunter, arma, de, para, t0, t_voo, acerto }`. O cliente desenha o projétil. `acerto` chega no impacto. A entrada sai da lista pouco depois do impacto. |

Tudo o que é visual fica no cliente: uma tabela `armas-visual.json` com, para cada id, o caminho do GLB, o socket de cada postura, o deslocamento de empunhadura, o mapa gesto → clipe, o rastro de golpe e os sons. O protocolo por diferenças já envia só o que muda: a postura muda pouco, e os disparos são poucos por combate.

### 2.8 Memória

| Dado | Onde vive | Estimativa |
|---|---|---|
| `WeaponDef` | Servidor, uma cópia por processo | Menos de 4 KB para as seis armas e as três legadas |
| `WeaponState` | Servidor, por Hunter | 6 bytes de dados (8 com alinhamento) |
| `arma: String` atual | Servidor, por Hunter | 24 bytes mais uma alocação no heap |
| Projétil em voo | Servidor, só durante o voo | Cerca de 40 bytes cada |
| GLBs, texturas, VFX e sons das armas | **Só no cliente** | Zero no servidor |

Para 1.000 Hunters ativos, o estado de arma ocuparia cerca de 8 KB. Hoje, as strings de arma ocupam cerca de 24 KB mais as alocações. O ganho de memória é pequeno. **O ganho maior é de CPU**: o golpe deixa de procurar a arma por `String` num `BTreeMap` e de clonar a definição a cada golpe. Isso conversa com a meta do documento 14 do Build Real (1.000 jogadores numa máquina econômica). Esses números são cálculos de tamanho de tipo em 64 bits. Precisam ser medidos com o benchmark do servidor (`game/build-real-v04-2/server/crates/wh-server/src/bin/bench.rs`, nas branches do V04.2) quando houver implementação.

Fora do escopo desta etapa: as habilidades em `BTreeMap<String, Skill>` custam mais por Hunter do que a arma. Trocá-las por um vetor indexado é uma otimização separada.

### 2.9 Migração sem quebrar o servidor

Cada passo é uma entrega separada, com aprovação própria. **Nenhum passo foi executado.**

| Passo | Mudança | Comportamento muda? |
|---|---|---|
| 1 | Campos novos em `combate.armas`, todos opcionais | Não |
| 2 | `WeaponDef` indexado e `WeaponState`, com save e protocolo compatíveis | Não |
| 3 | Texto do evento de habilidade com o nome da arma, em vez de "espada" fixo | Só texto |
| 4 | Rodeio só para armas com `permite_rodeio` | **Sim**: Hunters com lança ou espadão deixam de ir ao rodeio. Precisa de aprovação. |
| 5 | Ler `alcance_m` quando houver valor aprovado | **Sim**: muda lança e espadão. Precisa de aprovação. |
| 6 | Cliente: tabela visual, esconder a espada embutida, Guarda-Torva no socket atual | Só visual |
| 7 | Estratégia "ataque à distância" e projéteis, atrás de uma opção desligada por padrão | Sim, só quando ligada |
| 8 | Canhão e ruído por arma | Sim, só quando aprovado |

Testes que devem continuar passando, e testes novos:
- `parity_alpha01.rs`: o golpe da espada deve continuar idêntico à regra da Alpha.
- `contract_v1.rs` e `gameplay_rules.rs`: contrato e regras atuais.
- Novos: carregar saves antigos com `"arma": "espada"`; recusar arma com campo obrigatório nulo; munição nunca negativa; nenhum disparo com aliado na linha de tiro (se fogo amigo não for aprovado); rodeio só com arma permitida; projétil resolvido uma única vez; troca de arma só na vila.
