# Luta-piloto: arumbar × sirocauro (savana)

Piloto de combate criatura contra criatura, com as disputas de território de Monster Hunter como referência. É só um par. Não deve ser multiplicado pelo catálogo antes da aprovação do responsável.

| estado | |
|---|---|
| validação técnica | feita por instrumento, sobre 40 sementes e as duas lutas gravadas (números abaixo) |
| aprovação artística | **pendente**: revisão dos vídeos pelo responsável |
| publicação | código, vídeos e medições neste branch (`feat/luta-piloto-v01`). Nenhum GLB novo. |
| integração ao jogo | **não integrado**: o servidor Rust e o cliente não foram tocados |

## Vídeos

Os vídeos estão em `labs/criaturas-v01/videos/`. Cada um mostra a luta em velocidade normal, com som, até alguns segundos depois do momento decisivo. Depois vem um replay curto: câmera lenta (0,25×) só em volta de cada golpe e velocidade normal entre eles. Um rótulo indica a velocidade.

| vídeo | semente | duração | o que mostra |
|---|---|---|---|
| `luta-acerto-s38.webm` | 38 | 32,7 s (10,6 MB) | O arumbar investe; o sirocauro percebe tarde e tenta sair da linha. O chifre pega o braço e o joga de lado, na direção do impacto. |
| `luta-erro-contra-s9.webm` | 9 | 39,9 s (13,7 MB) | O sirocauro sai da linha da investida a tempo e o chifre passa a 0,74 m. O peso leva o arumbar adiante, até frear. O sirocauro gira para o flanco e morde o flanco exposto. |
| `*-caixas.webm` | as mesmas | iguais | A mesma luta com a depuração ligada. |

Cores da depuração nos vídeos `-caixas`:
- cápsulas vermelhas: regiões vulneráveis;
- cápsulas azuis: armadura (cabeça, chifres, ombro blindado do arumbar, placas do dorso do sirocauro);
- esferas amarelas: amostras da arma (pontas e meio dos chifres, testa, focinho e mandíbula);
- caixa branca: tronco;
- esfera com seta no contato: vermelho = acerto, laranja = raspão, ciano = desvio na armadura.

### Reproduzir

Para a cena interativa, use o servidor do laboratório (`node labs/criaturas-v01/ferramentas/servir.mjs 8097`) e abra:

```
http://127.0.0.1:8097/labs/criaturas-v01/cena/?luta=arumbar,sirocauro&setor=savana&semente=38
http://127.0.0.1:8097/labs/criaturas-v01/cena/?luta=arumbar,sirocauro&setor=savana&semente=9&caixas=1
```

Para regravar (Chrome sem cabeça):

```powershell
node labs/criaturas-v01/ferramentas/medir-cena.mjs "luta=arumbar,sirocauro&setor=savana&dur=150&semente=38&replay=acerto&gravar=luta-acerto-s38" labs/criaturas-v01/luta/luta-acerto-s38.json 400
node labs/criaturas-v01/ferramentas/medir-cena.mjs "luta=arumbar,sirocauro&setor=savana&dur=150&semente=9&replay=erroContra&gravar=luta-erro-contra-s9" labs/criaturas-v01/luta/luta-erro-contra-s9.json 400
```

Outras ferramentas:
- **Varredura de sementes:** `varrer=1-40`, o resumo fica em `__metricas.varredura`.
- **Quadros de um instante:** `node labs/criaturas-v01/ferramentas/quadros-luta.mjs "<query>" <pasta> 12.2 12.6`.

A simulação usa passo fixo de 1/60 s e gerador próprio (`XorShift32`). A mesma semente dá a mesma luta na varredura, na gravação e nos quadros. A gravação confere isso: os eventos dos JSON de vídeo são idênticos aos da varredura.

## Como a luta funciona (`cena/luta.js`)

**Estilos.**
- **Arumbar** (carga, 3,5 t):
  - aproxima e encara;
  - ameaça (`lab_ameaca`) e raspa o chão (`lab_raspar`);
  - abaixa a cabeça e investe (`lab_atk_carga_chifres_erro`).
- **Sirocauro** (flanco, 2,4 t):
  - circula para as costas do arumbar e ruge;
  - quando o arumbar fica vulnerável (embalado, freando, girando, se recuperando ou de costas), vai para um ponto a 4,5 m do flanco, gira para ele e morde (`lab_atk_mordida`, perto) ou dá o bote (`lab_atk_mordida_investida`, de 1,6 a 3,8 m);
  - depois sai.

**Decisões.**
- **Distância e ângulo:** cada um decide pela folga entre os corpos e pelos ângulos entre eles.
- **Fôlego:** cada clipe gasta ou recupera fôlego. Ataques custam 0,10 a 0,32, e sem fôlego o animal não ataca.
- **Espera:** recuperação depois de cada ataque.
- **Quando investir:** o arumbar só investe se a folga prevista no contato cabe nos cerca de 5 m que a corrida cobre. Prefere o alvo exposto (de lado, atacando ou se recuperando). Diante de um sirocauro atento e de frente, pressiona ou ameaça.
- **Perceber e sair da linha:** o sirocauro percebe a investida após um tempo de reação próprio. Esse tempo cresce quando ele está de costas, girando ou concentrado no flanco. Se percebe a tempo, sai da linha com esquiva lateral ou corrida. Se percebe tarde, leva o golpe.
- **Ceder:** um animal cede o território quando a vida cai abaixo do seu limiar (arumbar 0,3, sirocauro 0,4) ou, depois de 95 s, quando é o mais ferido. Ele se afasta encarando e depois vira e vai embora. O outro ameaça uma vez e não persegue.

**Sem giro sobre as patas.**
- O rumo muda só pelos clipes: `lab_curva_esq/dir` andando e `lab_girar_esq/dir` parado, com histerese.
- Uma correção pequena (no máximo 0,2 m/s no pé mais distante) só é permitida andando.
- Andar e curvas trocam na mesma fase da passada.
- Ninguém gira no lugar encostado no outro: primeiro abre espaço.
- Recuar dá ré só para quem está de frente para o outro. De costas, o animal anda para longe.

**O contato decide.**
- Na janela ativa do clipe, as amostras da arma são varridas do quadro anterior ao atual (4 subpassos) contra as cápsulas do outro.
- As cápsulas são ajustadas por PCA aos vértices de cada osso. Caudas longas são cortadas em trechos para a ponta não ficar de fora.
- Resultado:
  - cápsula de armadura: **desvio**, sem dano;
  - vulnerável com velocidade normal ≥ mínima: **acerto**;
  - vulnerável abaixo dela: **raspão**;
  - nenhum toque: **erro**, com a folga mínima registrada.
- O dano depende da velocidade normal e da região (flanco 1, pescoço 0,9, perna 0,6, braço 0,55, cauda 0,3). Cada ataque tem um teto.
- Som, sangue, marca na pele e a seta de depuração partem do ponto de contato, na direção do golpe.
- Só a investida tem peso para desequilibrar: se o choque é de lado, o alvo é jogado para o lado do impacto. A mordida provoca só um tranco.

**Erro.** A investida que erra embala alguns passos (`lab_trote`) e freia (`lab_parar`). É a abertura que o sirocauro usa.

**Corpos.**
- Os troncos se separam por caixas orientadas (`colisao.mjs`).
- As demais partes (cabeça, pescoço, pernas e cauda) se separam por cápsulas.
- A arma nunca fica dentro do outro corpo.
- A separação vai para quem avançou sobre o outro naquele passo. Quem está parado não é arrastado.
- Durante a troca de clipes, a raiz acompanha os pés de apoio (ajuste rígido 2D), para a mistura não arrastar os pés.

**Câmera `luta`.** Fica de lado para a linha entre os dois e enquadra corpos e patas. Não deixa o terreno tapar a vista.

## Verificação por instrumento

Medições em `luta-*.json` (lutas gravadas) e `varredura-s1-40.json` (40 sementes, 110 s cada).

| medida | acerto s38 | erro + contra s9 | 40 sementes |
|---|---|---|---|
| dano sem contato | 0 | 0 | 0 |
| sobreposição dos troncos (máx.) | 0 m | 0 m | 0 m |
| sobreposição das cápsulas (máx.) | 0,004 m | 0,000 m | 0,075 m |
| pé em apoio, p95 (arumbar / sirocauro) | 0,7 / 0,4 m/s | 0,6 / 0,4 m/s | 0,3 a 0,8 / 0,3 a 1,2 m/s |
| apoio acima de 0,25 m/s (arumbar / sirocauro) | 11 % / 12 % | 10 % / 8 % | 5 a 12 % |
| pico de deslize (arumbar / sirocauro) | 11,9 / 5,8 m/s | 10,5 / 9,2 m/s | — |

Totais nas 40 sementes:

| ataque | tentativas | acerto | erro | desvio | raspão |
|---|---|---|---|---|---|
| investida | 180 | 7 | 161 | 7 | 5 |
| mordida e bote do sirocauro | 231 | 62 | 22 | 147 (armadura da cabeça) | — |

Resultado das 40 lutas:
- o sirocauro ganhou o território em 8;
- o arumbar ganhou em 1;
- 31 chegaram aos 110 s sem ninguém ir embora.

O deslize de pé tem estas origens, medidas pelo campo `porCausa`:
- empurrão da separação no momento do contato (mordida que entra no corpo, choque);
- misturas de clipe que a âncora não cobre;
- correção de rumo.

Os picos acontecem no quadro do impacto.

## Limites conhecidos (antes de levar ao catálogo)

- **Pés:** ainda há deslize nos contatos. Os picos de cerca de 10 m/s duram um quadro, quando a mordida ou o chifre é empurrado para fora do corpo. Não existe IK de pé em tempo de execução. O próximo passo é travar o pé de apoio com IK de dois ossos, em vez de arrastar a raiz.
- **Equilíbrio:** a investida acerta 4 % das vezes. A maioria das lutas termina sem ninguém ceder. O sirocauro domina porque percebe a investida a tempo quase sempre. A mordida, por sua vez, bate na cabeça blindada em 64 % das vezes. Os números de reação, alcance e custo ficam em `ESTILOS` e no topo de `perigo`/`atacar` para calibrar.
- **Onde o chifre pega:** a cabeça do arumbar fica na altura do joelho do sirocauro. Por isso a investida acerta pernas e braços, quase nunca o flanco.
- **Cápsulas aproximam a malha:** espinhos e placas finas ficam parcialmente fora. O raio usa o percentil 75 dos vértices.
- **Câmera lateral:** quando o alvo está de lado para o atacante, ele aparece de frente ou de costas para a câmera. Testei um ângulo oblíquo, mas ele escondia o arumbar atrás da cauda e tirava o empurrão do plano da tela. Voltei para a câmera lateral.
- **Som verificado só por instrumento:** os vídeos têm áudio para a escuta do responsável.
