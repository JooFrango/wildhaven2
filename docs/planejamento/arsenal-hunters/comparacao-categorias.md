# Comparação das seis categorias

Este documento compara as seis categorias oficiais e mostra como o comportamento autônomo do Hunter muda com a arma. As comparações são **relativas** (maior, menor, mais exposto). Nenhum valor de dano, alcance, peso, duração ou balanceamento foi aprovado: todos estão em [decisões pendentes](decisoes-pendentes.md#valores-numéricos-pendentes).

![As seis armas na mesma escala](img/escala-comum-seis-armas.png)

> Esboços conceituais com geometria procedural, na mesma escala. Não são modelos de produção.

## 1. Visão geral

| | Espada grande | Katana | Espada e escudo | Arco e flecha | Longa distância | Canhão |
|---|---|---|---|---|---|---|
| Arma proposta | [Placarraiz](fichas/01-placarraiz-espadao-raizauro.md) | [Foiçarra](fichas/02-foicarra-katana-varrisco.md) | [Guarda-Torva](fichas/03-guarda-torva-espada-escudo-torvardo.md) | [Mantarco](fichas/04-mantarco-arco-arraia.md) | [Escarvesta](fichas/05-escarvesta-besta-escarvao.md) (besta pesada, opção A) | [Bocarruva](fichas/06-bocarruva-canhao-garruva.md) |
| Criatura de origem | Raizauro | Varrisco | Torvardo | Arraia-de-Areia (+ Folhisco) | Escarvão | Garruva |
| Peça funcional animal | Placas dorsais = lâmina | Garra-foice = ponta | Bossa e chifres = escudo e guarda | Manto = braços do arco | Cauda = braços da besta | Crânio = boca do cano |
| Comprimento no esboço | 1,51 m | 1,01 m | 1,08 m + escudo 0,76 × 0,90 m | 1,50 m | 1,05 m | 1,48 m |
| Mãos | Duas | Duas | Uma + escudo | Duas | Duas | Duas, apoiada no chão |
| Papel no grupo | Finalizador de flanco | Perseguidor: corta a mobilidade | Linha de frente | Atirador contínuo | Tiro de abertura | Artilharia |
| Distância de uso | Corpo a corpo, um pouco maior que a espada | Corpo a corpo curto | Corpo a corpo | Longa | Média a longa | Média, posição fixa |
| Oportunidade que espera | Criatura imóvel (pastando, presa, atordoada) | O ataque da criatura, para desviar e contra-atacar | A investida, para segurá-la | Linha de visão limpa sem ser detectado | O ponto cego, já armada | Criatura em linha ou presa, terreno firme e linha de tiro livre |
| Ponto fraco | Preparação e recuperação longas | Não atravessa placas, bloqueio fraco | Dano menor, peso | Dano baixo contra blindadas, munição | Recarga longa e exposta | Imóvel, recarga longa, barulho |
| Rodeio montado | Não | Não (opção de "salto com corte") | **Sim**, é a base do código atual | Não | Não | Não |
| Leitura na câmera | Boa | **A pior** | **A melhor** | Boa | Média | Boa (a maior silhueta) |
| Clipes existentes | 14 `greatsword_*` | Nenhum próprio (base: `greatsword_*`) | 36 de espada; nenhum de escudo | Nenhum | Nenhum | Nenhum |

## 2. Espada grande × katana

As duas são de duas mãos e corpo a corpo. A diferença está **no momento em que o Hunter age**.

| | Placarraiz (espadão) | Foiçarra (katana) |
|---|---|---|
| Ritmo | Um golpe pesado e comprometido | Cortes curtos encadeados |
| Janela que espera | Criatura que **não reage**: pastando, presa na armadilha, atordoada depois de investir contra o escudo | Criatura que **ataca**: o desvio abre o flanco e a pata de apoio |
| Quando o Hunter age | Antes da criatura, quando ela não pode responder | Depois da criatura, em contra-ataque |
| Alvo ideal | Grande, lenta, blindada (placas, couro grosso) | Média e ágil, predadora ou arisca |
| Alvo ruim | Ágil e arisca: o espadão não a alcança | Blindada: a lâmina fina não corta placas |
| Habilidade de apoio | Armadilhas (a janela vem da Presa de Ferro) | Desvio (níveis 1 e 5 já confirmados) |
| Efeito proposto | Abrir placas, quebrar postura | Corte de tendão: reduz a velocidade da criatura |
| Terreno | Aberto e firme, para o giro | Tolera mato e espaço curto |
| Furtividade | Pior: a arma nas costas sobe acima da cabeça | Melhor: a saya fica no quadril |
| Carroça | Viaja no compartimento | Pode ficar no quadril |
| Animações | 14 clipes reaproveitáveis; falta medir a mão esquerda | Precisa de clipes próprios, mais rápidos |

**Resumo para decisão.** O espadão **espera** a criatura parar. A katana **provoca** a criatura e responde. Se as duas tiverem o mesmo ritmo nas animações, a categoria katana perde a identidade. Por isso a katana precisa de clipes próprios, mesmo que a postura de base venha dos `greatsword_*`.

## 3. Arco × arma de longa distância × canhão

As três atacam de longe. A diferença está no **ritmo de tiro, no preparo e no custo de ser percebido**.

| | Mantarco (arco) | Escarvesta (besta pesada, opção A) | Bocarruva (canhão) |
|---|---|---|---|
| Ritmo | Tiros seguidos | Um tiro forte por recarga | Um tiro muito forte por recarga |
| Preparo | Puxar antes de cada tiro; não sustenta a puxada | **Fica armada** durante a aproximação | Precisa ser **apoiada no bipé** antes do tiro |
| Mobilidade | Atira e recua mirando | Atira parada; rearma parada | Imóvel durante o uso |
| Dependência da habilidade | Alta (proposta) | Menor que o arco (proposta) | A definir |
| Ruído | Baixo | Médio | **Muito alto**: alerta tudo em volta |
| Furtividade | Muito boa | **A melhor para o primeiro tiro** | Ruim: o disparo encerra a furtividade do grupo |
| Alvo ideal | Presa arisca; enfraquecer antes do contato | Criatura perigosa, ferida antes que reaja | Criatura muito grande ou investidora |
| Terreno | Linha de visão; alto é melhor | Linha de visão e espaço para os braços | Chão firme e plano |
| Aliados | Atrás da linha de frente | Abre o combate e dá o sinal | Exige linha de frente **fora** da linha de tiro |
| Munição | Flechas (inventário) | Virotes (inventário) | Munição pesada; depende da decisão sobre pólvora |
| Transporte | Nas costas; na carroça, no compartimento | Nas costas; na carroça, no compartimento | **Só no compartimento da carroça** em viagem |

**Resumo para decisão.** O arco é a arma de **pressão contínua**. A arma de longa distância é a do **primeiro tiro decisivo** feito em silêncio. O canhão é a do **tiro único que muda o combate**, pago com barulho e imobilidade. A besta pesada fica entre os dois e é a única que combina furtividade com tiro forte. Por isso ela é a opção recomendada para "arma de longa distância". As alternativas estão em [D1](decisoes-pendentes.md#d1--funcionamento-da-arma-de-longa-distância).

## 4. Como o comportamento muda quando a arma muda

O jogador prepara a expedição: escolhe a arma de cada Hunter na vila e, se aprovado, a munição e o que vai na carroça. **Em campo, o Hunter decide sozinho.** A arma muda as preferências da IA, não as ordens do jogador.

A IA atual (Build Real V04.2) já escolhe entre duas estratégias: "aproximação agachada e rodeio" e "armadilha + grito". A proposta mantém essas duas e acrescenta uma terceira, **"ataque à distância"**, disponível só para as armas de projétil.

| Arma | Estratégia preferida | Distância que procura | Gatilho para agir | Gatilho para recuar ou mudar de posição |
|---|---|---|---|---|
| Espadão | Armadilha + grito; sem armadilha, flanco | Contato, pelo flanco | Criatura imóvel ou atordoada | Criatura de frente para ele; fadiga; aliado no arco do giro |
| Katana | Aproximação e espera do ataque | Contato curto | Ataque da criatura que ele desviou | Placas; bando; fadiga que impede o próximo desvio |
| Espada e escudo | Rodeio (como hoje) ou proteção do grupo | Contato, de frente | Investida contra ele ou contra um aliado | Criatura grande demais para segurar; fadiga do bloqueio |
| Arco | Ataque à distância; provocar para a armadilha | Longe | Linha de visão limpa sem ser detectado | Criatura investindo; aliado na linha de tiro; sem flechas |
| Longa distância | Aproximação agachada até a distância de tiro | Média | Ponto cego, arma já armada | Logo após o disparo, para rearmar fora da linha de investida |
| Canhão | Armadilha + grito, com o canhão já apontado | Média, posição fixa | Criatura presa ou investindo em linha reta | Criatura chegando perto; aliados entrando na linha de tiro |

Mudanças concretas na IA atual:
- **Aproximação.** Hoje todo Hunter contorna até o ponto cego e ataca a 2,6 m. Com armas de projétil, a aproximação para na distância de tiro, que fica **PENDENTE**.
- **Rodeio.** Só a espada de uma mão continua indo ao rodeio. Com espadão ou katana, a IA troca o rodeio por flanco ou armadilha. Com escudo, propõe-se guardar o escudo antes de montar.
- **Formação.** Com dois ou mais Hunters, a arma define o lugar de cada um: escudo na frente, espadão e katana nos flancos, arco e besta atrás, canhão fixo.
- **Recuo.** Cada arma tem um gatilho próprio, listado acima. Os limiares numéricos são **PENDENTES**.

## 5. Furtividade, rastreamento, armadilhas e rodeio

| | Espadão | Katana | Espada e escudo | Arco | Longa distância | Canhão |
|---|---|---|---|---|---|---|
| Furtividade (aproximação agachada) | Compatível; silhueta alta | Boa | Média | Muito boa | **Sinergia principal** | Ruim |
| Rastreamento | Sem efeito | Sem efeito | Sem efeito | Boa: a presa ferida deixa rastro | Sem efeito | Ruim: o peso reduz a velocidade |
| Armadilha + grito | **Sinergia principal** | Média | Boa | Nova sinergia: provocar com flecha | Boa | **Sinergia principal** |
| Rodeio montado | Não | Não (opção de salto com corte) | **Sim** | Não; enfraquece antes do rodeio de um aliado | Não; o tiro de abertura cria a janela | Não; incompatível com aliado montado |

Penalidades de detecção por volume ou ruído são propostas. Os valores ficam **PENDENTES**.

## 6. Leitura na câmera do jogo

Renders com a câmera do cliente V04.2 (FOV 50°, yaw π/4, pitch 0,5 rad), o Hunter real e as armas do esboço. O Hunter está sem armadura. Terreno e luz foram simplificados.

![Leitura na câmera do jogo](img/leitura-camera-jogo.png)

![Silhuetas em uso e guardadas](img/silhuetas-camera-jogo.png)

| Ordem | Em uso, a 22 m | Guardada, caminhando |
|---|---|---|
| 1 | Escudo: chifres e franja leem até a 50 m | Canhão: sobe acima da cabeça |
| 2 | Espadão: lâmina larga com serra | Escudo: placa larga nas costas |
| 3 | Canhão: tubo escuro e bipé | Espadão: cabo acima do ombro |
| 4 | Arco: curva vertical e corda | Besta: "T" com garras acima dos ombros |
| 5 | Besta: braços em meia-lua | Arco: braço acima do ombro |
| 6 | **Katana**: 1 a 2 px de lâmina a 22 m; some a 50 m | **Katana**: só a saya no quadril |

A katana precisa de reforço: tsuba e listras largas, chanfro claro na lâmina e rastro de golpe no cliente (Ficha 02). Para todas as armas, o estado **guardada** deve ser legível o bastante para o jogador reconhecer a arma de cada Hunter na expedição.
