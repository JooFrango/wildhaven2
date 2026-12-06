# 04 — Contratos técnicos

Interfaces, eventos, estruturas de dados e regras de integração. Os tipos são **[PROPOSTA]** em Rust (servidor) e TypeScript (cliente); os nomes podem ser ajustados, **a semântica não**. Onde um contrato já existe, ele é citado e **preservado**.

---

## 1. Regras gerais de integração

1. **Compatibilidade aditiva.** O snapshot `wildhaven.snapshot.v1` (cliente: `client/src/contracts.ts`) só ganha campos opcionais. Um cliente antigo ignora o que não conhece. Quebra de contrato exige `v2` e convivência das duas versões por pelo menos uma versão do plano.
2. **Versão em todo dado persistido e compilado.** Perfis (`especies.vNN`), trilhas de contato (`trilhas.vNN`), estado (`world-state.v2`), eventos (`eventos.v1`).
3. **Unidades SI** (m, s, kg, rad), tempo de simulação em `f64` segundos desde o início **da instância** (`sim_time_s`), persistido.
4. **Nada de tempo de parede dentro de `wh-core`**, exceto o relógio universal (`clock.rs`), que já é função de época + tempo de parede e é lido, nunca escrito, pela simulação.
5. **Identificadores:** criaturas `u64` monotônico por instância (contador persistido); eventos `seq: u64` (já existe); encontros `u64`; carcaças com o id da criatura morta.
6. **Sem dados ocultos no cliente.** O snapshot não envia o que a percepção do jogador não justifica (regra atual de filtro por raio de foco, `wh-server/src/main.rs:712-734`, mantida).

## 2. Determinismo

```rust
/// RNG por chave: resultado independe da ordem de iteração e do nível em que o efeito é resolvido.
pub fn derivar_semente(mundo: u32, entidade: u64, proposito: Proposito, epoca: u64) -> u32;   // hash (ex.: FNV-1a 64 → dobra para u32), nunca 0
pub enum Proposito { Materializar, EncontroN2, PredacaoN3, Nascimento, Doenca, Dispersao, Posicao, Variacao, ... }
```

- `XorShift32` (`wh-core/src/rng.rs`) continua sendo o gerador. Os estados dos geradores por propósito são persistidos.
- **Trilha determinística:** `digest = hash(lista ordenada de EventoSim serializados)` ao fim de um cenário. Mesma semente e mesmos comandos dão o mesmo *digest* (já é a prática do `wh-sim-check`, *digest* `ca74bf9f89216c13`).
- **Matemática:** o laboratório JS usa matemática própria (`labs/ia-criaturas/src/core/matematica.js`) para ser determinístico entre motores. A **paridade JS ↔ Rust** é exigida em **resultados discretos** (resultado do encontro, vítima, nascimento, morte, causa), não em bits de ponto flutuante. Essa é a prática que já funcionou em `encontros-rs` (505/505).

## 3. Tempo e congelamento

```rust
pub struct TempoSim { pub tick: u64, pub sim_time_s: f64 }          // persistido em GameState (v2)
pub const STEP_SECONDS: f64 = 0.2;                                    // inalterado
pub struct DiaEcologico(pub u32);                                     // floor(sim_time_s / DURACAO_DIA_ECOLOGICO_S)
pub enum EstadoInstancia { Ativa, Congelada { desde_sim_s: f64, salvo_em_ms: u64 } }
```

- `World::new` passa a receber o `TempoSim` restaurado (hoje usa 0, `sim.rs:53`).
- **Dia ecológico:** [DECISÃO-DIRETOR] duração em segundos simulados. Proposta: igual ao ciclo do relógio universal (9.600 s = 2 h de dia + 40 min de noite), para que "um dia" signifique a mesma coisa para o jogador e para o ecossistema. Idades e gestações são expressas em dias ecológicos.
- **Congelamento:** ao perder o último cliente, o servidor termina o passo, persiste e entra em `Congelada` (sem passos). Ao reconectar, retoma do `TempoSim` salvo. **Nenhum passo de recuperação.** Céu e clima vêm do relógio universal.

## 4. Perfil de espécie compilado

Fontes (ver `02` §4.20):

- `creatures/species/*.json` (design);
- `labs/ia-criaturas/config/eco/especies/*.json` (laboratório);
- `game/build-real-v04-2/data/gameplay-provisorio-v04.json` (Build Real);
- `labs/criaturas-v01/biologia/*.json` (dossiê);
- `labs/criaturas-v01/encontros/matriz.json` (ataques);
- manifestos de GLB (clipes, fases, LODs).

Saída: `game/build-real-v04-2/data/especies-v05/<especie>.json` + `indice.json`, gerados por `tools/compilar-perfis` (V02).

```jsonc
{
  "schema": "wildhaven.especie.v1",
  "id": "varrisco",
  "versao_dados": "especies-v05",
  "proveniencia": { "corpo.massaKg": "gameplay-v04 (provisório)", "dieta.presas": "lab-ia (proposto)", ... },
  "porte": "medio",                       // pequeno|medio|grande — define o orçamento de triângulos; [DECISÃO-DIRETOR] por espécie
  "corpo": { "massaKg": 70, "comprimentoM": 2.1, "alturaM": 1.0, "raioM": 0.45 },
  "movimento": { "marchas": [{ "nome": "andar", "v": 1.4, "clipe": "walk" }, ...], "aceleracao": 6, "frenagem": 9, "giroMaxRadS": { "andar": 1.6, "correr": 0.9, "parado": 1.2 } },
  "meios": ["solo"],                       // solo|ar|areia|agua
  "percepcao": { "visao": {...}, "audicao": {...}, "olfato": {...}, "vibracao": null, "termo": null },
  "necessidades": { "fomeCheiaS": 2400, "sedeCheiaS": 1500, "energiaS": 3600 },
  "utilidade": { "fome": { "curva": "logistica", "k": 8, "x0": 0.6 }, "medo": {...}, "agressividade": 0.7, "territorialidade": 0.8, "sociabilidade": 0.0, "cuidadoParental": 0.5, "inerciaObjetivo": 0.15 },
  "dieta": { "vegetacao": [], "presas": ["cromatil", "hunter"], "carnica": true, "massaPresaMaxFracao": 1.5 },
  "social": null,                          // ausente = solitário; nunca forma grupo
  "capacidades": ["territorial"],          // blocos: voo, subsolo, aquatico, elemental, veneno, engolir, camuflagem, termo, vibracao, social, territorial
  "combate": { "ataques": ["mordida", "investida_curta"], "protecao": { "cabeca": 0.4, ... }, "limiarCederVida": 0.35, "reacaoS": 0.35 },
  "saude": { "max": 120, "sangramentoBase": 0.7, "regenPorDia": 0.05, "regioes": "quadrupede" },
  "vida": { "expectativaDias": ..., "maturidadeDias": ..., "gestacaoDias": ..., "ninhada": [1, 2], "estacaoReprodutiva": [...] },
  "som": { "vocalizacoes": { "rugido": { "intensidade": 1.0, "raioM": 350 }, "alarme": null, ... } },
  "modelo": { "lods": [...], "trilhas": "trilhas/varrisco-v11.bin", "sha_glb": "16a12656..." }
}
```

- **Todo campo numérico carrega proveniência** (aprovado, provisório, proposto, derivado). O servidor recusa iniciar se um campo obrigatório faltar. Campo "proposto" é aceito com aviso no log.
- **Hunters** também têm perfil (`hunter.json`), como no laboratório de Hunters, para usar a mesma percepção, saúde e encontro.

## 5. Provedor de Mundo

```rust
pub trait ProvedorMundo: Send + Sync {
    fn id(&self) -> &str;                                   // "mapa-272-v04" | "sintetico-870" | "novo-continente-r1"
    fn limites(&self) -> (f64, f64, f64, f64);             // x0, z0, x1, z1
    fn bioma(&self, x: f64, z: f64) -> BiomeClass;          // enum já existente em climate.rs, estendida se preciso
    fn altura(&self, t: &mut Acesso, x: f64, z: f64) -> Option<f64>;
    fn agua(&self, t: &mut Acesso, x: f64, z: f64) -> Option<Agua>;
    fn superficie(&self, t: &mut Acesso, x: f64, z: f64) -> Superficie;
    fn bloqueado(&self, t: &mut Acesso, x: f64, z: f64) -> bool;
    fn cobertura(&self, t: &mut Acesso, x: f64, z: f64) -> u8;     // já existe em whp::Cell
    fn abrigos(&self, x: f64, z: f64, raio: f64) -> Vec<Abrigo>;
    fn biomassa_base(&self, celula: CelulaEco) -> f32;
    fn linha_livre(&self, t: &mut Acesso, a: (f64, f64, f64), b: (f64, f64, f64)) -> bool;
    fn nos_clima(&self) -> Vec<NoClima>;                    // substitui climate_tiles (game.rs:2009)
}
pub struct CelulaEco { pub i: i32, pub j: i32 }              // grade ecológica regular (proposta: 1.000 m)
```

- `Acesso` encapsula o `TerrainStore` atual (streaming WHP1). Fora da janela física carregada, o adaptador responde com dados de baixa resolução (bioma, água por célula) **pré-computados**, para que N3 não force leituras de disco. Essa é a lição dos picos de *spawn*.
- **Implementações:**
  - `Mapa272` (V02), sobre `TerrainStore` + manifesto;
  - `Sintetico` (V02, só para testes; parametrizável até 870 km²);
  - `NovoContinente` (V12, quando houver dados físicos publicados pela produção do continente).

## 6. Criatura (estado persistido)

```rust
pub struct Criatura {
    pub id: u64, pub especie: SpeciesId, pub sexo: Sexo, pub nascimento_dia: u32,
    pub mv: Mover,                               // existente
    pub nivel: Nivel,                            // N1 | N2a | N2b | N3
    pub carimbo: f64,                            // último sim_time_s em que fisiologia/saúde foram integradas
    pub fisio: Fisiologia { fome: f32, sede: f32, energia: f32 },
    pub saude: Saude,                            // §7
    pub vida: Vida { gestacao: Option<Gestacao>, fertil_desde_dia: u32, ... },
    pub social: Option<Vinculo { grupo: u64, papel: Papel, rank: u8 }>,
    pub memoria: Memoria,                        // lugares (água, abrigo, perigo), indivíduos (rival, parceiro), limitada e com decaimento
    pub compromisso: Option<Compromisso>,        // Perseguicao{alvo}, Consumo{carcaca}, Cuidado{filhotes}, Fuga{de}, Migracao{destino}, Encontro{id}
    pub area_vida: (f64, f64, f32),              // centro, raio (substitui `home`)
    pub alive: bool,
    // campos atuais de compatibilidade: state, clip, group, prey, busy_until_s, carcass_since_s, meio, alt, voo_t
}
pub struct CriaturaCompacta { pub id: u64, pub especie: u16, pub sexo: u8, pub nascimento_dia: u32, pub condicao: u8,
                              pub gestacao_dia: Option<u16>, pub grupo: Option<u64>, pub area_vida_celula: CelulaEco,
                              pub ultimo_ponto: (f32, f32), pub ultimo_t: f64 }
pub struct PopulacaoCelula { pub celula: CelulaEco, pub especie: u16, pub classes: [[u32; 4]; 2] /* sexo × classe etária */, pub condicao_media: u8 }
```

**Invariantes** (verificadas em teste e, em modo depuração, a cada passo, como `labs/ia-criaturas/src/eco/invariantes.js`):

- `id` único em todo o estado: completos, compactos e carcaças;
- nenhum `CriaturaCompacta` com ferimento, compromisso ou encontro;
- `condicao` de compacta ≤ condição real no momento da compactação;
- soma por espécie de completos + compactos + agregados só muda por nascimento, morte, migração entre células ou materialização registrada no livro-razão.

## 7. Saúde

```rust
pub struct Saude { pub hp: f32, pub hp_max: f32, pub dor: f32, pub atordoado_ate: f64,
                   pub ferimentos: SmallVec<[Ferimento; 3]>, pub doencas: SmallVec<[Doenca; 1]>, pub veneno: Option<Veneno> }
pub struct Ferimento { pub regiao: Regiao, pub tipo: TipoFerimento /* corte, perfuracao, contusao, fratura, queimadura */,
                       pub gravidade: f32, pub sangramento: f32 /* HP/s */, pub t0: f64 }
pub fn ferir(c: &mut Saude, regiao: Regiao, tipo: TipoFerimento, energia: f32, protecao: f32, t: f64) -> ResultadoFerimento;
pub fn integrar(c: &mut Saude, de: f64, ate: f64, perfil: &PerfilSaude) -> Option<CausaMorte>;   // forma fechada
pub fn fator_mobilidade(c: &Saude, perfil: &PerfilSaude) -> Mobilidade { velocidade, giro, salto, voo };
```

- **Regiões** por plano corporal (quadrúpede, bípede, ave, serpente, artrópode, humano), portadas de `REGIOES` (`saude.js`) e do `config/hunter.json` do laboratório de Hunters.
- `integrar` é **a única** forma de passar tempo na saúde. Não existe operação "zerar sangramento" fora de tratamento explícito (Primeiros socorros do Hunter, cicatrização integrada).

## 8. Encontros (contrato existente, preservado)

Fonte: `labs/criaturas-v01/encontros/INTEGRACAO-SERVIDOR.md` e `encontros-rs` [FATO-V: 6/6, 505/505].

```
Requisicao { especie, contexto: hunter|presa|territorio|carnivoro,
             ataque { clipe, arma, fases { sinal, antecipacao, janela, contato, recuperacao, dur }, alcance, investida, dano, ritual },
             distancia, atacante_hp, reacao: nada|recuo|esquiva|fuga|golpe, semente, ruido }
Saida     { resultado: Acerto|Erro|Esquiva|Interrompido|Fuga, clipe: "lab_<ataque>" | "lab_<ataque>_erro",
             clipe_reacao: "lab_golpe_frente" (na interrupção),
             eventos: [fase_*, contato{som "<arma>:impacto" só no Acerto}, golpe_vazio, interrompido],
             dano_no_alvo, distancia_contato }
```

Regras preservadas:

- os tempos das fases vêm do clipe;
- a mesma semente dá o mesmo resultado;
- golpe do Hunter antes do contato interrompe, e depois disso não há contato, evento nem som;
- `ritual` encosta sem dano.

**Extensão** [PROPOSTA] para o servidor, sem quebrar o contrato acima, que continua sendo o resolvedor de N2:

```rust
pub struct Encontro { pub id: u64, pub atacante: Ator, pub alvo: Ator, pub ataque: AtaqueId, pub fase: Fase, pub t0: f64,
                      pub contexto: Contexto, pub nivel: Nivel, pub resolvido: bool }
pub enum Ator { Criatura(u64), Hunter(String) }
pub enum Fase { Sinal, Antecipacao, Janela, Contato, Recuperacao, Fim }
pub enum ResultadoContato { Acerto { regiao: Regiao, vn: f32 }, Raspao { regiao: Regiao }, Desvio { armadura: Regiao }, Aparo, Bloqueio, Erro { folga: f32 } }
```

- **N1:** o resultado vem de `contato::resolver(trilha, pose_atacante, capsulas_alvo, pose_alvo, obstaculos)`.
- **N2:** o resultado vem de `encontros::resolver(Requisicao) -> Saida`, com probabilidades calibradas pelas varreduras de N1.
- **Uma vez por encontro.** O livro-razão guarda `(encontro.id, fase)`. Mudar de nível no meio do encontro **não** reinicia nem recalcula a fase já resolvida (cenário 17 do hunters-codex).

## 9. Trilhas de contato (dado compilado *offline*)

```
arquivo: data/trilhas/<especie>-<versao_glb>.bin    (pequeno-endian)
cabeçalho: "WHTR" u32 versao=1 · sha256_glb[32] · n_clipes u16 · taxa_hz u16 (padrão 30)
por clipe:  nome · dur_s f32 · fases[5] f32 · n_amostras_arma u8 · n_capsulas u8 · n_quadros u16
  quadros:  [amostras_arma: (x,y,z) f32 × n] · [capsulas: (a.xyz, b.xyz, raio f32, regiao u8, armadura u8) × n]
  em espaço local da raiz; raiz no quadro: (dx, dz, dyaw) para clipes com deslocamento (root motion derivado)
```

- **Gerador:** `tools/trilhas-contato/` (Node, reaproveitando o ajuste de cápsulas por PCA e as amostras de arma do `luta.js`). Valida o SHA do GLB contra o manifesto do asset.
- **Tamanho estimado:** 30 Hz × 2 s × (6 amostras + 16 cápsulas) × ~30 B ≈ 40 KB por clipe de ataque; só clipes de ataque e de reação têm cápsulas por quadro. Os de locomoção usam cápsulas da pose de referência [HIPÓTESE: medir].
- **Paridade:** para as sementes 29 e 32 e a varredura 1–40 do piloto, o resultado discreto por golpe (acerto/erro/desvio/raspão) no servidor deve bater com o `luta.js` em ≥ 95 % dos golpes. As divergências devem ser explicadas pela diferença entre a pose amostrada a 30 Hz e o esqueleto contínuo.

## 10. Estímulos

```rust
pub struct Estimulo { pub id: u64, pub tipo: TipoEstimulo /* Som, Vibracao, Cheiro, Visual */, pub categoria: Categoria,
                      pub origem: Option<Ator>, pub pos: (f64, f64, f64), pub t: f64, pub intensidade: f32,
                      pub raio_m: f32, pub dura_s: f32, pub especie_origem: Option<SpeciesId> }
pub enum Categoria { Passos { superficie, marcha }, Rugido, Rosnado, Chamado, Alarme, Ameaca, Dor, Filhote, Respiracao,
                     Impacto { arma }, Agua, Vegetacao, Grito /* Hunter atraindo */, Carcaca, Sangue, ... }
pub fn emitir(e: Estimulo);                                       // indexado na grade espacial; expira por dura_s
pub fn perceber(ouvinte: &Perfil, pos, efeitos: &Effects, provedor: &dyn ProvedorMundo) -> Vec<Percepcao>;
pub struct Percepcao { pub estimulo: u64, pub pos_estimada: (f64, f64), pub erro_m: f32, pub confianca: f32, pub identificado: Option<SpeciesId> }
```

- **Atenuação lógica:** `intensidade_efetiva = intensidade × atenuacao(dist / raio) × clima.audicao × oclusao_logica`. A curva e os grupos de distância partem do kit de áudio: passo 1,5→25 m, rugido 12→350 m etc. (`labs/audio-criaturas/manifest/kit.json`, `distancias`).
- **Mesma tabela para o cliente:** o cliente usa os mesmos grupos de distância para o volume, o que garante coerência entre o que a IA ouve e o que o jogador ouve.
- **Identificação:** a percepção devolve a espécie só acima de um limiar de confiança. Nada de onisciência (R8).

## 11. Eventos estruturados (`eventos.v1`)

```rust
pub struct EventoSim { pub seq: u64, pub tick: u64, pub t: f64, pub nivel: Nivel, pub importancia: u8,
                       pub pos: Option<(f64, f64)>, pub corpo: CorpoEvento }
pub enum CorpoEvento {
  Nascimento { id, especie, mae }, Morte { id, especie, causa: CausaMorte }, CarcacaCriada { id, massa_kg },
  Consumo { consumidor, carcaca, kg }, Decomposicao { carcaca, estagio },
  EncontroFase { encontro, atacante: Ator, alvo: Ator, ataque, fase, t0 },
  Contato { encontro, resultado: ResultadoContato, ponto: (f32,f32,f32), normal: (f32,f32,f32), dano: f32 },
  Ferimento { alvo: Ator, regiao, tipo, gravidade }, Vocalizacao { emissor: Ator, categoria, intensidade },
  Fuga { quem, de }, Ceder { quem, para }, DesistirCaca { predador, presa }, Migracao { grupo, de, para },
  Acasalamento { a, b }, DoencaInicio { id, doenca }, HunterCaido { hunter }, Resgate { .. }, Armadilha { .. }, Rastro { .. },
  NivelMudou { id, de, para }, Materializado { celula, n }, Compactado { celula, n }, ExtincaoLocal { especie, celula },
}
```

- O `Event { tick, t, kind, text, seq }` atual (`game.rs:83`) é **mantido** para HUD e diário, preenchido a partir de `EventoSim` por um tradutor.
- **No snapshot:** `game.eventos_v1: EventoSnap[]` (incremental por `seq`, como `events`), filtrado por relevância para o cliente (raio de foco). Eventos de N3 entram só se forem importantes (ex.: `ExtincaoLocal`).
- **Para testes:** `wh-sim-check` grava a lista completa e calcula o *digest*.

## 12. Snapshot — acréscimos ao `CreatureSnap`

```ts
// client/src/contracts.ts — campos opcionais (aditivos)
export interface CreatureSnap {
  id: number; species: string; x: number; y: number; z: number; heading: number; tile_id: string; hp: number; hp_max: number;
  state: string; clip: string; group: number; alive: boolean; immobilized_until_s: number;   // existentes
  anim?: { clip: string; fase?: "sinal"|"antecipacao"|"janela"|"contato"|"recuperacao"; t0: number; escala: number };
  mob?: number;            // fator de mobilidade 0..1 (manqueira visível)
  ferido?: number[];       // regiões com ferimento visível (códigos)
  meio?: "solo"|"ar"|"areia"|"agua"; alt?: number;
  idade?: "filhote"|"jovem"|"adulto"|"idoso"; sexo?: "m"|"f";
  carcaca?: { estagio: number; massa: number };
}
```

O orçamento de banda é verificado em todas as versões (≤ 1,2× os bytes/s atuais por modo; `07`).

## 13. Contrato de animação no cliente

1. `anim.clip` é o clipe lógico; o cliente mapeia para o clipe do GLB do LOD em uso (todos os LODs têm os mesmos clipes, `actors.ts:14`).
2. O cliente posiciona o clipe em `(simNow − t0) × escala` e interpola a raiz pelo snapshot. Para locomoção, `escala = v_real / v_clipe` limitada a [0,8; 1,25]. Fora disso o servidor já terá trocado de marcha.
3. Troca de clipe com inercialização (`labs/hunters/docs/RUNTIME-E3.md`: λ = 30/s, 0,20 s) e âncora dos pés de apoio (piloto de luta).
4. IK de dois ossos nos pés **só no LOD0** (≤ 28 m) e só com o pé em apoio (marcadores de contato).
5. O cliente **nunca** move a raiz para corrigir colisão. Colisão é do servidor.

## 14. Contrato de áudio no cliente

```ts
interface BancoSom { especie: string; versao: string; clipes: Record<string, { arquivos: string[]; grupo: GrupoDistancia; prioridade: number; variacao: { tom: [number, number]; ganho: [number, number] } }> }
// eventos que tocam som: Vocalizacao, Contato (só resultado Acerto/Raspao/Desvio com som próprio), Morte, Ferimento(dor), Rastro? (não)
// marcadores locais (passos, respiração, foley): manifest/especies/<especie>.json do laboratório de áudio
```

- **Fonte de verdade dos arquivos:** `assets/audio/creatures/<especie>/vNN/manifest.json` (convenção do rugido v01).
- **Camada provisória:** o kit do laboratório (22,05 kHz, CC0), marcada `"provisorio": true`.
- **Orçamento:**
  - vozes: 24 no total, 8 por espécie, 4 de passos (laboratório);
  - virtualização acima disso;
  - carga por proximidade a 160 m (laboratório), contada por referências;
  - memória de áudio decodificado ≤ 64 MB [PROPOSTA, medir].

## 15. Persistência v2

```jsonc
{ "schema": "wildhaven.world-state.v2",
  "tempo": { "tick": 123456, "sim_time_s": 24691.2 },
  "ids": { "criatura": 98765, "encontro": 432, "estimulo": 0 },
  "rng": { "jogo": 123, "populacao": 456, ... },
  "criaturas": [ ...Criatura... ], "compactas": [ ...CriaturaCompacta... ], "populacoes": [ ...PopulacaoCelula... ],
  "carcacas": [...], "encontros": [...], "recursos": [...], "razao": { "janela": [...chaves recentes...] },
  "hunters": [...], "wagons": [...], "camps": [...], "expeditions": [...], "bestiary": {...}, "money": 0, "events": [...], "traps": [...]
  // "climate" sai do estado na V12 (passa a ser função do relógio universal)
}
```

- **Migração v1 → v2** (`persist.rs`):
  - `sim_time_s` recebe o **maior** tempo simulado persistido nos campos de Hunters (`downed_since_s`, `busy_until_s`, `hunt_started_s`) e do clima, para que nenhum prazo fique "no futuro";
  - se não houver nenhum, começa em 0;
  - o povoamento inicial usa a semente do mundo;
  - o evento `Migracao de schema` é registrado.
- **Rollback:** a v2 **não sobrescreve** a linha v1. Grava em `world_state` com `schema = v2` e mantém uma cópia v1 (`world_state_v1_backup`) até o fim da V03.

## 16. Interfaces internas entre módulos (resumo)

| chamador | chamado | interface |
|---|---|---|
| encontros | saúde | `saude::ferir(alvo, regiao, tipo, energia, protecao, t)` |
| encontros | estímulos | `estimulos::emitir(Impacto/Dor)` |
| IA | locomoção | `Intencao { destino, ritmo, olhar_para }` (contrato do laboratório) |
| IA | encontros | `encontros::iniciar(atacante, alvo, ataque, contexto)` |
| locomoção | estímulos | `emitir(Passos{superficie, marcha})` com taxa limitada por marcha |
| saúde | locomoção | `fator_mobilidade()` lido por `Mover` |
| vida | população | `nascer()`, `morrer(causa)` → eventos |
| níveis | tudo | `promover(id)`, `rebaixar(id)` (integra antes, valida invariantes depois) |
| Hunters | IA tática | `hunter_ia::decidir(hunter, percepcao, expedicao) -> IntencaoHunter` |
| ambiente | percepção, locomoção, IA | `efeitos(x, z, t) -> Effects` (existente, `climate.rs:291`) |
| Provedor | todos | trait §5 |
