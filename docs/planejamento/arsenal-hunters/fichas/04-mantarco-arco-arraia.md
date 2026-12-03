# Ficha 04 — Mantarco, arco do manto da Arraia-de-Areia

**Categoria:** arco e flecha · **Criatura de origem:** Arraia-de-Areia (penas da flecha: Folhisco) · **Nome:** proposta, aguarda aprovação.

| Etapa | Estado |
|---|---|
| Validação técnica | Esboço procedural renderizado sobre o GLB real do Hunter. A pose de puxada é provisória, feita com IK de esboço. Nenhum GLB de arma foi produzido. |
| Aprovação artística | **Pendente.** |
| Publicação | Planejamento publicado nesta branch, para revisão. |
| Integração no jogo | **Nenhuma.** |

![Prancha do Mantarco](../img/prancha-04-mantarco-arco-arraia.png)

> Esboço conceitual com geometria procedural. Não é modelo de produção.

## 1. Da criatura à decisão do Hunter

| Criatura | Parte anatômica | Função na arma | Decisão do Hunter que ela sustenta |
|---|---|---|---|
| Arraia-de-Areia | Manto (asa) cartilaginoso, flexível | Braços do arco e aba central no formato da arraia vista de cima | Atirar de longe, em sequência, sem se expor |
| Arraia-de-Areia | Presas cefálicas | Descanso da flecha e pontas dos braços | Tiro preciso no ponto fraco da criatura |
| Arraia-de-Areia | Espinhos da cauda | Pontas de flecha e espinhos no dorso dos braços | Flecha perfurante para dano à distância |
| Folhisco | Penas laranja com pontas creme | Empenas da flecha | Identidade e leitura da flecha em voo |

**Referência visual:**
- `assets/models/creatures/arraia-de-areia/v03/previews/arraia-de-areia-v03-tres-vistas-animadas-GLB-real.png`: render real do GLB animado v03, o mesmo `arraia-de-areia-v03-rig-animated-LOD0.glb` que o Build Real V04.2 usa. O README da v03 registra conceito e forma v01 aprovados.
- `assets/models/creatures/folhisco/folhisco-optimized-v02-real-3d-three-quarter.png`: Folhisco, render real 3D.

### Parte visível, material confirmado e proposta

| | |
|---|---|
| Parte visível no modelo | Manto (braços e aba), presas (descanso e pontas), espinhos (dorso e flechas), penas (empenas). |
| Material **confirmado** como obtível | **Pele de Arraia-de-Areia** (`pele_arraia_de_areia`) e **Penas de Folhisco** (`penas_folhisco`), os dois provisórios no JSON V04.2. |
| Drop **proposto** (não existe) | `cartilagem_manto_arraia` (Cartilagem do manto da Arraia-de-Areia), `presa_cefalica_arraia`, `espinho_cauda_arraia`. |
| Receita **proposta** (não existe) | Arco: cartilagem do manto + 2 presas + Pele de Arraia-de-Areia + madeira + tendão. Flechas, em lote: espinho de cauda + Penas de Folhisco + haste. Quantidades: **PENDENTES**. |

## 2. Identidade de jogo

### Cena de caçada

Um Hunter com o Mantarco caça uma presa arisca e rápida, que foge ao primeiro sinal.

- **O que percebe.** A presa está num descampado sem cobertura para chegar perto. A aproximação agachada seria detectada antes do alcance de golpe.
- **Que oportunidade espera.** Uma linha de visão limpa, a presa parada e ele próprio dentro de um alcance que fica **PENDENTE**, sem ter sido detectado.
- **Por que age.** O arco causa dano sem exigir contato. A presa foge ferida e deixa rastro, que a habilidade de rastreamento reencontra.
- **Quando recua ou se reposiciona.** Quando a criatura investe contra ele, o Hunter recua mantendo distância e atira de novo. Quando um aliado entra na linha de tiro, ele se desloca de lado em vez de atirar. Sem flechas, troca de arma ou sai do combate.

### Vantagem e limitação

- **Vantagem.** Dano à distância, tiro contínuo, arma leve. Quase não penaliza a furtividade: o arco é silencioso comparado à besta e ao canhão.
- **Limitação.** Dano por flecha baixo contra criaturas grandes e blindadas. Depende de munição, que é inventário. Exige as duas mãos, linha de visão e tempo de puxada. Não segura a frente.

### Porte, comportamento, terreno e aliados

- **Porte e comportamento.** Rende mais contra presas ariscas e criaturas médias, e para enfraquecer criaturas grandes antes do contato.
- **Terreno.** Pede linha de visão. Terreno alto dá vantagem. Mato fechado bloqueia o tiro.
- **Aliados.** Fica atrás da linha de frente. A IA precisa checar a linha de tiro, porque fogo amigo só existirá se for aprovado.

### Furtividade, rastreamento, armadilhas e rodeio

| Mecânica planejada | Relação com o Mantarco |
|---|---|
| Furtividade | **Muito boa.** Atirar sem ser percebido mantém a vantagem. Falta uma pose de tiro agachado ou ajoelhado. |
| Rastreamento | Boa. A presa ferida em fuga deixa rastro. Se o rastro de sangue for aprovado, liga-se a esta arma. |
| Armadilha + grito | **Sinergia nova proposta:** "provocar à distância". Em vez do grito, uma flecha atrai a criatura para a armadilha. Depois o Hunter atira na janela de imobilização sem precisar chegar perto. |
| Rodeio montado | **Não compatível** (duas mãos). Serve para enfraquecer a criatura antes do rodeio de um aliado. |

## 3. Direção de arte

- **Silhueta.** Arco recurvo com uma aba central em losango, que lembra a arraia vista de cima. Espinhos no dorso dos braços. Na câmera, a curva do arco e a corda puxada dão a segunda melhor leitura entre as armas de distância, depois do canhão (ver [leitura na câmera](../img/leitura-camera-jogo.png)).
- **Escala.** Arco de **1,50 m** (84% da altura do Hunter) e flecha de 0,78 m. A puxada do esboço é de 0,65 m, medida entre o punho e o ponto de encaixe.
- **Cores.** Manto `#4e3325` com ventre `#8f8074`, presas `#a88a5a`, espinhos `#2e221a`, empenas `#7e3117` com pontas `#94886c` (Folhisco).
- **Em uso.** Corpo de lado para o alvo, braço esquerdo estendido segurando o arco e a mão direita ancorada sob o queixo.
- **Guardado.** Arco na diagonal das costas, com o braço superior sobre o ombro direito. Aljava de pele de arraia nas costas, do lado direito, com as empenas acima do ombro.

## 4. Produção

### Pontos de fixação

| Situação | Ponto | Estado |
|---|---|---|
| Arco em uso | Mão **esquerda** | O PvE v01 não tem socket na mão esquerda. O rig v13 tem `WeaponSocket_L` (em revisão). |
| Corda e flecha | Mão direita | O socket direito existe, mas a corda precisa de um vértice ou osso seguindo a mão, um efeito no cliente. |
| Guardado | `Sheath_Back` + ponto da aljava | Não existem no GLB do jogo. |

### Animações

- **Reaproveitáveis.** Só locomoção, `combat_dodge`, impactos, queda e morte. **Nenhum clipe de arco existe.**
- **Faltam (todos).**
  1. Sacar o arco.
  2. Pegar a flecha.
  3. Encaixar.
  4. Puxar e mirar, com variação de altura do alvo.
  5. Soltar.
  6. Tiro agachado ou ajoelhado.
  7. Recuar mirando.
  8. Guardar.
- **Rig.** Mira em direções diferentes pede IK de braço e cabeça no cliente. O rig v13 tem IK de braço no `.blend`, mas não exporta controles: o GLB leva FK amostrado.

### Conflitos

| Conflito | Observado | Proposta |
|---|---|---|
| Armadura | A puxada passa a mão direita junto ao rosto, onde fica a máscara integral do Set Torvardo v01. Ombreiras largas limitam o braço esquerdo estendido. | Ponto de ancoragem lateral, e regras de `conflicts` entre arco e capacete fechado. |
| Agachar | Arco e aljava acompanham as costas. O braço superior do arco sobe acima do ombro. | Aceitável. |
| Carroça | Sentado, o braço superior do arco e as empenas passam acima da cabeça e encostam no arco da lona. | Arco no compartimento, ou desmontável (encordoar no destino). |

## 5. Valores pendentes

Ficam todos **PENDENTES**: dano por flecha, alcance efetivo e máximo, tempo de puxada, cadência, velocidade da flecha, queda balística, flechas por expedição, recuperação de flechas, peso, ruído e penalidade de detecção. Não há entrada de arco no JSON provisório.
