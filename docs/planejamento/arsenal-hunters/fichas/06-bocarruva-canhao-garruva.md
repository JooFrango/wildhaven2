# Ficha 06 — Bocarruva, canhão do crânio da Garruva

**Categoria:** canhão · **Criatura de origem:** Garruva · **Nome:** proposta, aguarda aprovação.

| Etapa | Estado |
|---|---|
| Validação técnica | Esboço procedural renderizado sobre o GLB real do Hunter, com a pose provisória `agachar` do cliente e IK de esboço. Nenhum GLB de arma foi produzido. |
| Aprovação artística | **Pendente.** |
| Publicação | Planejamento publicado nesta branch, para revisão. |
| Integração no jogo | **Nenhuma.** |

![Prancha da Bocarruva](../img/prancha-06-bocarruva-canhao-garruva.png)

> Esboço conceitual com geometria procedural. Não é modelo de produção.

## 1. Da criatura à decisão do Hunter

| Criatura | Parte anatômica | Função na arma | Decisão do Hunter que ela sustenta |
|---|---|---|---|
| Garruva | Crânio, mandíbula e dentes | Boca do cano: o disparo sai pela mandíbula entreaberta | Disparo de alto impacto contra criaturas grandes, ou para quebrar uma investida |
| Garruva | Placas dorsais escuras e claras | Escudos sobre o cano e aros de reforço | Resistir ao disparo (identidade) |
| Garruva | Faixa vermelha da garganta | Faixa da culatra | Leitura imediata da espécie |
| Garruva | Garras | Pés do bipé | Firmar o canhão no chão antes do disparo |
| Garruva | Osso (membro) | Empunhaduras traseira e superior | Carregar e apontar |

**Referência visual:**
- `assets/models/creatures/garruva-v03-pilot/previews/Garruva_v03_Preview_GLb_Real_3_Angulos.png`: render real do GLB piloto v03, indicado pelo diretor como exemplo de forma no `AGENTS.md`.
- `assets/models/creatures/garruva/garruva-real-3d-three_quarter-v02.png`: modelo v02, o que o Build Real usa.

Em `creatures/species/garruva.json` constam `approvedConcept: true` e `modelStatus: artistic_review_pending`.

### Parte visível, material confirmado e proposta

| | |
|---|---|
| Parte visível no modelo | Crânio (boca), placas (escudos e aros), faixa vermelha (culatra), garras (pés do bipé), ossos (empunhaduras). |
| Material **confirmado** como obtível | **Pele de Garruva** (`pele_garruva`), provisório no JSON V04.2. |
| Drop **proposto** (não existe) | `cranio_garruva` (Crânio de Garruva), `placa_dorsal_garruva`, `garra_garruva`, `osso_garruva`. |
| Receita **proposta** (não existe) | Crânio + placas + 2 × 3 garras + ossos + Pele de Garruva + cano e culatra de ferro. A munição depende da decisão sobre pólvora. Quantidades: **PENDENTES**. |

## 2. Identidade de jogo

### Cena de caçada

Um grupo caça uma criatura muito grande. Um Hunter leva a Bocarruva e a carroça acompanha a expedição.

- **O que percebe.** A criatura está a distância média e o grupo ainda está fora da área de reação dela. O terreno à frente é firme.
- **Que oportunidade espera.** Tempo para **apoiar o bipé**, que fica **PENDENTE**, e linha de visão limpa sem aliados na trajetória. A melhor janela é a criatura presa na armadilha ou vindo em linha reta numa investida.
- **Por que age.** O canhão causa o maior dano de uma só ação do arsenal. Faz sentido quando um único tiro muda o combate: quebrar a investida ou reduzir muito a vida antes do contato.
- **Quando recua ou se reposiciona.** Depois do disparo a recarga é longa e o Hunter está agachado atrás de um canhão pesado. Se a criatura se aproximar, ele abandona a posição, levando o canhão se houver tempo ou deixando-o no chão, o que fica **PENDENTE**. Ele não aceita combate corpo a corpo com o canhão nas mãos.

### Vantagem e limitação

- **Vantagem.** O maior dano por ação, e efeito de área ou de impacto, se aprovado. Contra criaturas enormes, é a única arma que faz diferença num só tiro.
- **Limitação.** Precisa ser apoiada, um tiro por recarga, muito pesada. O disparo é o mais barulhento do arsenal: deve alertar e espantar criaturas num raio grande, o que conversa com a audição modelada em `gameplay/SENTIDOS-E-IA-DE-CRIATURAS.md`. Carregá-la penaliza a velocidade. Inútil contra presas ariscas, que fogem ao primeiro tiro.

### Porte, comportamento, terreno e aliados

- **Porte e comportamento.** Criaturas muito grandes ou investidoras. Nunca presas pequenas.
- **Terreno.** Precisa de chão firme e plano para o bipé. Em encosta, água ou mato fechado, a IA não apoia.
- **Aliados.** Papel de artilharia. Exige uma linha de frente que segure a criatura **fora** da linha de tiro. O risco de fogo amigo é a maior regra de IA desta categoria.

### Furtividade, rastreamento, armadilhas e rodeio

| Mecânica planejada | Relação com a Bocarruva |
|---|---|
| Furtividade | **Ruim.** Volume e ruído altos. Pode-se aproximar agachado com o canhão nas costas, mas o disparo acaba com a furtividade para todo o grupo. |
| Rastreamento | Ruim. O peso reduz a velocidade de busca. Funciona melhor em expedição de carroça, com o canhão viajando no compartimento. |
| Armadilha + grito | **Sinergia principal.** O canhão já fica apoiado e apontado para a armadilha. O grito atrai a criatura e o disparo vem na janela de imobilização. |
| Rodeio montado | **Não compatível.** E incompatível com um aliado montado na criatura (fogo amigo). |

## 3. Direção de arte

- **Silhueta.** Tubo octogonal com dentes dorsais e boca de crânio. Em uso, o bipé de pernas longas forma um "cavalete" no chão. Guardado nas costas, com a boca para cima, sobe acima da cabeça: a silhueta mais alta do arsenal.
- **Escala.** **1,48 m** de comprimento, cano de 0,17 m de diâmetro e boca de crânio de 0,27 m de largura. No esboço o bipé apoia o eixo a 0,80 m do chão.
- **Cores.** Escamas `#626353`, aros `#968d72`, escudos `#424c44`, faixa `#b5523e`, crânio `#787462`, mandíbula `#433a2f`, dentes `#e8dcb0`, olhos `#d9a531`, osso `#c4a775`.
- **Em uso.** Agachado atrás do canhão. Mão direita na empunhadura traseira de osso, esquerda na alça superior. Bipé no chão.
- **Guardado.** Nas costas, com a boca para cima e o bipé recolhido junto ao cano.

## 4. Produção

### Pontos de fixação

| Situação | Ponto | Estado |
|---|---|---|
| Uso | A arma fica **no chão**, sobre o bipé, e as mãos a seguram por IK | Não é um socket. O canhão vira um objeto do mundo durante o disparo. |
| Transporte | `Sheath_Back` | Não existe no GLB do jogo. |
| Carroça | Compartimento (`WagonSnap.storage` existe no protocolo) | Proposta para viagem. |

### Animações

- **Reaproveitáveis.** A pose provisória `agachar` do cliente como base estática, locomoção, impactos e queda. **Nenhum clipe de canhão existe.**
- **Faltam.**
  1. Tirar das costas e apoiar o bipé.
  2. Apontar, com giro limitado.
  3. Disparar, com recuo forte.
  4. Recarregar.
  5. Recolher.
  6. Andar carregando, com penalidade visual.
  7. Abandonar a posição.

### Conflitos

| Conflito | Observado | Proposta |
|---|---|---|
| Armadura | Nas costas, o cano cobre toda a coluna e disputa espaço com qualquer peça dorsal. A empunhadura traseira fica na altura da proteção de coxas. | Viagem na carroça. Nas costas, só para trechos curtos. |
| Agachar | Guardado, a boca de crânio fica acima da cabeça e a culatra perto do quadril. | Aceitável para curtas distâncias. |
| Carroça | Sentado, o crânio sobe acima da cabeça e bate no arco da lona. **É o pior caso do arsenal.** | **Obrigatório: viagem no compartimento.** |

## 5. Valores pendentes

Ficam todos **PENDENTES**:
- dano, área ou impacto, alcance;
- tempo de apoiar, de recarregar e de recolher;
- peso e penalidade de velocidade;
- raio de ruído e de alerta;
- munição por expedição;
- se pólvora existe no mundo ou se a propulsão é outra.

Não há entrada de canhão no JSON provisório.
