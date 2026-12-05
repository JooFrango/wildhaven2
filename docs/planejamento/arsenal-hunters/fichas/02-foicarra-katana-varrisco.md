# Ficha 02 — Foiçarra, katana da garra-foice do Varrisco

**Categoria:** katana de duas mãos · **Criatura de origem:** Varrisco · **Nome:** proposta, aguarda aprovação.

| Etapa | Estado |
|---|---|
| Validação técnica | Esboço procedural renderizado sobre o GLB real do Hunter. Nenhum GLB de arma foi produzido. |
| Aprovação artística | **Pendente.** |
| Publicação | Planejamento publicado nesta branch, para revisão. |
| Integração no jogo | **Nenhuma.** |

![Prancha da Foiçarra](../img/prancha-02-foicarra-katana-varrisco.png)

> Esboço conceitual com geometria procedural. Não é modelo de produção.

## 1. Da criatura à decisão do Hunter

| Criatura | Parte anatômica | Função na arma | Decisão do Hunter que ela sustenta |
|---|---|---|---|
| Varrisco | Garra-foice do pé, curva e afiada, "usada no ataque e na imobilização da presa" segundo a arte conceitual | Ponta (kissaki) curva e escura, encaixada no aço | Corte de tendão: depois de um desvio, o Hunter corta a pata de apoio para tirar velocidade da criatura |
| Varrisco | Crista de espinhos da cabeça | Tsuba radial de penas da crista | Aparar com a guarda; reconhecimento da espécie à distância curta |
| Varrisco | Couro listrado da cauda | Couro da tsuka e da saya, em faixas | A listra torna a katana legível nas costas e no quadril, onde a lâmina fina some |

**Referência visual:** `assets/models/creatures/varrisco/referencias/varrisco-arte-conceitual.webp`. É a arte conceitual de referência, a mesma que o gameplay V04.2 aponta em `arteConceitual`, com o detalhe "GARRA EM FOICE". O modelo `assets/models/creatures/varrisco/v11/varrisco-animated-v11-LOD0.glb` é o usado no Build Real V04.2, mas `creatures/species/varrisco.json` marca `status: asset_in_review_not_integrated`.

### Parte visível, material confirmado e proposta

| | |
|---|---|
| Parte visível no modelo | Garra (ponta), crista (tsuba), listras da cauda (tsuka e saya). |
| Material **confirmado** como obtível | **Pele de Varrisco** (`pele_varrisco`), provisório no JSON V04.2. |
| Drop **proposto** (não existe) | `garra_foice_varrisco` (Garra-foice de Varrisco), `penas_crista_varrisco` (Penas da crista de Varrisco). |
| Receita **proposta** (não existe) | Garra-foice + penas da crista + Pele de Varrisco + aço. Quantidades: **PENDENTES**. |

Pela ficha da espécie, o Varrisco tem 2,7 a 3,1 m de comprimento. A garra real deve ter entre 12 e 16 cm, e o esboço usa uma ponta de 0,18 m. **A medida da garra precisa ser conferida no GLB v11 antes da modelagem.**

## 2. Identidade de jogo

### Cena de caçada

Um Hunter com a Foiçarra caça um predador ágil de porte médio no capim alto.

- **O que percebe.** A criatura o viu e prepara o bote. Ela é rápida demais para ser alcançada com um espadão.
- **Que oportunidade espera.** O próprio ataque da criatura. Com Desvio confirmado (nível 1: jogar-se no chão; nível 5: rolar e esperar 3 s), a katana troca a espera passiva por um contra-ataque.
- **Por que age.** Depois do desvio, a criatura fica de lado e com a pata de apoio exposta. Um corte rápido de duas mãos ali reduz a velocidade dela para os aliados.
- **Quando recua ou se reposiciona.** Contra placas (Raizauro), a lâmina fina não corta. Diante de um bando, o Hunter recua até ter só um adversário de frente, e também quando a fadiga impede o próximo desvio.

### Vantagem e limitação

- **Vantagem.** Preparação curta, cortes encadeados e boa resposta a criaturas rápidas. É mais leve que o espadão.
- **Limitação.** Dano por golpe menor. Não atravessa placas. Expõe o Hunter mais que a espada com escudo, porque o bloqueio é fraco. Não serve para o rodeio montado na versão inicial.

### Porte, comportamento, terreno e aliados

- **Porte e comportamento.** Rende mais contra criaturas médias e ágeis, predadoras ou ariscas. Rende menos contra blindadas e muito grandes.
- **Terreno.** Tolera mato e espaço curto melhor que o espadão, porque o golpe é mais curto.
- **Aliados.** Papel de perseguidor. Corta a mobilidade para que arco, besta ou espadão finalizem.

### Furtividade, rastreamento, armadilhas e rodeio

| Mecânica planejada | Relação com a Foiçarra |
|---|---|
| Furtividade | Boa. A saya fica no quadril e não sobe acima da cabeça: é a menor silhueta entre as armas de duas mãos. |
| Rastreamento | Sem efeito direto. Uma técnica candidata é "saque com corte" ao surpreender uma criatura no rastro, a decidir com o catálogo de 20 técnicas. |
| Armadilha + grito | Média. Útil para finalizar, mas o espadão aproveita melhor a janela. |
| Rodeio montado | **Não compatível na versão inicial** (duas mãos). Opção para decisão: técnica de "salto com corte" sem montar, ou seja, saltar, cortar e sair. Ver [decisões pendentes](../decisoes-pendentes.md). |

## 3. Direção de arte

- **Silhueta.** Lâmina fina e curva que termina num gancho escuro. Tsuba radial e listras alternadas.
- **Leitura.** É a **pior leitura do arsenal na câmera do jogo**: a 22 m a lâmina tem 1 a 2 px de espessura e a 50 m some. Por isso a identidade foi posta em elementos largos, a tsuba de crista e as listras da tsuka e da saya. Para a produção, propõe-se um rastro de golpe (efeito no cliente) e uma lâmina com chanfro claro.
- **Escala.** Esboço com **1,01 m** no total: tsuka 0,27 m, lâmina com garra 0,72 m. Curvatura no dorso de cerca de 4,5 cm em 0,70 m.
- **Cores.** Ocre `#af6e39` com listra `#433631`, crista `#9a502b` e `#6f3724`, aço `#a9adb0`, garra `#796551` e `#36241f`. A paleta é a mesma da arte conceitual.
- **Em uso.** Duas mãos juntas na tsuka, com a direita junto à tsuba. Guarda média com o fio voltado para baixo e para a frente.
- **Guardada.** Saya no quadril esquerdo, fio para cima, cabo para a frente.

## 4. Produção

### Pontos de fixação

| Situação | Ponto | Estado |
|---|---|---|
| Uso | Socket da mão direita + restrição da mão esquerda | Ver Ficha 01: há o mesmo problema de eixo nos clipes de duas mãos. |
| Guardada | Quadril esquerdo, preso a `Hips` | **Não existe socket de quadril** no PvE v01 nem no rig v13, que só tem `Sheath_Back`. É preciso propor `Sheath_Hip_L`. |

### Animações

- **Reaproveitáveis.** Os 14 clipes `greatsword_*` servem como base de postura, passos e guarda. É preciso reajustar o tempo, porque a katana é mais rápida. Também `combat_dodge`, `pve1_b_sword_dodge_left/right` (desvio) e locomoção.
- **Faltam.**
  1. Saque do quadril, com ou sem corte.
  2. Embainhar.
  3. Cortes rápidos de duas mãos (leve, encadeado, finalização).
  4. Corte de tendão baixo.
  5. Contra-ataque depois de desvio.
  6. Guarda e passos próprios da katana.

### Conflitos

| Conflito | Observado | Proposta |
|---|---|---|
| Armadura | A saya no quadril pode cruzar a proteção de coxas e o cinturão (peças do Set Torvardo v01, conceito). | Declarar um slot de quadril e conflito com "cintura" no catálogo da oficina. |
| Agachar | Na aproximação agachada, a ponta da saya sobe para trás e o cabo avança sobre a coxa esquerda. | Inclinar mais a saya, ou girá-la ao agachar (pode ficar só na apresentação). |
| Carroça | Sentado, a saya fica junto à lateral do banco e o cabo avança sobre a coxa. Não sobe acima da lona. | Aceitável. Conferir a colisão com a lateral da carroça na produção. |

## 5. Valores pendentes

Ficam todos **PENDENTES**: dano, alcance, preparação, recuperação, peso, energia, chance de corte de tendão, duração do efeito de lentidão e custo. Não há entrada de katana no JSON provisório.
