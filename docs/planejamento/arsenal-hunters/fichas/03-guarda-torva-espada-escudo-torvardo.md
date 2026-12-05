# Ficha 03 — Guarda-Torva, espada e escudo do Torvardo

**Categoria:** espada e escudo · **Criatura de origem:** Torvardo · **Nome:** proposta, aguarda aprovação.
**Recomendada para o primeiro protótipo** (a espada primeiro e o escudo em seguida). Ver [recomendação](../README.md#recomendação-para-o-primeiro-protótipo).

| Etapa | Estado |
|---|---|
| Validação técnica | Esboço procedural renderizado sobre o GLB real do Hunter. A espada está presa ao socket real `WeaponSocket_Right_PvP12`, com o clipe real `pve1_b_sword_guard`. Nenhum GLB de arma foi produzido. |
| Aprovação artística | **Pendente.** |
| Publicação | Planejamento publicado nesta branch, para revisão. |
| Integração no jogo | **Nenhuma.** |

![Prancha da Guarda-Torva](../img/prancha-03-guarda-torva-espada-escudo-torvardo.png)

> Esboço conceitual com geometria procedural. Não é modelo de produção.

## 1. Da criatura à decisão do Hunter

| Criatura | Parte anatômica | Função na arma | Decisão do Hunter que ela sustenta |
|---|---|---|---|
| Torvardo | Escudo córneo frontal (bossa) | Umbo do escudo e placa de reforço na base da lâmina (ricasso) | Sustentar a frente: receber a investida e manter a criatura parada para os aliados |
| Torvardo | Dois chifres curvos para fora | Borda superior do escudo e guarda da espada | Prender e desviar a cabeça da criatura no bloqueio. É candidato à técnica "travar chifre" |
| Torvardo | Couro castanho | Revestimento do escudo sobre madeira e couro do cabo | Durabilidade do escudo: o valor fica **PENDENTE** |
| Torvardo | Franja da crina | Franja na borda inferior do escudo | Identidade visual em qualquer ângulo |
| Torvardo | Casco fendido | Pomo da espada em duas lobas | Contrapeso da espada de uma mão |

**Referência visual da criatura:**
- `assets/models/creatures/torvardo-v03-pilot/previews/Torvardo_v03_Preview_GLb_Real_3_Angulos.png`: render real do GLB piloto v03, **referência principal de forma** segundo o `AGENTS.md`.
- `assets/models/creatures/torvardo/torvardo-real-3d-three_quarter-v02.png`: render do modelo v02, o que o Build Real usa.

Em `creatures/species/torvardo.json` constam `approvedConcept: true` e `modelStatus: artistic_review_pending`. O conceito de armadura **Set Torvardo v01** (`assets/hunters/hunter-workshop/armor/concepts/torvardo-v01/`, aguardando aprovação) documenta a mesma anatomia: "escudo córneo frontal, dois chifres curvos para fora, juba facetada em camadas e cascos bipartidos". A Guarda-Torva usa a paleta desse conjunto, para que arma e armadura combinem caso as duas sejam aprovadas.

### Parte visível, material confirmado e proposta

| | |
|---|---|
| Parte visível no modelo | Bossa (umbo e ricasso), chifres (borda e guarda), couro (revestimento), crina (franja), casco (pomo). |
| Material **confirmado** como obtível | **Pele de Torvardo** (`pele_torvardo`), provisório no JSON V04.2. |
| Drop **proposto** (não existe) | `bossa_cornea_torvardo` (Escudo córneo de Torvardo), `chifre_torvardo` (Chifre de Torvardo), `casco_torvardo` (Casco de Torvardo), `crina_torvardo` (Crina de Torvardo). |
| Receita **proposta** (não existe) | Espada: aço + 2 pontas de chifre + casco + Pele de Torvardo. Escudo: bossa + 2 chifres + crina + Pele de Torvardo + madeira. Quantidades: **PENDENTES**. |

## 2. Identidade de jogo

### Cena de caçada

Dois Hunters caçam um Torvardo. Um leva a Guarda-Torva e o outro o Placarraiz.

- **O que percebe.** O Torvardo notou o grupo, baixou a cabeça e se prepara para investir contra o Hunter mais exposto.
- **Que oportunidade espera.** A investida. Ele não foge dela: entra entre a criatura e o aliado e fica de frente.
- **Por que age.** O escudo transforma a investida em parada. Com a criatura detida e de cabeça baixa, o aliado do espadão ganha o flanco. A espada de uma mão golpeia pescoço e paleta entre um bloqueio e outro.
- **Quando recua ou se reposiciona.** Recua quando a criatura é grande demais para a investida ser parada (a relação porte/escudo fica **PENDENTE**) ou quando a fadiga do bloqueio passa do limiar. Reposiciona-se de lado quando o aliado já está no flanco, para não ficar na linha de investida dele.

### Vantagem e limitação

- **Vantagem.** A melhor defesa do arsenal. Protege aliados, tolera erros da IA e é **a única categoria com o ataque montado do rodeio já compatível**: a espada de uma mão é a arma que o documento 08 cita.
- **Limitação.** Dano por golpe menor que o do espadão. O escudo pesa e reduz velocidade e esquiva: o laboratório já modela `penalidadeVelocidade` e `penalidadeEsquiva` como mecânica, sem valor aprovado. Contra criaturas ariscas que fogem, segurar a frente não adianta.

### Porte, comportamento, terreno e aliados

- **Porte e comportamento.** Rende mais contra criaturas que investem ou atacam de frente (predadores, herbívoros territoriais). Rende menos contra presas ariscas.
- **Terreno.** Funciona em espaço apertado. Em chão macio, o bloqueio de uma investida grande deve empurrar o Hunter, o que fica **PENDENTE**.
- **Aliados.** É o papel de frente do grupo. A IA deve preferir ficar entre a criatura e o aliado mais ferido ou mais lento.

### Furtividade, rastreamento, armadilhas e rodeio

| Mecânica planejada | Relação com a Guarda-Torva |
|---|---|
| Furtividade | Média. O escudo nas costas aumenta a silhueta, e a espada vai no quadril. A penalidade fica **PENDENTE**. |
| Rastreamento | Sem efeito direto. |
| Armadilha + grito | Boa. Ele mesmo pode gritar e receber a criatura de frente se ela desviar da armadilha. |
| Rodeio montado | **Compatível**, e é a base do código atual. Proposta: antes da aproximação agachada, a IA guarda o escudo nas costas. A mão esquerda fica livre para segurar a criatura e a direita golpeia com a espada. Guardar o escudo leva um tempo de ação que fica **PENDENTE**. |

## 3. Direção de arte

- **Silhueta.** O escudo tem os dois chifres para cima e a franja embaixo. **É a silhueta mais legível do arsenal**, ainda reconhecível a 50 m (ver [leitura na câmera](../img/leitura-camera-jogo.png)). A espada tem guarda de chifres curvos virados para a lâmina e pomo fendido.
- **Escala.** A espada mede **1,08 m**, com lâmina de 0,79 m. É quase o tamanho da espada PvP12 atual (1,07 m, medida nesta etapa), para manter o encaixe dos clipes existentes. O corpo do escudo mede 0,65 × 0,80 m com a borda. Com chifres e franja, o conjunto ocupa 0,76 × 0,90 m.
- **Cores.** Couro `#9b5e3c` e `#6a4029`, bossa `#e1c69e`, chifre `#635c4b`, `#a69c80` e `#c3b795`, crina `#4a3229`, casco `#4b4338`. Os mesmos tons do Set Torvardo v01.
- **Conjunto equipado.** Espada na mão direita e escudo no antebraço esquerdo, com o antebraço passando por duas alças verticais.
- **Guardado.** Escudo nas costas, com a face e a bossa para fora. Espada na bainha no quadril esquerdo, com ponteira de chifre.

## 4. Produção

### Pontos de fixação

| Situação | Ponto | Estado |
|---|---|---|
| Espada em uso | `WeaponSocket_Right_PvP12` (PvE v01) | **Existe e foi usado no esboço sem ajuste.** A espada tem o mesmo referencial da espada PvP12: empunhadura na origem e ponta em +Z. |
| Escudo em uso | Antebraço esquerdo | Não há socket no PvE v01. O rig v13 tem `WeaponSocket_L` (mão). Proposta: `Shield_ForeArm_L` no antebraço. |
| Escudo guardado | `Sheath_Back` (rig v13) | Não existe no GLB do jogo. |
| Espada guardada | Quadril esquerdo | Não existe. Proposta: `Sheath_Hip_L` (o mesmo da katana). |

### Animações

- **Reaproveitáveis sem nova autoria.** As 36 animações de espada do Hunter: 12 `pve1_*`, 10 `pvp12_*` e 14 `sword_*`. O cliente V04.2 já toca `pve1_b_sword_guard` em combate e `pve1_c_sword_light/heavy` como golpe. `pve1_b_sword_block` e `combat_block` servem de base para o bloqueio.
- **Faltam (escudo).**
  1. Guarda com escudo.
  2. Bloqueio de investida, com recuo e empurrão.
  3. Golpe com escudo.
  4. Passar o escudo para as costas e trazê-lo de volta.
  5. Andar com escudo.
- **Faltam (rodeio).** Saltar, segurar, equilibrar, golpear montado e cair. O documento 08 já trata essas animações como pendentes para qualquer arma.

### Conflitos

| Conflito | Observado | Proposta |
|---|---|---|
| Armadura | Os chifres do escudo, nas costas, ficam à altura das ombreiras. A bainha no quadril cruza o cinturão. | Declarar `slot` e `conflicts`. Os chifres do escudo podem ser mais curtos que os da criatura. |
| Agachar | O escudo nas costas acompanha a inclinação da coluna. A bainha aponta para trás e para baixo e a ponta fica perto da panturrilha. | Encurtar a bainha ou girá-la ao agachar. |
| Uso | Na guarda PvE real, o escudo cobre o tronco. Os chifres sobem até a linha do queixo. | Aceitável. Conferir com o capacete do Set Torvardo. |
| Carroça | Sentado, a borda do escudo e um chifre ficam acima do ombro e encostam no arco da lona. | Escudo no compartimento da carroça, ou escudo menor nas costas. |

## 5. Valores pendentes

Ficam todos **PENDENTES**: dano, chance e força de bloqueio, penalidades de velocidade e de esquiva, peso, durabilidade e tempo de guardar o escudo.

Valores que já existem e **não são referência aprovada**:
- `espada` no JSON V04.2: `ataque` 6, `bonusPorNivel` 0,5, regra portada da Alpha.
- Laboratório (`labs/hunters/config/equipamento.json`): `escudo` com `bloqueia` 0,75, `pesoKg` 4,5 e `penalidadeVelocidade` 0,04, marcados como conjunto de teste.
