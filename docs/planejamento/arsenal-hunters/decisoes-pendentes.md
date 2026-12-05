# Decisões que precisam de aprovação

Cada decisão traz as opções e uma recomendação. Nada foi implementado. **A produção dos modelos 3D só começa depois da aprovação do diretor.**

| # | Decisão | Recomendação |
|---|---|---|
| [D1](#d1--funcionamento-da-arma-de-longa-distância) | Como funciona a "arma de longa distância" | Besta pesada |
| [D2](#d2--destino-da-lança-legada) | O que fazer com a lança, que existe mas não é categoria | Manter como está até as seis categorias entrarem |
| [D3](#d3--quantas-armas-o-hunter-leva) | Quantas armas o Hunter leva na expedição | Principal + secundária curta |
| [D4](#d4--katana-e-rodeio) | Katana e rodeio | Sem rodeio na versão inicial |
| [D5](#d5--escudo-nas-costas-antes-do-rodeio) | Escudo nas costas antes do rodeio | Sim |
| [D6](#d6--armas-longas-viajam-na-carroça) | Armas longas viajam na carroça | Sim |
| [D7](#d7--fogo-amigo) | Fogo amigo | A IA evita; o dano a aliados fica para depois |
| [D8](#d8--pólvora-e-propulsão-do-canhão) | Pólvora e propulsão do canhão | Decisão de mundo do diretor |
| [D9](#d9--nomes) | Nomes das armas e dos itens | Aprovar ou trocar |
| [D10](#d10--partes-de-criaturas-como-itens) | Partes de criaturas como itens novos | Aprovar o princípio; quantidades depois |
| [D11](#d11--sockets-novos-e-base-de-rig) | Sockets novos e base de rig | Três sockets novos; decidir PvE v01 ou rig v13 |
| [D12](#d12--penalidades-de-furtividade-e-ruído) | Penalidades de furtividade e ruído por arma | Sim, como mecânica |
| [D13](#d13--estratégia-ataque-à-distância) | Nova estratégia "ataque à distância" | Sim |
| [D14](#d14--fadiga-do-hunter) | Fadiga do Hunter | Avaliar junto com o combate |
| [D15](#d15--efeitos-especiais-das-armas) | Efeitos especiais (corte de tendão, rastro de sangue, abrir placas) | Um efeito por arma, no máximo |
| [D16](#d16--arma-do-primeiro-protótipo) | Arma do primeiro protótipo | Espada da Guarda-Torva |

## D1 — Funcionamento da arma de longa distância

O projeto **não define** esta categoria (ver [catálogo](catalogo-existente.md#4-arma-de-longa-distância)). O nome **"Arma de longa distância"** continua o mesmo em qualquer opção. A escolha precisa diferenciar a categoria do arco e do canhão.

| Opção | Como funciona | Peça animal funcional | Identidade frente ao arco e ao canhão | Riscos |
|---|---|---|---|---|
| **A. Besta pesada** (recomendada; [Ficha 05](fichas/05-escarvesta-besta-escarvao.md)) | Fica armada; um tiro forte e preciso; recarga longa com estribo | Cauda do Escarvão = braços da besta | **Tiro de abertura furtivo.** O arco não sustenta a puxada; o canhão é barulhento e imóvel | Pouco distinta do arco se o tiro não for claramente mais forte |
| B. Arpão com corda | Dispara um arpão preso por corda; prende ou puxa a criatura | Presa, ferrão ou espinho como ponta; tendão como corda | **Controle:** prende a criatura para os aliados. Ninguém mais faz isso | Física de corda no cliente; regra de "preso" para criaturas grandes; conflita com armadilhas |
| C. Mosquete de caça | Arma de fogo leve; tiro forte; recarga longa | Osso ou chifre na coronha; o cano é de metal, e a parte animal fica decorativa | Tiro forte portátil | Depende de pólvora (D8); a parte animal tende a virar troféu, o que a regra proíbe |
| D. Zarabatana | Dardo silencioso com efeito (sono, lentidão, veneno) | Osso oco ou espinho como tubo; ferrão como dardo | **Efeito em vez de dano.** Silenciosa | Precisa de sistema de efeitos e de alcance curto, que lembra mais "furtividade" do que "longa distância" |

**Recomendação:** A, besta pesada. É a única que cumpre a regra da parte animal funcional sem depender de outras decisões, combina com a furtividade já existente e tem um papel claro entre o arco e o canhão. A opção B é a alternativa com identidade mais forte, mas pede sistemas novos.

## D2 — Destino da lança legada

A lança existe nos dados provisórios do V04.2 (`lanca`), no painel de equipamento do cliente e em 17 clipes `spear_*`, mas não está entre as seis categorias oficiais.

- **Opção 1 (recomendada):** mantê-la como está, provisória, até as seis categorias entrarem no jogo. Depois, decidir se sai ou se vira categoria.
- Opção 2: tirá-la do painel de equipamento já.
- Opção 3: torná-la uma sétima categoria.

## D3 — Quantas armas o Hunter leva

Hoje o Hunter tem uma única arma (`arma: String`).

- Opção 1: uma arma, como hoje.
- **Opção 2 (recomendada):** arma principal + uma secundária curta (espada ou katana). Resolve o problema das armas de recarga longa: depois do tiro, a besta ou o canhão podem trocar para a secundária em vez de só recuar.
- Opção 3: principal nas mãos + outras no compartimento da carroça, trocadas no acampamento.

O limite de peso fica **PENDENTE** em qualquer opção.

## D4 — Katana e rodeio

O rodeio do documento 08 pede uma arma de uma mão. A katana é de duas.

- **Opção 1 (recomendada):** sem rodeio na versão inicial. A IA com katana troca o rodeio por aproximação e contra-ataque.
- Opção 2: técnica "salto com corte": saltar, cortar e sair, sem montar. Precisa de clipes novos e de regra própria.
- Opção 3: katana em uma mão durante o rodeio. Contraria a categoria "duas mãos".

## D5 — Escudo nas costas antes do rodeio

**Recomendação: sim.** Antes da aproximação agachada para o rodeio, a IA guarda o escudo nas costas. A mão esquerda fica livre para segurar a criatura. Guardar o escudo leva um tempo de ação **PENDENTE**.

## D6 — Armas longas viajam na carroça

Nos esboços, toda arma longa nas costas bate no arco da lona quando o Hunter está sentado na carroça: espadão, escudo, arco, besta e, no pior caso, canhão.

- **Opção 1 (recomendada):** essas armas viajam no compartimento da carroça (`Wagon.storage` já existe) e voltam às costas no desembarque. A katana e a espada ficam no quadril.
- Opção 2: armas menores, ou desmontáveis (arco desencordoado).
- Opção 3: aceitar a interpenetração com a lona.

## D7 — Fogo amigo

- **Opção 1 (recomendada):** a IA nunca dispara com aliado na linha de tiro nem gira o espadão com aliado no arco do golpe. Dano a aliados não existe por enquanto.
- Opção 2: fogo amigo real, com dano. Mais tensão, mas pede uma IA muito confiável.

## D8 — Pólvora e propulsão do canhão

O canhão precisa de uma propulsão. Não há pólvora definida no mundo.

- Opção 1: pólvora existe (receita, perigo, ruído).
- Opção 2: propulsão de origem animal (gás, glândula, tensão de tendão), coerente com o arsenal feito de criaturas.
- Opção 3: propulsão mecânica (contrapeso ou mola), mais lenta.

**Decisão de mundo do diretor.** Afeta também a opção C de D1.

## D9 — Nomes

| Categoria | Nome proposto | Origem do nome |
|---|---|---|
| Espada grande | Placarraiz | Placa + Raizauro |
| Katana | Foiçarra | Foice + garra |
| Espada e escudo | Guarda-Torva | Guarda + Torvardo |
| Arco e flecha | Mantarco | Manto + arco |
| Arma de longa distância | Escarvesta | Escarvão + besta |
| Canhão | Bocarruva | Boca + Garruva |

Os nomes dos itens propostos (por exemplo, `chifre_torvardo`) estão em cada ficha.

## D10 — Partes de criaturas como itens

Hoje cada espécie dá só **pele e carne**; o Folhisco dá penas. As armas pedem partes específicas: placas, chifres, garras, crânio, cauda, cartilagem.

- **Recomendação:** aprovar o princípio de que espécies caçadas deixam partes anatômicas como itens. Quantidades, chances, receitas e custos ficam **PENDENTES** e são decisão de economia.
- Cada parte proposta corresponde a uma parte **visível** no modelo aprovado da criatura.

## D11 — Sockets novos e base de rig

- Sockets propostos: `Sheath_Hip_L` (quadril), `Shield_ForeArm_L` (antebraço do escudo) e `Quiver_Back_R` (aljava).
- **Base de rig:** a produção das armas pode seguir o PvE v01, que o jogo usa hoje, ou o rig v13, que tem `WeaponSocket_L` e `Sheath_Back`, mas ainda não foi aprovado e não tem clipes de jogo. O protótipo (espada) funciona com o PvE v01 sem mudanças.

## D12 — Penalidades de furtividade e ruído

**Recomendação:** aprovar como mecânica que o volume da arma guardada e o ruído do golpe ou do disparo afetam a detecção. As fichas propõem só a ordem relativa:
- disparo: arco mais silencioso que a besta, e a besta mais silenciosa que o canhão, o mais barulhento do arsenal;
- volume guardado: a katana tem a menor silhueta; espadão, escudo, besta e canhão sobem acima dos ombros ou da cabeça.

Os valores ficam **PENDENTES**.

## D13 — Estratégia "ataque à distância"

**Recomendação:** acrescentar uma terceira estratégia autônoma, ao lado de "aproximação agachada e rodeio" e "armadilha + grito", disponível só para armas de projétil. Inclui a variação "provocar com flecha": atrair a criatura para a armadilha com um tiro em vez do grito.

## D14 — Fadiga do Hunter

Várias fichas usam fadiga como gatilho de recuo (espadão, katana, escudo). **Ela não existe no código.** Decidir se entra como mecânica; sem ela, o recuo usa só vida e posição.

## D15 — Efeitos especiais das armas

Propostos nas fichas: corte de tendão (katana, reduz a velocidade), rastro de sangue (arco, presa ferida mais fácil de rastrear), abrir placas (espadão), imobilização pelo canhão. **Recomendação:** no máximo um efeito por arma, e só depois do protótipo.

## D16 — Arma do primeiro protótipo

**Recomendação: espada da Guarda-Torva** (ver [README](README.md#recomendação-para-o-primeiro-protótipo)).

## Valores numéricos pendentes

Nenhum destes valores tem referência aprovada. Todos estão **PENDENTES**.

| Valor | Espadão | Katana | Espada e escudo | Arco | Longa distância | Canhão |
|---|---|---|---|---|---|---|
| Dano | PENDENTE | PENDENTE | PENDENTE | PENDENTE (por flecha) | PENDENTE (por virote) | PENDENTE |
| Alcance | PENDENTE | PENDENTE | PENDENTE | PENDENTE (efetivo e máximo) | PENDENTE (efetivo e máximo) | PENDENTE |
| Preparo | PENDENTE | PENDENTE | — | PENDENTE (puxada) | — | PENDENTE (apoiar o bipé) |
| Recuperação ou cadência | PENDENTE | PENDENTE | PENDENTE | PENDENTE | — | — |
| Recarga | — | — | — | — | PENDENTE (rearmar) | PENDENTE |
| Bloqueio | — | — | PENDENTE (chance e força) | — | — | — |
| Peso | PENDENTE | PENDENTE | PENDENTE | PENDENTE | PENDENTE | PENDENTE |
| Penalidade de velocidade ou esquiva | PENDENTE | PENDENTE | PENDENTE | PENDENTE | PENDENTE | PENDENTE |
| Munição por expedição | — | — | — | PENDENTE | PENDENTE | PENDENTE |
| Ruído e raio de alerta | PENDENTE | PENDENTE | PENDENTE | PENDENTE | PENDENTE | PENDENTE |
| Penalidade de furtividade | PENDENTE | PENDENTE | PENDENTE | PENDENTE | PENDENTE | PENDENTE |
| Durabilidade | PENDENTE | PENDENTE | PENDENTE (escudo) | PENDENTE | PENDENTE | PENDENTE |
| Receita e custo | PENDENTE | PENDENTE | PENDENTE | PENDENTE | PENDENTE | PENDENTE |
| Escala da habilidade (1–20) | PENDENTE | PENDENTE | PENDENTE | PENDENTE | PENDENTE | PENDENTE |

Valores que **já existem** no repositório e **não são referência aprovada**:
- JSON V04.2 (`gameplay-provisorio-v04.json`): `espada` ataque 6 e bônus 0,5; `lanca` 5, 0,45 e `alcanceM` 2,6; `espadao` 8,5, 0,6 e `alcanceM` 2,2. O próprio arquivo diz que nenhum número é regra aprovada.
- Servidor: alcance de 2,6 m e recarga de 1,2 s fixos, portados da Alpha.
- Laboratório (`labs/hunters/config/equipamento.json`): `escudo` com `bloqueia` 0,75, `pesoKg` 4,5 e `penalidadeVelocidade` 0,04, marcados como conjunto de teste.

As medidas dos esboços (comprimentos, larguras) são **propostas de forma**, sujeitas à aprovação artística. Não são valores de gameplay.

## Aprovações artísticas pendentes

Para cada uma das seis armas: forma, silhueta, escala, paleta, parte animal usada e posição guardada. As pranchas estão nas [fichas](README.md#fichas). Depois da aprovação, cada arma segue o fluxo do `AGENTS.md`: blockout GLB reimportado e três renders reais, aprovação da forma, refinamento e LODs.
