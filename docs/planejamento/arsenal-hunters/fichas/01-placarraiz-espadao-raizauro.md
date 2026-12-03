# Ficha 01 — Placarraiz, espadão de placas do Raizauro

**Categoria:** espada grande de duas mãos · **Criatura de origem:** Raizauro · **Nome:** proposta, aguarda aprovação.

| Etapa | Estado |
|---|---|
| Validação técnica | Esboço procedural renderizado sobre o GLB real do Hunter (`hunter_pve_v01`). Nenhum GLB de arma foi produzido. |
| Aprovação artística | **Pendente.** |
| Publicação | Planejamento publicado nesta branch, para revisão. |
| Integração no jogo | **Nenhuma.** Servidor, mapa e modelos existentes não foram alterados. |

![Prancha do Placarraiz](../img/prancha-01-placarraiz-espadao-raizauro.png)

> A prancha é um **esboço conceitual** feito com geometria facetada procedural (`../fonte/armas.js`). Ela serve para conferir silhueta, escala, paleta, fixação e conflitos. Não é modelo de produção nem render de GLB de arma. O Hunter e a carroça da prancha são os GLBs reais do repositório.

## 1. Da criatura à decisão do Hunter

| Criatura | Parte anatômica | Função na arma | Decisão do Hunter que ela sustenta |
|---|---|---|---|
| Raizauro | Placas dorsais sobrepostas (cor de areia) | Corpo da lâmina: quatro placas presas a um núcleo de ferro, cada base cobrindo a ponta da anterior | Abrir couro e placas de criaturas grandes num golpe pesado, em vez de trocar vários golpes leves |
| Raizauro | Espinhos dorsais escuros | Serra no dorso da lâmina | Segundo golpe de puxada (rasgar) no fim da combinação: técnica candidata de nível alto |
| Raizauro | Bico córneo | Pomo em gancho | Contrapeso para o golpe vertical e gancho para soltar a lâmina presa |
| Raizauro | Pele oliva | Empunhadura de duas mãos com faixa ocre (mancha da bochecha) | Pegada firme durante o giro |

**Referência visual da criatura:**
- `assets/models/creatures/raizauro-v03-pilot/previews/Raizauro_v03_Preview_GLb_Real_3_Angulos.png`: render real do GLB piloto v03 (forma).
- `assets/models/creatures/raizauro/raizauro-real-3d-three_quarter-v02.png`: render do modelo `raizauro-savanna-animated-v02`, o que o Build Real V04.2 usa.

As duas versões têm placas dorsais, espinhos e bico córneo. A arma usa apenas traços comuns às duas. Em `creatures/species/raizauro.json` constam `approvedConcept: true` e `modelStatus: artistic_review_pending`.

### Parte visível, material confirmado e proposta

| | |
|---|---|
| Parte visível no modelo | Placas dorsais e espinhos (lâmina e serra), bico (pomo), pele oliva (empunhadura). |
| Material **confirmado** como obtível | **Pele de Raizauro** (`pele_raizauro`), único item de couro da espécie em `game/build-real-v04-2/data/gameplay-provisorio-v04.json`. O próprio arquivo marca o valor como provisório. |
| Drop **proposto** (não existe) | `placa_dorsal_raizauro` (Placa dorsal de Raizauro), `bico_raizauro` (Bico córneo de Raizauro). |
| Receita **proposta** (não existe) | Placas dorsais + bico + Pele de Raizauro + núcleo de ferro. Quantidades, custo e oficina: **PENDENTES**. |

## 2. Identidade de jogo

### Cena de caçada

Um Hunter com o Placarraiz segue o rastro de um herbívoro grande e isolado na savana.

- **O que percebe.** O animal está pastando, de cabeça baixa e com o flanco voltado para ele. O Hunter ainda não entrou no cone de visão da espécie.
- **Que oportunidade espera.** Uma janela longa: o animal parado pastando, preso numa Presa de Ferro, ou atordoado depois de investir contra um aliado de escudo. O espadão não persegue.
- **Por que age.** O golpe pesado de duas mãos é a técnica de maior compromisso da categoria. Ele só compensa quando a criatura não consegue reagir durante a preparação.
- **Quando recua ou se reposiciona.** Quando o animal se vira de frente, com chifres, bossa ou mandíbula apontados para ele, o Hunter sai da linha de investida e volta ao flanco em vez de trocar golpes de frente. Recua também quando a fadiga passa do limiar, porque a recuperação depois de um golpe pesado o deixa exposto.

### Vantagem e limitação

- **Vantagem.** Maior dano por golpe entre as armas corpo a corpo e alcance maior que o da espada. A serra abre placas.
- **Limitação.** Preparação e recuperação longas. Não serve para o rodeio montado, que exige uma mão livre. É pesado nas costas, alonga a silhueta na aproximação agachada e perde muito contra criaturas ágeis.

### Porte, comportamento, terreno e aliados

- **Porte e comportamento.** Rende mais contra criaturas grandes e lentas ou blindadas. Contra presas ariscas, o Hunter prefere esperar uma armadilha a tentar alcançá-las.
- **Terreno.** Pede chão aberto e firme para o giro. Em mato fechado, encosta ou água rasa, a IA deve evitar o golpe pesado e reposicionar-se. O critério de terreno fica **PENDENTE**.
- **Aliados.** Funciona como finalizador. Um aliado com Guarda-Torva segura a frente e o Placarraiz entra pelo flanco. O arco do giro não pode cruzar a posição do aliado: a IA precisa checar a linha de golpe.

### Furtividade, rastreamento, armadilhas e rodeio

| Mecânica planejada | Relação com o Placarraiz |
|---|---|
| Furtividade (agachar) | Compatível. A arma vai nas costas e o cabo passa acima da cabeça. Uma penalidade de detecção pelo volume é proposta e fica **PENDENTE**. |
| Rastreamento | Sem efeito direto. |
| Armadilha + grito (estratégia B) | **Sinergia principal.** A IA com espadão tende a escolher armadilha contra criatura grande e usar a janela de imobilização para um golpe pesado. |
| Rodeio montado (estratégia A) | **Não compatível.** Duas mãos e lâmina longa. Com o espadão, a IA troca o rodeio por emboscada de flanco ou por armadilha. |

## 3. Direção de arte

- **Silhueta.** Lâmina larga e reta com dentes escuros num só lado. A ponta é chanfrada e as placas aparecem em degrau. Na câmera do jogo é a segunda silhueta mais legível, depois do escudo (ver [leitura na câmera](../img/leitura-camera-jogo.png)).
- **Escala e proporções.** Esboço com **1,51 m** de comprimento total, ou 86% da altura do Hunter (1,75 m). Lâmina 0,98 m e largura da placa 0,12 a 0,14 m, mais 7 cm de serra. Empunhadura 0,36 m, para as duas mãos. Guarda 0,41 m de ponta a ponta.
- **Cores.** Areia das placas `#dbb77c` e `#c4a775`, espinhos `#3a3124`, pele oliva `#7f7b57`, faixa ocre `#b16c48` e bico `#c8b087`. Todas foram amostradas nos renders reais.
- **Em uso.** Duas mãos: a direita junto à guarda e a esquerda junto ao pomo. Guarda média com a lâmina a cerca de 38° acima da horizontal e o fio voltado para o alvo.
- **Guardada.** Na diagonal das costas, com o cabo sobre o ombro direito e a ponta à altura do quadril esquerdo.

## 4. Produção

### Pontos de fixação

| Situação | Ponto | Estado atual |
|---|---|---|
| Uso (mão direita) | `WeaponSocket_Right_PvP12` (PvE v01) ou `WeaponSocket_R` (rig v13) | Existe. No clipe `guard_greatsword`, porém, o eixo do socket PvP12 aponta para trás e para cima: medido (+Z do socket) = (0,49; 0,73; −0,48). **É preciso um deslocamento de empunhadura próprio do espadão.** |
| Uso (mão esquerda) | Restrição da mão esquerda no cabo | Não existe no PvE v01. No rig v13 há `CTRL_weapon` com `Child Of` na mão esquerda, só no `.blend` (validação técnica feita, forma e rig pendentes). |
| Guardada | `Sheath_Back` (rig v13) | Ainda não existe no GLB usado pelo jogo. No esboço, a arma foi presa a `Spine02`. |

### Animações

- **Reaproveitáveis (existem no `hunter_pve_v01`).** 14 clipes `greatsword_*`: `light`, `follow`, `finish` e `heavy`, cada um com variantes `_high` e `_low`, mais `guard_greatsword` e `recover_greatsword`. Também locomoção, `combat_step_*`, `combat_dodge` e os clipes de impacto e queda. `greatsword_heavy` dura 2,4 s.
- **Faltam.**
  1. Sacar e guardar das costas.
  2. Andar e correr com a arma guardada sem que o braço atravesse a lâmina.
  3. Aproximação agachada com a arma nas costas.
  4. Golpe pesado contra criatura grande, em altura de flanco.
  5. Puxada com a serra.
  6. Soltar lâmina presa.
  7. Bloqueio de duas mãos.
- **Conferência obrigatória.** A mão esquerda dos clipes `greatsword_*` precisa ser medida contra o cabo de 0,36 m. Esses clipes foram autorados sem o modelo da arma.

### Conflitos

| Conflito | Observado no esboço | Proposta |
|---|---|---|
| Armadura | O cabo sobre o ombro direito ocupa o espaço das ombreiras largas do Set Torvardo v01 (conceito aguardando aprovação). | Reservar uma faixa diagonal livre nas costas, nos `slot`/`conflicts` da oficina. |
| Agachar | Com a coluna inclinada, a lâmina acompanha as costas e a ponta fica sobre o quadril. Não toca o chão. | Sem alteração. A conferir com armadura. |
| Andar | Na guardada (`Walking`), o braço esquerdo balança junto à lâmina na altura do quadril. | Ângulo mais vertical, ou clipe de caminhada com o braço afastado. |
| Carroça | Sentado no banco (pose provisória `sentar`), o cabo sobe acima da cabeça e encosta no arco da lona. | Proposta: armas longas viajam no compartimento da carroça (`WagonSnap.storage` já existe no protocolo) e não nas costas. |

### Leitura na câmera do jogo

A 22 m (Hunter com cerca de 84 px de altura), a serra e a largura da lâmina leem bem. A 50 m (cerca de 36 px) ainda se distingue como "lâmina larga", mas a serra desaparece.

### Orçamento de modelagem (proposta, a confirmar)

Peça rígida, sem ossos. A oficina fixa um teto provisório de 3.500 vértices para o avatar equipado. O orçamento da arma dentro desse teto fica **PENDENTE**.

## 5. Valores pendentes

Ficam todos **PENDENTES de aprovação**: dano, alcance, preparação, recuperação, peso, energia, penalidade de furtividade, durabilidade e custo da receita.

O JSON provisório já tem uma entrada `espadao` (`ataque` 8,5, `bonusPorNivel` 0,6, `alcanceM` 2,2), marcada pelo próprio arquivo como "PROVISÓRIOS … ataque/bonus sem aprovação". O servidor ignora `alcanceM` e usa 2,6 m fixos. Esses números não são referência aprovada.
