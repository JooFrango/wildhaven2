# 03 — Arquitetura proposta

Arquitetura integrada para ecossistema, IA, combate, áudio, animação e simulação fora de tela **dentro da Build Real**. Tudo aqui é **[PROPOSTA]** salvo indicação. Os fatos que a sustentam estão em `02_AUDITORIA_TECNICA.md`.

---

## 1. Princípios

1. **Uma autoridade.** O servidor (`wh-core`) decide todo estado de simulação. O cliente interpola e apresenta. Os laboratórios são **oráculos de teste**, não produção.
2. **Um dono por dado.** Cada informação sobre uma criatura tem exatamente um módulo que a escreve (§3). Os outros leem ou pedem mudanças por interface (ex.: combate chama `saude::ferir`, não altera HP).
3. **Evoluir, não reescrever.** Os módulos atuais (`creature.rs`, `game.rs`, `climate.rs`, `meio.rs`, `combat.rs`) continuam. O que vem dos laboratórios é **portado com teste de paridade** contra o JS.
4. **Determinismo.** Estado + comandos + semente ⇒ mesma trilha de eventos. RNG por chave (`derivar_semente(mundo, entidade, propósito, época)`) para resultados independentes da ordem de iteração.
5. **Continuidade.** Toda transição de nível conserva identidade, saúde, idade, gestação, grupo e compromissos. A passagem de tempo é **integrada**, nunca pulada nem zerada.
6. **Custo proporcional à relevância.** O que está longe custa quase zero: integração preguiçosa (*lazy*) por carimbo de tempo e passo ecológico de baixa frequência.
7. **Independência do mapa.** A simulação consulta um **Provedor de Mundo** (bioma, altura, água, superfície, abrigo, vegetação) e usa uma **grade ecológica** própria, não o hexágono.
8. **Separar lógica de apresentação.** Som, VFX e animação no cliente são consequência de **eventos e estados do servidor**. A IA consome **estímulos lógicos**, nunca áudio tocado.

## 2. Visão geral dos componentes

```mermaid
flowchart TB
  subgraph Servidor["Servidor — wh-core (autoridade)"]
    T[tempo: TempoSim + Relógio universal]
    PM[Provedor de Mundo<br/>bioma · altura · água · superfície · abrigo]
    AMB[ambiente: clima universal + efeitos]
    NIV[níveis N1/N2/N3 + livro-razão]
    POP[populações por célula ecológica]
    VIDA[vida: idade · reprodução · morte]
    SAU[saúde: regiões · sangramento · fratura · dor · doença]
    EST[barramento de estímulos<br/>som · vibração · cheiro · visão]
    PER[percepção + memória]
    IA[IA: camadas reflexo · compromisso · utilidade]
    SOC[social: grupos · papéis · relações]
    LOC[locomoção: Mover · meios · A* · separação]
    ENC[encontros: fases + contato]
    CAR[carcaças + decomposição]
    HUN[Hunters: IA tática · resgate · permadeath]
    EVT[eventos estruturados]
    PER2[(persistência v2<br/>PostgreSQL)]
  end
  subgraph Cliente["Cliente — navegador (apresentação)"]
    SNAP[snapshot + eventos]
    ANI[animação: clipes · fases · IK · inercialização]
    AUD[áudio: MotorAudio 3D · oclusão · virtualização]
    VFX[VFX: impacto · sangue · clima]
    R3D[render 3D / Modo Econômico]
  end
  T --> AMB & VIDA & NIV
  PM --> AMB & LOC & POP & PER
  AMB --> PER & LOC & IA & POP
  NIV --> IA & POP & SAU
  POP <--> NIV
  VIDA --> POP
  EST --> PER --> IA
  SOC <--> IA
  IA --> LOC & ENC
  ENC --> SAU & EST & EVT
  SAU --> IA & LOC & EVT
  CAR --> IA & EST
  HUN --> ENC & EST
  LOC --> EST
  EVT --> SNAP
  NIV & POP & SAU & VIDA & CAR & HUN --> PER2
  SNAP --> ANI & AUD & VFX & R3D
```

## 3. Propriedade dos dados (fonte oficial de cada informação)

| dado | dono (único escritor) | quem lê | persistido? | frequência de escrita |
|---|---|---|---|---|
| Tempo simulado da instância (`tick`, `sim_time_s`) | `sim` (World) | todos | **sim (V01)** | a cada passo |
| Hora do dia, lua, estação | `clock` (função do relógio universal) | ambiente, IA, cliente | não (recalculável) | — |
| Clima num ponto | `ambiente` (função determinística do tempo universal + semente global) | percepção, locomoção, IA, populações, cliente | não (V12) | sob consulta, com cache |
| Bioma, altura, água, superfície, abrigo, vegetação-base | **Provedor de Mundo** | todos | não (dado estático) | — |
| Recurso consumível (pasto, água sazonal) por célula | `populacao::recursos` | IA, N3 | sim | N3 (horário) + consumo N1/N2 |
| Identidade, espécie, sexo, nascimento | `vida` (na criação) | todos | sim | só no nascimento |
| Posição, rumo, velocidade, meio | `locomocao` (`Mover`) | todos | sim (N1/N2 exato; N3 compacto) | por nível |
| Fome, sede, energia | `fisiologia` (integrador por carimbo de tempo) | IA, vida | sim | integrado sob consulta |
| Saúde, ferimentos, doenças, veneno | `saude` | IA, locomoção (mobilidade), combate (proteção), cliente | sim | eventos + integração |
| Idade, crescimento, gestação/ovos, fertilidade | `vida` | IA, social, população | sim | diário (dia ecológico) |
| Grupo, papel, hierarquia | `social` | IA | sim | eventos sociais |
| Memória (lugares, ameaças, indivíduos) | `percepcao::memoria` | IA | sim (limitada, com decaimento) | ao perceber |
| Intenção corrente | `ia` | locomoção, encontros | não (derivada) | por decisão |
| Compromisso (perseguição, consumo, cuidado, fuga) | `ia::compromisso` | IA, níveis | **sim** (não pode sumir ao mudar de nível) | ao iniciar/terminar |
| Encontro ativo (participantes, ataque, fase, `t0`) | `encontros` | IA, animação, áudio, níveis | **sim** | por fase |
| Carcaça (massa restante, estágio, consumidores) | `carcaca` | IA, estímulos, cliente | sim | eventos + integração |
| População agregada e indivíduos compactos | `populacao` | níveis, materialização | sim | N3 |
| Estímulos (som, vibração, cheiro, visão) | `estimulos` | percepção | não (efêmeros, vida curta) | quando emitidos |
| Eventos | `eventos` | cliente, testes, bestiário | importantes sim (anel limitado) | quando ocorrem |
| Clipe e fase de animação | **derivados no servidor** de locomoção/encontro; o cliente só toca | cliente | não | por mudança |
| Hunter: atributos, habilidades, inventário, vida/morte | `hunter` (atual) + `saude` para ferimentos | todos | sim (atual) | — |

**Regra de conflito:** se dois sistemas precisam mudar o mesmo dado, um deles chama o dono. Ex.: queda de penhasco (locomoção) → `saude::ferir(regiao, impacto)`; mordida (encontro) → `saude::ferir`; consumo de carcaça (IA) → `carcaca::consumir`, que devolve massa para `fisiologia::alimentar`.

## 4. IA individual — avaliação e escolha

### 4.1 O que existe (fatos)

- **Build Real:** cascata de prioridades em código (`creature.rs`): ameaça → fuga/perseguição → grito → necessidades com limiares fixos. É uma máquina de estados implícita com seletor por prioridade [FATO-L].
- **Laboratório de IA:** `decidir()` devolve uma **intenção** e despacha por capacidade (conflito, dunas, voo, fuga, herbívoro, carnívoro), com temperamento, medo, contágio de alarme e tolerância [FATO-L]. Também é um seletor por prioridade com regras, enriquecido por fichas.
- Ambos são **determinísticos e baratos**. O laboratório tem cenários e invariantes que os testam.

### 4.2 Alternativas avaliadas

| técnica | a favor | contra | veredito |
|---|---|---|---|
| FSM pura | simples, previsível, barata | com 34–60 espécies e capacidades combinadas, as transições explodem; difícil diferenciar espécies sem copiar estados | **não** como estrutura geral; **sim** para ações curtas com fases (encontro, consumo, cuidado) |
| Behavior Tree | composição, reaproveitamento de ramos, legível | o projeto não tem editor nem ferramentas; o seletor atual **já é** uma árvore de prioridade codificada; reescrever não traz capacidade nova | **não** introduzir framework de BT |
| Utility AI | escolhe entre necessidades concorrentes com curvas e pesos **vindos da ficha** (temperamento, medo, agressividade, fome); diferencia espécies sem código novo | difícil prever sem ferramentas; pode oscilar entre objetivos próximos | **sim**, restrita à camada de objetivos, com histerese e registro de pontuações |
| GOAP/HTN | planos longos | custo de planejamento por criatura; desnecessário para animais | **não** |

### 4.3 Escolha: camadas sobre o contrato de intenção existente

```
decidir(criatura, percepção, contexto) -> Intencao      // mesmo contrato do laboratório
  Camada 1 — Reflexos (regras, prioridade fixa):
      ameaça iminente → fuga/defesa · dor extrema → paralisar/fugir · queda/afogamento · atordoamento
  Camada 2 — Compromissos (pequenas máquinas de estado com condições de saída):
      encontro em fases · perseguição · consumo de carcaça · cuidado de filhote · fuga em curso · migração
  Camada 3 — Objetivos por utilidade (curvas da ficha + histerese):
      comer · beber · descansar · abrigar-se · reproduzir · socializar · patrulhar território · explorar/migrar
  Módulos de capacidade (chamados pelas camadas 2/3): voo · subsolo · dunas · aquático · serpente · elemental
```

**Justificativa:**

- As camadas 1 e 2 **já existem** nos dois códigos. A mudança real é trocar os limiares fixos de `decide_needs` por utilidade com histerese, que resolve a oscilação e diferencia espécies pelos dados.
- O custo é baixo: ~8 curvas avaliadas por decisão, e decisões a 1–2 Hz em N1.
- Continua determinístico.
- Toda decisão registra `motivo` e as três maiores pontuações (o laboratório já registra `motivo`), o que torna depurável o "por que fez isso?".

**Como a ficha alimenta o perfil:** um compilador de perfis (V02) gera para cada espécie:

- **curvas de utilidade:** limiares de fome e sede, peso do medo, agressividade, territorialidade, sociabilidade e cuidado parental;
- **blocos de capacidade:** voo, subsolo, aquático, elemental, veneno, engolir, camuflagem, termorrecepção, vibração;
- **parâmetros sensoriais;**
- **repertório de ataques** com trilhas de contato.

Uma criatura solitária simplesmente **não tem** o bloco `social` e nunca entra em grupo (exigência do pedido, §9).

### 4.4 Perfis comportamentais pedidos e como saem dos dados

| perfil | dados que o definem (ficha compilada) |
|---|---|
| dócil | `temperamento.agressividade` baixa, `medo` alto, sem `ataques` ofensivos fora de defesa |
| agressivo | `agressividade` alta, limiar de ataque baixo, `teme` curto |
| territorial | `social.territorial = true`, raio de território, ritual de ameaça (`ritual: true` no ataque) |
| predador oportunista | `dieta.carnica = true`, presas largas (massa ≤ k × própria), custo-benefício na utilidade |
| predador especializado | `dieta.presas` restrita, técnica própria (ex.: emboscada no subsolo) |
| solitário / social | ausência/presença do bloco `social` com `tipo`, `tamanho`, papéis |
| subterrâneo / voador / aquático | blocos `subsolo`, `voo`, `aquatico` (este último novo: V12) |
| elemental | bloco `elemental` (novo, V09): ataque com efeito sobre `saude` (queimadura, choque, veneno) e estímulo próprio; **sem** valores inventados: só onde a ficha declarar |

## 5. Níveis de simulação e continuidade

### 5.1 Definição

| nível | quem | o que roda | frequência | custo esperado |
|---|---|---|---|---|
| **N1 detalhado** | ≤ 450 m de qualquer Hunter **ou** em encontro com alguém de N1 **ou** alvo de rastreio ativo | IA completa, locomoção com A*, separação de corpos, encontros com **contato**, percepção completa, estímulos, ferimentos, animação e som no cliente | passo 0,2 s; decisão 1–2 Hz; contato por amostras dentro do passo | proporcional ao número de criaturas visíveis (referência: 200) |
| **N2 simplificado** | 450–4.500 m (subníveis **N2a** ≤ 1.500 m a cada 3 passos, como hoje; **N2b** a cada 15 passos, sem A* detalhado) | decisões relevantes, deslocamento por *waypoints*, necessidades, interações, encontros pelo **resolvedor de fases** (sem geometria), ferimentos, comunicação lógica | 0,33–1,67 Hz | linear em indivíduos ativos, baixo |
| **N3 ecológico** | além de 4.500 m ou região sem Hunter | indivíduos em **forma compacta**, integração preguiçosa; populações por célula: reprodução, mortalidade, recursos, migração como fluxo, predação agregada, eventos relevantes | passo ecológico a cada 1 h simulada; dia ecológico com duração [DECISÃO-DIRETOR] (proposta: 9.600 s, o ciclo universal; ver `04` §3) | quase zero por indivíduo; proporcional ao número de células |

Os limiares de distância são os atuais (provisórios) e continuam nos dados (`relevancia`). A **histerese** entra na V03 (ex.: entra em N1 a 450 m, sai a 520 m).

### 5.2 Regras de continuidade (invariantes testáveis)

1. **Identidade:** o id (`u64`) nunca muda e nunca é reutilizado.
2. **Tempo integrado:** ao subir de nível, `fisiologia`, `saude` e `vida` são integradas do último carimbo até agora em **forma fechada** (sem simular passo a passo). Ex.: sangramento contínuo reduz HP pela taxa × tempo, podendo **matar**. Nunca zera.
3. **Sem cura de transição:** nenhuma transição altera ferimentos, doenças ou HP além da integração (corrige BUG-09).
4. **Sem teletransporte:** a nova posição tem de ser alcançável. A distância desde a última posição conhecida não pode passar de `velocidade_cruzeiro × Δt` e o caminho tem de ser plausível pelo Provedor. Indivíduo compacto rematerializa **dentro da área de vida** e **dentro do disco alcançável**.
5. **Compromissos sobrevivem:** encontro ativo **prende** os participantes no nível do mais detalhado até terminar (corrige BUG-07). Perseguição, consumo e cuidado persistem como estado.
6. **Um efeito, uma vez:** todo efeito com aleatoriedade fora de N1 é registrado no **livro-razão** com chave determinística (`(tipo, ids, janela)`); reaplicar é proibido. N2 só resolve encontros entre participantes que **não** estão em N1 (corrige BUG-08).
7. **Congelamento:** instância desconectada para **inteira** no passo atual e persiste. Ao voltar, `sim_time_s` continua do valor salvo. Céu e clima são lidos do relógio universal; o ecossistema **não** recupera o tempo de parede perdido.

### 5.3 População persistente sem *respawn*

```
População por célula ecológica (grade própria, ex.: 1 km):
  agregado:  contagem por espécie × classe etária × sexo × classe de condição
  compactos: [{id, especie, sexo, nascimento_dia, condicao_u8, gestacao, grupo, area_vida, ultimo_ponto, ultimo_t}]   ~24–32 B
  completos: criaturas em N1/N2, e qualquer indivíduo "marcado"
```

- **Povoamento inicial único:** quando o mundo é criado (ou migrado de v1), a partir de densidades por bioma e de uma semente. Não é *respawn*.
- **Materialização** (N3 → N2): ao chegar a cobertura de um Hunter, os indivíduos da célula viram **completos**.
  - Compactos mantêm o id; os do agregado ganham id novo **uma única vez**, registrado no livro-razão.
  - Necessidades e saúde são integradas desde `ultimo_t`.
  - A posição é sorteada por chave determinística dentro da área de vida ∩ disco alcançável.
- **Compactação** (N2 → N3): permitida só para indivíduos **sem ferimento ativo, sem encontro, sem compromisso** e fora de N2 há ≥ T (proposta: 1 h simulada).
  - A condição é quantizada para baixo (nunca melhora). Gestação e grupo são mantidos.
  - Feridos **permanecem completos** em N3, com integração preguiçosa.
- **Nascimentos, mortes, predação e migração** ocorrem em todos os níveis. Em N3 entram como fluxos com vítimas específicas e determinísticas, como no laboratório (`passoNivel3`, menos o defeito do sangramento).
- **Controle de equilíbrio** (sem *respawn*):
  - fertilidade dependente da densidade (já existe em `vida.js`);
  - capacidade de suporte por célula (vegetação/água do Provedor e estação);
  - saciedade dos predadores; refúgios de presas;
  - dispersão de jovens para células com menor densidade;
  - **imigração natural** por bordas apenas se o responsável aprovar [DECISÃO-DIRETOR];
  - **sentinela de extinção**: alarme e registro, **nunca** reposição automática.

### 5.4 Fluxo de um passo do servidor (ordem proposta)

```
1. tempo: tick++, sim_time += 0,2 (persistido)
2. níveis: recalcula nível por criatura (Hunters, encontros, rastreio), com histerese; materializa/compacta
3. ambiente: efeitos por região (cache por célula)
4. estímulos: expira os antigos; indexa os novos na grade espacial
5. percepção (N1 todo passo para ameaças; resto a 1–2 Hz) → memória
6. IA: decisões das criaturas devidas neste passo (agenda por nível)
7. locomoção: movimento, meios, separação de corpos (N1), A* com orçamento
8. encontros: avança fases; N1 resolve contato; N2 resolve por fases; gera eventos
9. saúde: aplica ferimentos do passo; integra quem é devido; mortes → carcaça
10. carcaças: consumo e decomposição devidos
11. Hunters: (como hoje) + IA tática (V10)
12. vida/populações: se cruzou hora/dia ecológico → passo N3 e dia ecológico (amortizado em fatias)
13. eventos: fecha o lote do passo; diferenças para o snapshot
14. persistência: a cada 10 s ou sob demanda (como hoje)
```

O passo N3 horário é **fatiado** entre vários passos (ex.: 1/50 das células por passo) para não criar picos, a lição dos picos de *spawn* da V04.2.

## 6. Combate unificado

### 6.1 Uma ação de ataque para todas as modalidades

```
Ataque {
  id, clipe, fases {sinal, antecipacao, janela, contato, recuperacao, dur}   // do GLB (extras.lab.fases) compilado em dado
  trilha_contato: amostras da arma (pontos/segmentos) em espaço local por instante da janela   // pré-calculada
  tipo: investida | mordida | garra | cauda | lamina | contusao | elemental
  alcance, impulso (desequilíbrio), custo_folego, dano_base, regioes_preferidas, ritual (sem dano)
}
```

Criaturas, Hunters e PvP usam **o mesmo resolvedor**. Muda só o repertório: ataques da criatura saem da ficha; os do Hunter saem da arma × nível de habilidade.

### 6.2 Três resoluções, uma por nível

| nível | resolução | origem |
|---|---|---|
| N1 | **contato geométrico**: varre a trilha da arma entre o instante anterior e o atual (subpassos) contra as **cápsulas do alvo** (por osso, por clipe, pré-calculadas). Armadura → desvio; vulnerável com velocidade normal ≥ mínima → acerto; abaixo → raspão; sem toque → erro com folga. Lâmina × lâmina → aparo (PvP). | `luta.js` + `PVP-APARO-LAMINA.md` (portados) |
| N2 | **resolvedor de fases** probabilístico e determinístico (`Requisicao` → `Saida`), calibrado com as estatísticas das varreduras de N1 | `encontros-rs` (já em Rust, 505/505) |
| N3 | resultado agregado (vítima, ferimento, fuga) a partir das mesmas tabelas de N2 | `passoNivel3` (portado sem defeitos) |

**Por que trilhas pré-calculadas:** o servidor não anima esqueletos (custo e dependência de GLB em tempo de execução). Uma ferramenta *offline* (V07) lê o GLB, amostra a arma e as cápsulas por clipe a 30 Hz e grava um binário compacto versionado com o SHA do GLB. O servidor só transforma pontos pela pose da raiz (posição + rumo), o que é barato. **[HIPÓTESE a testar na V09]:** cápsulas da pose do clipe no instante bastam; se a precisão ficar ruim em clipes com muito movimento de membro, aumentar a taxa da trilha só nesses clipes.

### 6.3 Peso, tamanho e anatomia no confronto

| fator | onde entra |
|---|---|
| massa e tamanho | impulso/desequilíbrio (só investida desequilibra, como no piloto), separação de corpos (quem tem mais massa empurra menos), limite de presa (massa relativa) |
| anatomia | cápsulas por osso, regiões vulneráveis e de armadura, alcance real das armas do corpo |
| força | dano base × velocidade normal no contato |
| velocidade | velocidade normal no contato (acerto vs. raspão), capacidade de sair da linha |
| experiência | tempo de reação menor, melhor leitura dos sinais (idade/encontros vencidos), escolha de momento |
| ferimentos | `fatorMobilidade` (velocidade, giro, salto), dor (atraso de reação), limiar de desistência |
| fôlego | custo por clipe; sem fôlego não ataca (como no piloto) |
| terreno | declive e superfície alteram aceleração e frenagem (Provedor); obstáculos bloqueiam trilhas (linha sólida) |

### 6.4 Anti-padrões pedidos e mecanismo que impede cada um

| problema | mecanismo |
|---|---|
| animais parados trocando golpes | utilidade de reposicionamento após cada ataque; recuperação obrigatória; circular/flanquear como objetivos do compromisso de luta (piloto) |
| ataques repetitivos | penalidade de repetição na escolha do ataque; fôlego; leitura do adversário |
| deslizamento das patas | velocidade do servidor quantizada pela passada dos clipes; `timeScale` limitado; âncora nos pés de apoio na troca de clipe; IK de dois ossos no cliente (V07) |
| movimento lateral artificial | lateral só com clipe lateral; sem clipe, gira primeiro |
| sobreposição de corpos | caixas orientadas dos troncos + cápsulas; separação para quem avançou (piloto); teste de sobreposição máxima |
| ataque fora de alcance | dano só com contato; sem contato não há dano (invariante) |
| golpe atravessando obstáculo | trilha testada contra a linha sólida do terreno/abrigo (Provedor); bloqueio → erro |
| rotação instantânea | rumo muda só por clipe de curva/giro com taxa máxima por espécie e marcha |
| ataque sem preparação visual | fases obrigatórias; `sinal` e `antecipacao` com duração mínima por porte; o cliente recebe o início da fase antes do contato |

### 6.5 Componentes compartilhados entre modalidades

| componente | criatura × criatura | Hunter × criatura | Hunter × Hunter (PvP) |
|---|---|---|---|
| fases do ataque | ✔ | ✔ | ✔ |
| contato por trilha × cápsulas | ✔ | ✔ | ✔ |
| aparo lâmina × lâmina | — | — (opcional contra chifres: [DECISÃO-DIRETOR]) | ✔ (específico) |
| bloqueio frontal/escudo | — | ✔ (Hunter) | ✔ |
| esquiva com deslocamento | ✔ (salto lateral) | ✔ | ✔ |
| *hitstop* | cosmético | ✔ | ✔ (0,10 s no laboratório; atraso de fase determinístico no servidor) |
| *slot* de iniciativa | — | — | ✔ |
| fôlego/fadiga | ✔ | ✔ | ✔ |
| ferimentos (`saude::ferir`) | ✔ | ✔ | ✔ |
| desistência/rendição | ceder território, abandonar carcaça, desistir da caça | Hunter recua, abandona caçada | rendição (treino) |

## 7. Percepção e estímulos (som com duas funções)

```
Estimulo { tipo: Som|Vibracao|Cheiro|Visual, categoria, origem_id, pos, t, intensidade, raio_efetivo, duracao, dados }
```

- **Quem emite:** locomoção (passos por superfície e marcha), vocalizações da IA (rugido, chamado, alarme, ameaça, dor, filhote), encontros (impacto), carcaças (cheiro), Hunters (passos, grito de atração, combate).
- **Quem consome:** `percepcao`, que consulta a grade espacial por estímulos ao alcance de cada sentido, com:
  - atenuação por distância e clima (`Effects`);
  - **oclusão lógica barata** (relevo pela linha de visada amostrada, como hoje; vegetação densa reduz alcance);
  - erro de posição que cresce com a distância (como `vibracoes.js`).
- **A IA nunca depende do cliente.** O mesmo estímulo vira, no cliente, um evento de áudio. Em N2/N3 o estímulo existe sem nenhum som tocado.
- **Exemplos do pedido:**

  | situação | estímulo | reação |
  |---|---|---|
  | herbívoro foge ao ouvir predador | `Som{passos_predador}` ou `Som{rugido}` | camada 1 → fuga |
  | manada reage ao alarme | `Som{alarme}` emitido pela sentinela | contágio de alarme (laboratório) |
  | animal ferido atrai predadores | `Som{dor}` + `Cheiro{sangue}` com intensidade pelo sangramento | utilidade de caça aumenta para oportunistas |
  | predador responde a rugido territorial | `Som{rugido_territorial}` | compromisso de território: responde, aproxima ou evita conforme força relativa e memória |
  | Hunters localizam criaturas por som | percepção do Hunter consome os mesmos estímulos | rastreio por som entra na IA do Hunter (V10) |
  | intimidação sem contato | ataque `ritual` + `Som{ameaca}` | adversário avalia e pode ceder |

## 8. Saúde e ferimentos a baixo custo

- **Representação:** lista curta de ferimentos por criatura (`[{regiao, tipo, gravidade, sangramento, t0}]`; normalmente 0–3 itens), mais escalares de dor, infecção e doença. Porte de `saude.js` (regiões, `ferir`, `fatorMobilidade`).
- **Custo:** criaturas sem ferimento custam zero. Sangramento e cicatrização são **integrados por carimbo de tempo** em forma fechada só quando alguém consulta (decisão, render, transição) ou no dia ecológico.
- **Efeitos na IA e na locomoção:**

  | ferimento ou estado | efeito |
  |---|---|
  | pata ferida | `fatorMobilidade` reduz velocidade, salto e giro; o cliente escolhe clipe de manquejar quando existir |
  | asa lesionada | o bloco `voo` fica indisponível acima de um limiar |
  | dor | atrasa a reação e aumenta a utilidade de fuga e abrigo |
  | gravemente ferido | objetivo "abrigar-se" (abrigo do Provedor) |
  | predador debilitado | restringe as presas pela própria condição |
  | Hunter ferido | entra na avaliação de risco da IA tática e pode abandonar o confronto |
- **Hunters usam o mesmo módulo**, com as regiões humanas do laboratório de Hunters. A derrubada e o resgate continuam pelas regras atuais.

## 9. Ecossistema

- **Cadeia alimentar:** `dieta` (vegetação, presas, carniça) compilada em matriz predador–presa por massa relativa e preferência, e recursos vegetais por célula (Provedor + estação + consumo).
- **Carcaças:** porte de `carcaca.js`. A carne só sai por três caminhos contabilizados: animais, insetos e apodrecimento. Emitem cheiro proporcional à massa e ao estágio. **Abates de Hunters viram carcaça** (V01), e o Hunter que recolhe itens retira só a parte dos itens.
- **Necrófagos:** espécies com `dieta.carnica`; detritívoros (Cascarrumo, Dunébrio, Nivélio) como consumidores de carcaça e de insetos.
- **Disputas:** água, alimento, carcaça e território resolvidas por encontro (ritual ou ataque), com desistência possível. Nem toda luta termina em morte.
- **Reprodução e ciclo de vida:** porte de `vida.js` (estação, condição, densidade local, gestação/ovos, nascimento, crescimento, dispersão, senescência, mortalidade juvenil).
- **Doenças:** porte de `saude.js` (contágio, suscetibilidade), com limites para não exterminar populações (ver testes de equilíbrio).
- **Consequências das caçadas:**
  - menos indivíduos e reprodutores;
  - carcaças para necrófagos;
  - **memória de perigo** em áreas com caça frequente, que as espécies evitam;
  - deslocamento de predadores por falta de presas;
  - tudo visível no Bestiário quando o Hunter observar.

## 10. Ambiente e Provedor de Mundo

```
trait ProvedorMundo {
  fn limites(&self) -> Retangulo;
  fn bioma(&self, x, z) -> ClasseBioma;                 // mesma enum do clima atual, estendida
  fn altura(&self, x, z) -> Option<f64>;
  fn agua(&self, x, z) -> Option<Agua { nivel, tipo: Rio|Lago|Mar|Poca, profundidade }>;
  fn superficie(&self, x, z) -> Superficie;               // terra, areia, neve, rocha, lama, vegetação densa…
  fn abrigo(&self, x, z, raio) -> Vec<Abrigo>;            // caverna, rocha saliente, mata densa
  fn bloqueado(&self, x, z) -> bool;
  fn vegetacao_base(&self, celula) -> Biomassa;           // capacidade de suporte
  fn linha_livre(&self, a, b) -> bool;                    // visada/obstáculo
}
```

- **Adaptador do mapa atual (V02):** sobre `TerrainStore` (WHP1) e o manifesto de 272 tiles. O que não existe nos pacotes (abrigo, superfície detalhada) é derivado de forma conservadora e marcado como "derivado".
- **Adaptador do novo continente (V12):** lê **dados derivados** que a produção do continente publicar (física compilada, mapas de bioma/água). **Esta atualização não gera nem edita esses dados.** Enquanto não houver dados, o adaptador fica ausente e os testes usam um **mundo sintético** de 870 km² (gerador determinístico), para provar que nada depende dos hexágonos.
- **Clima universal (V12):** o clima vira **função determinística do tempo universal e de uma semente global**: frentes geradas por janela de tempo, com RNG pela janela e posição analítica pelo vento. Assim todas as instâncias veem o mesmo céu, e uma instância congelada volta ao clima atual sem simular o intervalo (cumpre R3 e R4). Variante, se o custo for alto: um serviço de clima compartilhado por processo *shard*.
- **Influência no comportamento:**

  | condição | efeito |
  |---|---|
  | chuva, neblina, tempestade de areia, nevasca | multiplicam alcance sensorial e locomoção (`Effects`, já existe) |
  | temperatura | gasto de energia; busca de sombra ou abrigo |
  | seca | diminui a água sazonal e o pasto, forçando migração |
  | noite | atividade por espécie (`atividade: diurno/noturno`) |
  | rios | barreira ou meio, conforme o bloco `aquatico` |
  | cavernas | abrigo e covil |

## 11. Locomoção e animação sincronizadas

```
Servidor (autoridade):  movimento, rumo, velocidade, meio, clipe lógico, fase, t0
Cliente (apresentação): toca o clipe a partir de t0 com timeScale = v_real / v_clipe (limitado),
                        inercialização entre clipes, IK de dois ossos nos pés (LOD0), som e VFX por marcadores/eventos
```

- **Contrato de animação** no snapshot: `anim {clipe, fase, t0, escala, rumo}` por criatura (V07). Em combate, o evento de fase chega **antes** do contato, e o cliente agenda o efeito visual pelo `t0`.
- **Sem *root motion*:** a posição vem do servidor. A maioria dos GLBs não tem *root motion* (`02` §3 #51), e ele não é necessário: o cliente ajusta o `timeScale` pela velocidade real e ancora os pés de apoio.
- **Sincronização pedida:**

  | item | dono | como sincroniza |
  |---|---|---|
  | animação | servidor escolhe o clipe; o cliente toca | `t0` + interpolação |
  | colisão | servidor (separação) | o cliente não corrige |
  | dano | servidor no **contato** | evento `contato{ponto, normal, regiao, resultado}` |
  | som | cliente | evento `contato`/vocalização + marcadores de passo do clipe |
  | VFX | cliente | o mesmo evento `contato` (ponto e normal) |
  | movimento físico | servidor | velocidade quantizada pela passada |
  | decisão da IA | servidor | gera a intenção que escolhe o clipe |
- **Locomoções pedidas:**

  | locomoção | base |
  |---|---|
  | caminhada, corrida, aceleração, desaceleração | marchas com velocidades da passada medida (`movimento/passada.mjs`) e limites de aceleração/frenagem por porte |
  | mudança de direção | clipes de curva e giro, com histerese (piloto) |
  | aérea | `meio.rs` (existe) |
  | subterrânea | `meio.rs` (existe) |
  | aquática | bloco novo na V12 |
  | animal ferido | `fatorMobilidade` + clipes de manquejar quando existirem |
  | quedas | `saude` + clipe de queda |

## 12. Áudio do jogador (cliente)

- Adotar o `MotorAudio` do laboratório: espacialização com `PannerNode`, grupos de distância, 24 vozes no total, 8 por espécie e 4 de passos, roubo por prioridade, carga por proximidade com contagem de referências.
- Adotar os marcadores sincronizados aos clipes (`marcadores.js`).
- **Acrescentar:**
  - **oclusão** com filtro passa-baixa e atenuação quando o relevo bloqueia a linha ouvinte–fonte (reaproveitando o teste de raio do relevo do cliente, `visual.ts:316`);
  - **influência do ambiente** (chuva e vento mascaram; reverberação simples por classe de bioma: caverna, floresta, aberto);
  - **virtualização** (fontes inaudíveis ou excedentes seguem só como contadores, sem nó WebAudio);
  - **variações** (tom e ganho aleatórios por evento, determinísticos por id).
- **Fontes de evento:**

  | som | origem |
  |---|---|
  | vocalizações, impactos, dor | eventos estruturados do servidor |
  | passos, respiração, foley | marcadores locais dos clipes (cosméticos, mesma informação que o servidor já tem) |
  | som de contato | só no `Acerto` (regra do contrato de encontros) |
- **Assets:** convenção `assets/audio/creatures/<espécie>/vNN/`, com master e derivado compactado. O kit de 22,05 kHz é a camada **provisória** até aprovação dos masters. Nenhum som substitui outro aprovado sem pedido.
- **Modo Econômico e segundo plano:** o áudio é opcional e configurável. A simulação nunca depende dele.

## 13. Eventos estruturados

```
enum EventoSim { Nascimento, Morte{causa}, Carcaca{..}, Consumo{..}, EncontroFase{..}, Contato{..},
                 Vocalizacao{tipo}, Fuga, Ceder, Desistir, Ferimento{regiao,tipo}, Migracao, Acasalamento,
                 Doenca, HunterCaido, Resgate{..}, Armadilha{..}, Rastro{..}, ... }
```

- Cada evento tem `seq`, `tick`, `t`, `nivel_origem`, ids envolvidos, posição opcional e importância.
- O campo `kind` de texto atual **continua** (compatibilidade com HUD e diário), gerado a partir do evento estruturado.
- **Consumidores:**
  - cliente: HUD, áudio, VFX, animação;
  - Bestiário;
  - testes (trilha → *digest* determinístico);
  - persistência dos importantes.

## 14. Persistência v2

- `wildhaven.world-state.v2` (V01). Acrescenta:
  - `tick`, `sim_time_s` e os contadores de id;
  - estados dos RNG por propósito;
  - criaturas completas e compactas, agregados por célula, carcaças, encontros ativos, compromissos;
  - chaves do livro-razão ainda relevantes (janela limitada).
- **Migração v1 → v2:** carrega v1, inicializa `sim_time_s` a partir do maior tempo persistido coerente e povoa o mundo uma única vez com semente derivada. Registrada como evento.
- **Formato:** JSON (como hoje) até a V12. [PROPOSTA] Medir o tamanho e o tempo de salvamento a cada versão. Se o estado passar de 2 MB ou o salvamento de 20 ms no *thread* de simulação, mover a serialização para fora do passo (já acontece em parte) e considerar formato binário **só com medição que justifique**.

## 15. Desempenho: onde está o ganho (sem mágica de linguagem)

O servidor **já é Rust**. Os ganhos esperados vêm de **algoritmo e agenda**, não de linguagem:

| técnica | onde | evidência existente | o que medir |
|---|---|---|---|
| grade espacial reaproveitada | servidor | `FlatGrid` V04.2 | custo do passo vs. nº de criaturas |
| níveis + agenda por frequência | servidor | relatório V04.2: 5k/10k/20k criaturas → 1,59/2,79/6,79 ms por passo [FATO-D] | passo p50/p99 com população persistente |
| integração preguiçosa N3 | servidor | laboratório: `integrarNecessidades` | custo por indivíduo compacto ≈ 0 entre passos ecológicos |
| fatiar trabalho periódico | servidor | picos de *spawn* (105–454 ms) [FATO-D] | pior passo |
| trilhas de contato pré-calculadas | servidor | piloto (contato no cliente) | custo por ataque ativo |
| fusão de malhas por GLB | cliente | 1.007 → 52 *draw calls* no laboratório [FATO-D] | *draw calls* e FPS com 200 criaturas |
| LOD de animação e de malha | cliente | LOD 28/75 m e mixer por distância (V04.x) | ms de `mixer.update` por quadro |
| culling (frustum, oclusão, faces traseiras) | cliente | existe para relevo/atores [FATO-L] | objetos descartados vs. FPS |
| virtualização de áudio | cliente | limite de vozes do laboratório | ms de áudio por quadro, vozes ativas |
| *pooling* de atores e nós de áudio | cliente | — | alocações por segundo (GC) |
| multi-instância com relevo compartilhado | infraestrutura | estimativa ~190 → ~62–65 GB para 1.000 jogadores [FATO-D estimativa] | fora do escopo desta atualização, mas o orçamento por instância é *gate* em todas as versões |

**Orçamentos propostos** (todos **metas**, não medições; ver `07`):

- **servidor:** p99 do passo ≤ 20 ms e pior passo ≤ 50 ms, com 200 criaturas em N1 + 2.000 em N2 + população de N3 de um mundo cheio; CPU média por instância ≤ 1,25× a linha de base V04.2 medida na mesma máquina; RAM fora do cache ≤ linha de base + 20 MB;
- **cliente** (Iris Xe, 1080p, qualidade padrão, 200 criaturas visíveis): p95 do quadro ≤ 16,7 ms e p99 ≤ 25 ms;
- **rede:** ≤ 1,2× os bytes/s atuais por modo.
