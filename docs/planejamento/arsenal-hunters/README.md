# Arsenal dos Hunters: planejamento

Planejamento das seis categorias oficiais de armas dos Hunters:
- a identidade visual de cada arma;
- como o Hunter autônomo decide usá-la numa caçada;
- o que é preciso para modelar e animar cada peça.

**A produção dos modelos 3D começa só depois da aprovação do diretor.** Esta etapa não produziu nenhum GLB de arma e não alterou mapa, modelos existentes, servidor, cliente ou dados.

## Estado desta etapa

| Etapa | Estado |
|---|---|
| Validação técnica | Esboços procedurais renderizados sobre os GLBs reais do Hunter (`hunter_pve_v01.glb`, o que o servidor V04.2 entrega) e da carroça (`carroca_v02.glb`). A espada foi presa ao socket real, com o clipe real de guarda. As imagens são reproduzíveis com [`fonte/gerar.sh`](fonte/README.md). **Nenhum GLB de arma foi produzido.** |
| Aprovação artística | **Pendente** para as seis armas. Ver [decisões pendentes](decisoes-pendentes.md). |
| Publicação | Este planejamento, publicado na branch `claude/wildhaven-hunters-arsenal-kbhn36` para revisão, sem merge. |
| Integração no jogo | **Nenhuma.** O plano de integração está em [animação e integração Rust](animacao-e-integracao-rust.md). |

## Índice

1. [Catálogo do que já existe](catalogo-existente.md): armas, clipes, sockets, espada e empunhadura do rodeio, situação da arma de longa distância e criaturas de origem.
2. [Comparação das seis categorias](comparacao-categorias.md): espadão × katana; arco × longa distância × canhão; como o comportamento muda com a arma; furtividade, rastreamento, armadilhas e rodeio; leitura na câmera.
3. [Fichas das seis armas](#fichas).
4. [Plano de animação e integração Rust](animacao-e-integracao-rust.md): clipes, sockets, conflitos, ordem de produção, `WeaponDef`, estado por Hunter, entradas da IA, eventos do cliente, memória e migração.
5. [Decisões que precisam de aprovação](decisoes-pendentes.md), com a tabela de valores pendentes.
6. [Recomendação para o primeiro protótipo](#recomendação-para-o-primeiro-protótipo).
7. [Fontes dos esboços](fonte/README.md).

## Fichas

Cada ficha liga criatura → parte → função → decisão do Hunter, separa parte visível, material confirmado e drop proposto, e traz a cena de caçada, a direção de arte, os pontos de fixação, as animações, os conflitos e os valores pendentes.

| | Categoria | Arma proposta | Criatura de origem | Parte animal funcional |
|---|---|---|---|---|
| <img src="img/prancha-01-placarraiz-espadao-raizauro.png" width="240" alt="Prancha 01"> | Espada grande de duas mãos | [Placarraiz](fichas/01-placarraiz-espadao-raizauro.md) | Raizauro | Placas dorsais formam a lâmina |
| <img src="img/prancha-02-foicarra-katana-varrisco.png" width="240" alt="Prancha 02"> | Katana de duas mãos | [Foiçarra](fichas/02-foicarra-katana-varrisco.md) | Varrisco | Garra-foice forma a ponta |
| <img src="img/prancha-03-guarda-torva-espada-escudo-torvardo.png" width="240" alt="Prancha 03"> | Espada e escudo | [Guarda-Torva](fichas/03-guarda-torva-espada-escudo-torvardo.md) | Torvardo | Bossa e chifres formam o escudo e a guarda |
| <img src="img/prancha-04-mantarco-arco-arraia.png" width="240" alt="Prancha 04"> | Arco e flecha | [Mantarco](fichas/04-mantarco-arco-arraia.md) | Arraia-de-Areia (+ Folhisco) | Manto forma os braços do arco |
| <img src="img/prancha-05-escarvesta-besta-escarvao.png" width="240" alt="Prancha 05"> | Arma de longa distância | [Escarvesta](fichas/05-escarvesta-besta-escarvao.md) (besta pesada, opção A de [D1](decisoes-pendentes.md#d1--funcionamento-da-arma-de-longa-distância)) | Escarvão | Cauda segmentada forma os braços da besta |
| <img src="img/prancha-06-bocarruva-canhao-garruva.png" width="240" alt="Prancha 06"> | Canhão | [Bocarruva](fichas/06-bocarruva-canhao-garruva.md) | Garruva | Crânio forma a boca do cano |

Nenhuma arma repete outra com só troca de troféu ou de cor: cada uma tem uma silhueta, uma empunhadura e uma decisão de caça próprias.

Imagens comparativas:
- [As seis armas na mesma escala](img/escala-comum-seis-armas.png)
- [Leitura na câmera do jogo, a 22 m e a 50 m](img/leitura-camera-jogo.png)
- [Silhuetas em uso e guardadas](img/silhuetas-camera-jogo.png)

### Como as pranchas foram feitas

- As armas são **esboços conceituais** de geometria facetada procedural ([`fonte/armas.js`](fonte/armas.js)). Servem para conferir silhueta, escala, paleta, fixação e conflitos. **Não são modelos de produção nem renders de GLB de arma.**
- O Hunter e a carroça das pranchas são os **GLBs reais** do repositório. As poses de combate usam clipes reais do Hunter. As poses `agachar` e `sentar` são as poses provisórias do cliente V04.2.
- As referências das criaturas são recortes dos renders reais e da arte conceitual que já estão no repositório. O caminho de cada uma está na ficha.
- As cores foram amostradas nesses renders.

## Recomendação para o primeiro protótipo

**Espada da Guarda-Torva** (Ficha 03), seguida do escudo.

Motivos:
1. **Não precisa de animação nova.** O Hunter já tem 36 clipes de espada, e o cliente V04.2 já toca três deles em combate.
2. **Não precisa de socket novo.** No esboço, a espada foi presa ao `WeaponSocket_Right_PvP12` real sem nenhum ajuste, porque usa o mesmo referencial e quase o mesmo tamanho da espada PvP12 atual.
3. **Não muda o servidor.** Os Hunters do V04.2 já usam `"arma": "espada"`, e o golpe e o rodeio passam por esse caminho. A primeira integração é só visual: o cliente troca a espada embutida pelo modelo novo.
4. **É a única arma compatível com o rodeio** que o documento 08 confirma ("causa dano com a espada").
5. **Usa a referência principal** do `AGENTS.md`: o Torvardo. A paleta é a mesma do conceito de armadura Set Torvardo v01, então arma e armadura podem ser validadas juntas.
6. **Valida o caminho de produção inteiro com o menor risco:** GLB da arma, LODs, socket, troca da espada embutida, regras de `slot` e `conflicts` da oficina e leitura na câmera.

O que o protótipo **não** valida, e fica para as fases seguintes: empunhadura de duas mãos (espadão, katana), escudo no antebraço, projéteis (arco, besta) e arma apoiada (canhão). A ordem completa está no [plano de produção](animacao-e-integracao-rust.md#15-ordem-de-produção-proposta).

Para começar o protótipo, é preciso aprovar:
- a forma da espada na prancha 03 (silhueta, guarda de chifres, pomo de casco, paleta);
- o nome "Guarda-Torva" ([D9](decisoes-pendentes.md#d9--nomes));
- a escolha do protótipo ([D16](decisoes-pendentes.md#d16--arma-do-primeiro-protótipo)).

Depois disso, o próximo passo é o blockout GLB da espada com três renders reais, para aprovação da forma.

## Fontes lidas

- `AGENTS.md`, `docs/POLITICA-ASSETS-3D.md`, `docs/prompts/CRIATURAS.md`, `docs/prompts/prompt-mestre-criaturas.md`. Outros arquivos citados no `AGENTS.md` não existem na `main` (ver [catálogo](catalogo-existente.md#6-observações-de-continuidade)).
- `build real/` (documentos 05, 08, 11 e 14) e `gameplay/SENTIDOS-E-IA-DE-CRIATURAS.md`.
- Build Real V04.2 nas branches `feat/build-real-v04-2-segunda-varredura` e `fix/v04-2-1-critical-stability`: servidor Rust (`wh-core`, `wh-server`), cliente (`actors.ts`, `ui.ts`, `contracts.ts`) e `gameplay-provisorio-v04.json`.
- Oficina do Hunter (`assets/hunters/hunter-workshop/`), laboratório de Hunters (`labs/hunters/`), rig v13 e `docs/migracao/INVENTARIO-ARMAS.md`.
- Modelos, manifestos, renders e fichas de espécie das criaturas usadas: Raizauro, Varrisco, Torvardo, Arraia-de-Areia, Folhisco, Escarvão e Garruva, além dos pilotos v03 de referência.
