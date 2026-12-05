# Ficha 05 — Escarvesta, besta da cauda do Escarvão

**Categoria:** arma de longa distância · **Proposta de funcionamento:** besta pesada (opção A em [decisões pendentes](../decisoes-pendentes.md#d1--funcionamento-da-arma-de-longa-distância)) · **Criatura de origem:** Escarvão · **Nome:** proposta, aguarda aprovação.

> O projeto **ainda não definiu** como funciona a categoria "arma de longa distância" (ver [catálogo existente](../catalogo-existente.md#4-arma-de-longa-distância)). Esta ficha desenvolve a opção recomendada, a besta pesada. As outras opções estão em [decisões pendentes](../decisoes-pendentes.md). O nome da categoria continua **"Arma de longa distância"**.

| Etapa | Estado |
|---|---|
| Validação técnica | Esboço procedural renderizado sobre o GLB real do Hunter. Nenhum GLB de arma foi produzido. |
| Aprovação artística | **Pendente**, assim como a decisão de funcionamento da categoria. |
| Publicação | Planejamento publicado nesta branch, para revisão. |
| Integração no jogo | **Nenhuma.** |

![Prancha da Escarvesta](../img/prancha-05-escarvesta-besta-escarvao.png)

> Esboço conceitual com geometria procedural. Não é modelo de produção.

## 1. Da criatura à decisão do Hunter

| Criatura | Parte anatômica | Função na arma | Decisão do Hunter que ela sustenta |
|---|---|---|---|
| Escarvão | Cauda segmentada, com 7 ossos no rig v02 | Braços do arco da besta: segmentos de quitina com juntas de placa ventral | Guardar um tiro pesado já armado durante a aproximação |
| Escarvão | Ferrão | Ponta do virote | Tiro de abertura perfurante a partir do ponto cego |
| Escarvão | Pinça (pedipalpo) | Estribo de armar, na frente | Rearmar com o pé no estribo. É o tempo em que o Hunter fica exposto |
| Escarvão | Espinhos dos segmentos | Espinhos sobre os braços | Identidade e leitura da silhueta guardada nas costas |

**Referência visual:** `assets/models/creatures/escarvao/v02/previews/escarvao_v02_cobre_walk_side_GLTF_REAL.png` e `escarvao_v02_cobre_walk_three_quarter_GLTF_REAL.png`, renders reais do GLB v02 animado. O Build Real V04.2 usa `escarvao_cobre_rig_anim_v02.glb`. O README registra o conceito v01 aprovado, 51 ossos e cauda de 7 ossos.

### Parte visível, material confirmado e proposta

| | |
|---|---|
| Parte visível no modelo | Segmentos da cauda (braços), ferrão (virote), pinça (estribo), espinhos. |
| Material **confirmado** como obtível | **Pele de Escarvão** (`pele_escarvao`), provisório no JSON V04.2. |
| Drop **proposto** (não existe) | `segmento_cauda_escarvao` (Cauda de Escarvão), `ferrao_escarvao` (Ferrão de Escarvão), `pinca_escarvao` (Pinça de Escarvão). |
| Receita **proposta** (não existe) | Besta: cauda (6 segmentos por braço no esboço) + pinça + madeira + tendão + ferragens. Virotes, em lote: ferrão + haste. Quantidades: **PENDENTES**. |

## 2. Identidade de jogo

### Cena de caçada

Um Hunter com a Escarvesta caça uma criatura perigosa que reage ao primeiro golpe.

- **O que percebe.** A criatura está de costas, fora do alcance de golpe, e ainda não o detectou.
- **Que oportunidade espera.** O ponto cego. A Escarvesta **fica armada** durante a aproximação agachada, coisa que o arco não consegue, porque não sustenta a puxada. O Hunter avança até a distância de tiro de abertura, que fica **PENDENTE**.
- **Por que age.** Um único virote pesado e preciso abre o combate com o maior dano à distância de uma arma portátil, antes que a criatura reaja.
- **Quando recua ou se reposiciona.** Depois do disparo, rearmar com o estribo leva tempo e o deixa exposto. Se a criatura investir, o Hunter recua para trás de um aliado de frente ou troca para a arma secundária, caso o equipamento de duas armas seja aprovado. Rearma só quando está fora da linha de investida.

### Vantagem e limitação

- **Vantagem.** Tiro mais forte e mais preciso que o do arco. Pode ficar pronto durante a furtividade. Proposta: depende menos do nível de habilidade que o arco, o que é útil para Hunters novos.
- **Limitação.** Um tiro por recarga, com recarga longa e exposta. Mais pesada que o arco. Mais barulhenta que o arco e menos que o canhão. Os braços largos atrapalham em mato fechado.

### Porte, comportamento, terreno e aliados

- **Porte e comportamento.** Rende mais contra criaturas médias e grandes, perigosas, que precisam ser feridas antes do contato.
- **Terreno.** Precisa de linha de visão. Os braços de 0,80 m de envergadura pedem espaço lateral.
- **Aliados.** Papel de abertura. O "tiro de abertura" vira o sinal para a linha de frente avançar.

### Furtividade, rastreamento, armadilhas e rodeio

| Mecânica planejada | Relação com a Escarvesta |
|---|---|
| Furtividade | **Sinergia principal:** aproximar-se armado e disparar do ponto cego. Rearmar quebra a furtividade, pelo ruído e pela postura em pé. |
| Rastreamento | Sem efeito direto. |
| Armadilha + grito | Boa. Tiro pesado na janela de imobilização, a uma distância segura. |
| Rodeio montado | **Não compatível.** Um aliado pode usar o tiro de abertura para criar a janela do rodeio. |

## 3. Direção de arte

- **Silhueta.** Arco segmentado em meia-lua com espinhos, estribo em pinça na frente e coronha de madeira. Guardada nas costas com os braços para cima, forma um "T" com garras, muito legível (ver [silhuetas](../img/silhuetas-camera-jogo.png)).
- **Escala.** **1,05 m** de comprimento, 0,80 m de envergadura dos braços e virote de 0,58 m.
- **Cores.** Quitina `#4b3a2d` e `#5c4432`, juntas `#b9ad95`, pinça `#5c4432` com ponta `#3f2f22`, ferrão `#463323`, coronha `#7a5a3a`.
- **Em uso.** Coronha no ombro direito, mão direita no punho e esquerda sob a haste. Mira em pé.
- **Guardada.** Nas costas, com a boca para cima e o arco atravessado atrás dos ombros.

## 4. Produção

### Pontos de fixação

| Situação | Ponto | Estado |
|---|---|---|
| Uso | Mão direita (punho) e mão esquerda (haste) | Socket direito existe. O esquerdo só existe no rig v13. |
| Coronha no ombro | Restrição ao ombro direito (`RightArm`) | É um posicionamento da arma, não um socket. Proposta: IK de duas mãos com a arma ancorada no ombro. |
| Guardada | `Sheath_Back` | Não existe no GLB do jogo. |

### Animações

- **Reaproveitáveis.** Locomoção, desvio, impactos e morte. **Nenhum clipe de besta existe.**
- **Faltam.**
  1. Sacar das costas.
  2. Mirar, com variação de altura.
  3. Disparar, com recuo.
  4. Rearmar com o pé no estribo, a animação mais longa e a mais importante para a leitura do risco.
  5. Mirar agachado.
  6. Guardar.

### Conflitos

| Conflito | Observado | Proposta |
|---|---|---|
| Armadura | A coronha no ombro disputa espaço com a ombreira direita. Os braços nas costas cruzam a gola de crina do Set Torvardo v01. | Ombreira direita com recorte, ou coronha mais curta. Regras de `conflicts`. |
| Agachar | Guardada, a besta acompanha as costas, com a pinça acima da cabeça. | Aceitável. |
| Carroça | Sentado, a pinça e os braços passam acima da cabeça e encostam na lona. | Compartimento da carroça. |

## 5. Valores pendentes

Ficam todos **PENDENTES**: dano do virote, alcance efetivo e máximo, tempo para rearmar, velocidade do projétil, queda balística, virotes por expedição, peso, ruído do disparo e do rearme, e a escala de habilidade.
