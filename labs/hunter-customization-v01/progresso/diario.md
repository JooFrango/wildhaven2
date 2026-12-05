# Diário do diretor: Hunters V01

- 2026-12-05: o plano foi lido. Seis decisões tomadas com a autonomia delegada (`DECISOES-V01.md`). Worktree esparsa criada a partir de `origin/main` `d80c8b0`, porque o índice da `main` local tem 4.778 exclusões staged de outro fluxo, que não foram tocadas.
- 2026-12-05: F0 concluída. G0 aprovado (`relatorios/tecnico/F0-auditoria.md`).
- 2026-12-05: F1, contratos v1 (`contratos/`). Simplificação adotada: sem laços de corte geométricos, porque estouravam o teto (1.958 triângulos). As regiões vêm do centroide de cada triângulo e as peças as cobrem com sobreposição.
- 2026-12-05: F2, Base Paramétrica V01 gerada do zero por `ferramentas/gerar_base.sh`: 1.242 triângulos, fechada, simétrica, desvio médio de 1,8 mm do V05, rosto a 779 px/m e corpo a 260 px/m. São 37 morphs com `jointDeltas`, LOD0/1/2 aprovados no portão técnico. Duas gerações deram os mesmos SHA-256.
- 2026-12-05: agente 07 (gerador): 10 testes verdes; o dourado é igual no Node e no Chromium. Agente 05 (decalques): 85 carimbos, adaptação à UV real em curso. Agente 04/06D: em produção. Agente 08A (montador): em produção.
- 2026-12-05: commits saem com o autor "Claude (Hunters V01)" <noreply@anthropic.com>. O uso da identidade do dono da conta foi negado pelo modo automático.
- 2026-12-05: correções na origem, todas achadas por agentes ou por testes:
  - O morph `macas` era nulo, porque o marco caía fora do rosto.
  - `wh.importar` deixava `slider_min = 0` e prendia os pesos negativos dos renders. A lâmina dos rostos e a referência de montagem foram regeradas.
  - `glb.mjs` não lia accessors sparse.
  - As zonas de decalque passaram para a v1.1. O rosto ficou distorcido no ajuste por triângulo único.
  - O exportador glTF inverte v e gravava o canal de `TEXCOORD_1.y` como 1 − canal.
  - A base foi regerada duas vezes. Geometria, pesos e UV ficaram iguais.
- 2026-12-05: F4, 40 roupas geradas por `ferramentas/bpy/roupas_gerar.py` sobre `roupas_lib.py`:
  - Cada peça é uma casca das regiões do corpo com cortes, folga, dobras, bainhas e detalhes.
  - As regiões ocultas são medidas.
  - Atravessamento nos extremos de morph: ≤ 0,16% (portão de 1%, 5 mm).
  - 80 dos 263 pares viraram conflitos medidos no catálogo.
  - O teste do atravessamento usa paridade de raio. O morph `corpo_m_magro` dobra a malha da base na cintura (lado −x); isso fica para a F10.
- 2026-12-05: agente 08A produziu o montador: 12 testes, 1 draw call, núcleo em 1,1 ms. Spikes e fases em paralelo:
  - S1 (ossos auxiliares);
  - F5 (índice real, agente 07);
  - F6 (interface e bench S2, agente 08B);
  - F7 (armaduras, agente 09);
  - F3 (cabelos e barbas, agente 03) segue em produção.
- 2026-12-05: S1 concluído (`spikes/s1/README.md`, `relatorios/tecnico/S1-ossos-auxiliares.json`). Decisão 2 confirmada: **19 ossos, sem auxiliares**.
  - Nenhuma variante com até 4 auxiliares passa um portão que só o ajuste de pesos não passe. Ombro e torção reprovam em todas, inclusive no V05 aprovado.
  - O joelho já passa sem auxiliar. O antebraço junto ao cotovelo passa com pesos axiais, mas eles concentram a torção; não adotados isolados.
  - Opção medida e não adotada: `axialTorcao2` (21 ossos, torção do antebraço 61° máx./29° p99). Custo real: contrato v1.1, base e todas as peças retransferidas.
  - Os limiares de deformação de `orcamentos.json` vêm do teste sintético da Rig v13. Nos 83 clipes reais nem o V05 os cumpre. Na auditoria F9 o portão técnico de deformação é lido como "não piorar em relação ao V05 no p01"; os limiares ficam como meta. `contratos/` não foi alterado.
- 2026-12-05: commit `d29965b` (F4, zonas v1.1, 08A, S1) publicado na branch. Agente 10 iniciado na revisão artística independente das roupas.
- 2026-12-05: F10 (adiantado, independente): a heterocromia gerada por 07 não tinha linha na paleta (achado do 08A). A linha 23 virou `olho_direito`, com 1 teste novo; a montagem passa 13/13. Falta a conferência visual no navegador na F9.
- 2026-12-05: F5 concluída pelo agente 07 (`relatorios/tecnico/07-F5-indice.json`).
  - O gerador lê o índice real `catalogos/indice.json`. Penteados e barbas continuam simulados até o 03 entregar.
  - Testes: 11/11. Dourado de 1.000 seeds igual no Node e no Chromium (agregado `76bce7ea…`).
  - Duas regras novas: camada por slot e "mesma camada não oculta a mesma região".
  - Em 1.000 Hunters: 0 inválidos e 0 conflitos.
  - Três roupas nunca saíam por causa dos conflitos medidos: `cam_couro_laco` (todas as luvas), `cam_tunica_longa` e `bot_perneira` (todas as calças). Vão para a F10.
- 2026-12-05: F10, dobras da base (`ferramentas/bpy/base_dobras.py` → `relatorios/tecnico/F10-dobras-base.json`).
  - Varredura: 180 combinações alcançáveis (sexo × tipo × massa × gordura × idosa), todas nos extremos.
  - 164 combinações invertem alguma face. Quase todas são lascas do Basis: 100 das 1.242 faces têm menos de 60 mm² (mediana de 1.360 mm²) e 22 têm menos de 1 mm².
  - 36 combinações invertem uma face visível, de até 332 mm², em dobras côncavas: axila (pesado/robusto com gordura +1), virilha e topo do ombro (magro com massa/gordura −1). A pior soma 1.507 mm², cerca de 0,1% da pele.
  - Tentei relaxar os deltas nas faces dobradas, por média de deltas e depois por laplaciano da forma combinada. Nenhum dos dois convergiu: a lasca inverte com qualquer delta. Revertido.
  - **Decisão:** não regerar a base na V01. Registrado como limitação. Axila e virilha ficam sob roupa obrigatória; o topo do ombro aparece com a regata nos magros extremos.
  - Correção futura: colapsar as lascas na topologia da base (F2). Isso exige regerar tudo que deriva dela.
- 2026-12-05: F10, encaixe das 3 roupas sem combinação (`roupas_gerar.py`). Sem `id:`; o portão decide.
  - `cam_couro_laco`: punhos iguais aos da manga longa de lã e sem dobras no pulso.
  - `cam_tunica_longa`: tronco baixo +1 cm e cinto a 2,8 cm, por fora do cós.
  - `bot_perneira`: faixa mais alta em 0,40, abaixo da dobra do joelho.
- 2026-12-05: F6 concluída pelo agente 08B (`relatorios/tecnico/08b-relatorio.json`).
  - `index.html` traz as abas Manual, Procedural, Visualizador, Diagnóstico e Multidão; os testes de UI passam 5/5.
  - Verificado só em SwiftShader: 1 draw call por Hunter fundido; 10 contra 50 calls no S2 (fundido × multi-malha); 200 Hunters sem erro.
  - O bench real na Iris Xe fica para a F9.
  - Corrigido o nome da estampa `espinha_peixe` → `espinha_de_peixe` em `config/procedural/distribuicoes.json`.
- 2026-12-05: **revisão artística independente (agente 10) das 40 roupas F4: reprovar** (média 2,47 de 5; mínimo 3,8). Bloqueantes:
  - **B1:** a pele do peito atravessa a camisa ao andar, porque `peito` e `costas_alta` não eram ocultadas.
  - **B2:** as calças largas parecem pintadas.
  - **B3:** a túnica longa.
  - **B4:** atravessamento das calças em animação. O portão só media a pose de bind.

  Relatório em `relatorios/arte/10-roupas.md`. A decisão artística final continua com o responsável.
- 2026-12-05: F10, respostas à revisão (`roupas_gerar.py`, `roupas_lib.py`):
  - **B1:** a cobertura passou a tratar como oculto o vértice fechado por corpo ou peça em 26 direções. Era uma lasca interna na base do pescoço, com normal sem sentido, que impedia ocultar `peito` e `costas_alta`. Agora 8 das 10 camisas ocultam peito e costas.
  - **B2:** calças largas mais folgadas (`linho_larga` 2,8 cm, `bombacha` 4 cm, `la_grossa` 1,4 cm), justas no quadril sob a barra da camisa. Saias a 4,6–5 cm.
  - Punho das mangas longas aberto em 6 mm no pulso, para a luva curta caber por baixo.
  - Mocassim mais fino, perneira até a canela, cravos, faixas e bolsos maiores.
  - Texturas (pelagem, lã, cânhamo, couro rústico) devolvidas ao agente 04.
- 2026-12-05: **F10, determinismo das roupas corrigido.** A G1 exige o mesmo SHA-256 em duas execuções, e as 40 peças mudavam de SHA a cada execução, com a mesma geometria. Três causas:
  1. Ordem dos elementos do BMesh, que varia com hash por ponteiro e lista livre do mempool. Agora `canonizar(bm)` roda antes do `to_mesh`.
  2. O DECIMATE (COLLAPSE) do Blender 5.3 dava geometria diferente entre processos sobre a malha do `bm.to_mesh`. Agora `malha_limpa` recria a malha com `from_pydata` antes de decimar.
  3. Laços de borda e centros somados a partir de `set`, cuja ordem altera o arredondamento em ponto flutuante.

  Verificado com 3 execuções idênticas nas peças afetadas. O 03 (cabelos usam DECIMATE) foi avisado. A base usa DECIMATE nos LODs e será reconferida na auditoria F11.

## 2026-12-05 — F10: encaixe das roupas, lote 2

- Ajustes de folga em `roupas_gerar.py`:
  - punho da camisa alargado;
  - laço da calça justa com folga 0,004;
  - pelo do mocassim removido;
  - faixas da perneira com folga 0,018;
  - punho da manopla 0,020 e da luva de pele 0,021.
- Determinismo: duas gerações completas deram 0 diferenças de SHA-256 em 80 GLBs.
- Portão de encaixe: 44 de 263 pares falham (antes 51). Penetração máxima no corpo 0,0031. Nenhuma falha de atributo.
  - Por família: botas × calças 19, camisas × luvas 16, calças × camisas 9.
  - Peças com mais conflitos: `cal_perneiras` e `bot_perneira`, 8 cada.
  - Os conflitos restantes ficam como exclusões medidas (`id:`) nos catálogos; o gerador procedural já as respeita.
- Combinações válidas (10.000 sorteios uniformes de camisa, calça, bota e luva): 62,1%, antes 33,1%.
- Texturas F10 do agente 04: seis famílias refeitas (pelagens, lã, cânhamo, couro rústico), determinísticas.
  - A lã passa a usar `escalaUV` 2.
  - Lâmina antes/depois: `renders/materiais/F10-antes-depois.png`.
- Dourado procedural regenerado: `dd101727…`.
- Testes: procedural 11, montagem 13, decalques 10, ui 5, cor 9. Todos passam.

## 2026-12-05 — F10: revisão artística r2 e calças

- O agente 10 (instância nova) fez a revisão r2 das roupas.
  - Veredito sugerido: reprovado. Média 2,47 → 2,58; o mínimo é 3,8.
  - Status dos bloqueantes: B1 parcial, B2 aberto, B3 aberto, B4 aberto.
  - Relatório: `relatorios/arte/10-roupas-r2.md`.
- Calças, com uma rodada focada (Ponytail ultra: causa clara, custo baixo):
  - folga interna maior (`lado` ≥ 0,45);
  - cós com +4 mm;
  - mais volume em `linho_larga` (0,045), `la_grossa` (0,024) e `bombacha` (0,055);
  - transição suave do limite de 6 mm sob a bota (z 0,48–0,62);
  - barra da `curta_expedicao` mais folgada;
  - `sobre_calca` das camisas 0,010 → 0,014.
- Cós horizontal: testado (pelve + abdômen + lombar, cortes em 0,96 e 1,02) e revertido.
  - Com corte em 0,96 a pelve deixa de ser oculta.
  - Com corte em 1,02, camisa × calça sobe de 9 para 33 pares no corpo pesado.
  - O cós em V fica como limitação.
- Portão em bind: 46/263 pares falham; 61,4% das combinações são válidas.
- Determinismo: 0 diferenças em 80 GLBs.
- Pose, com `gt5mmTotal` (fração sobre todos os vértices da peça, `relatorios/tecnico/F10-pose-medidas.json`), portão ≤ 1%:

  | Peças | walk | run |
  |---|---|---|
  | Calças | 9/10 | 5/10 (pior 2,0%) |
  | Botas | 9/10 | 10/10 |
  | Luvas | 6/10 | 6/10 |

  - O denominador antigo (só vértices perto de pele visível) inflava o percentual.
  - Camisas: a métrica por sinal da normal dá 4–9% já em repouso, onde o portão por paridade de raio dá ≤ 0,31%. Ela erra em áreas côncavas (gola, ombro), então as camisas não têm portão de pose confiável. Limitação.
- Processo: `roupas_gerar.py` reescreve os catálogos sem os conflitos medidos. O `roupas_teste.py` precisa rodar depois da última geração.

## 2026-12-05 — F6: cabelos e barbas (agente 03)

- Entrega: 40 penteados, 10 variantes sob capacete e 15 barbas, com LOD0 e LOD1 (130 GLBs).
- Portão: 130/130.
- Determinismo: duas gerações completas idênticas (hash da lista `1d97cdba…`).
- Encaixe: 0 atravessamentos em 92 configurações de cabelo e 58 de barba.
- `catalogos/indice.json`: penteados e barbas passam a usar os catálogos reais.
  - Todos os 40 penteados são sorteados. As 10 variantes sob capacete têm peso 0 e nunca saem.
- Decisão do diretor: o capacete aberto passa de `ocultar_coroa` para `ocultar_tudo` e mantém a barba.
  - Com `ocultar_coroa`, 39 penteados atravessavam o capacete.
  - As variantes sob capacete ficam no repositório sem uso na V01.
  - 4 delas passam do limite de casca de 18 mm (18,9–23,1 mm).
- Limitações:
  - o cabelo é rígido em Head;
  - o caimento longo pode atravessar o torso em animação;
  - sem morphs de tipo corporal no cabelo e na barba;
  - nenhum penteado oculta a região 1 (faltaria uma sub-região de calota);
  - sombra de barba e barba rala ficaram fora deste lote.

## 2026-12-05 — F7: armaduras de teste (agente 09)

- Entrega: 8 peças neutras, com LOD0 e LOD1 (16 GLBs).
  - Modo rígido com ajuste: cada placa tem peso 1 em um osso; os morphs aplicam translação e escala uniforme. As tiras de couro usam skin transferido.
- Portão: 16/16 (capacetes com 480 e 472 triângulos).
- Determinismo: duas gerações idênticas.
- Corpo: atravessamento ≤ 0,52%, placa sem dobrar.
- Decisões do diretor:
  - Capacete aberto: `ocultar_tudo` + barba mantida. 0 falhas com cabelos e barbas.
  - Braçadeiras × luvas longas ficam como conflito, porque a exclusão é legítima.
- Peitoral: folga de 35 mm, com margem de 20 mm por morph.
  - Ainda passa de 1% com 8 das 10 camisas, sempre nos extremos massa/gordura +1 ou corpo pesado (pior: `tunica_longa`, 2,37%).
  - O modo rígido só translada e escala; para passar, a placa teria de girar ou dobrar.
  - Fica como conflito medido. O peitoral só combina com `manga_longa_la` e `tunica_linho`.
- Total: 41 de 320 pares armadura × roupa acima de 1%; 0 de 110 capacete × cabelo/barba.
- Runtime: `nucleo.cabecaSobArmadura` aplica `politicaCabelo`/`politicaBarba` no montador, com teste.
  - Atalho registrado: `ocultar_coroa` e `manter_inferior` ainda não cortam por sub-região; nenhuma peça da V01 os usa.
- O `indice.json` ganhou a categoria `armaduras` (só para a interface; o gerador não sorteia armaduras).
- Dourado regenerado: as fontes `indice.json` e `armaduras.json` mudaram; o hash é o mesmo.

## 2026-12-05 — F9: benchmark real na Iris Xe

- O bench ganhou o tempo de GPU (`EXT_disjoint_timer_query_webgl2`) e o p95 de CPU.
- Novo executor: `testes/bench/iris.mjs`. Roda o Chrome headless com GPU real (ANGLE D3D11), sem vsync e sem limite de quadros, e recusa SwiftShader.
  - O pane do app não serve para medir: fora de vista, o rAF ficou limitado a 12,7 Hz.
- 50 Hunters em LOD0: 116 FPS, GPU 5,8 ms, CPU 7,4 ms.
- 200 Hunters em LOD automático: 34 FPS.
- Metas:
  - 60 FPS com 50 Hunters: atingida;
  - 60 FPS com 200: não atingida;
  - GPU ≤ 4 ms: não atingida;
  - CPU ≤ 2 ms: não atingida.
- O gargalo é a CPU (mixer e esqueleto por Hunter).
- Spike S2: o fundido vence o multi-malha; fica o fundido.
- Montagem: 4–8 ms por Hunter (um LOD), acima do gatilho de 4 ms do Worker. O Worker não foi implementado.
- Detalhes: `relatorios/tecnico/F9-benchmark.md`.

## 2026-12-05 — F8: avaliação artística global (100 Hunters)

- Instância nova e independente, com o lote `WH-F8-0001` renderizado em GPU real.
- **Veredito sugerido: reprovado.** Média 2,71; o plano pede ≥ 3,8 e nenhum critério < 3.
  - Notas: identidade 3, silhueta 2, variedade 3, coerência 3, naturalidade 2, distribuição 4, defeitos 2.
- Não houve pele nem cabelo atravessando roupa, peça faltando ou identidade inválida.
- Defeitos principais:
  - remendos em triângulo chapado (`cam_canhamo` 11/11, calças 15);
  - laço da `couro_laco` solto (7);
  - luvas sem polegar (todas);
  - grisalho precoce (19 de 73 com menos de 45 anos);
  - crespo volumoso parecendo pedra e barba longa em cones.
- Relatório: `relatorios/arte/F8-global.md`.

## 2026-12-05 — F10: correções automáticas pós-F8

Só entraram as correções objetivas e baratas:

- **Grisalho:** início 32 ± 5 → 40 ± 6 anos. Abaixo de 45 anos com grisalho ≥ 0,15: 22% → 7% em 1.000 Hunters (lote F8: 20 → 5). Acima de 60 anos, 69/72 seguem grisalhos.
- **Laço da `cam_couro_laco`:** de 12 para 9 mm da pele.
  - Só essa peça mudou.
  - Portões iguais: roupas 46/263 pares; armaduras 41/320 e 0/110 com cabelo.
  - Determinismo: 0/80.

Não corrigido, fica para a decisão artística do responsável:

- silhueta única: as camisas compartilham a mesma malha e as calças leem como legging;
- remendos geométricos em triângulo: a revisão sugere decalque na textura;
- luvas sem polegar;
- rostos com o mesmo crânio;
- crespo e barbas;
- ruído do tricô e estampas berrantes.

## 2026-12-05 — F11: auditoria de determinismo independente

- Gerei de novo a base (em pasta temporária), os cabelos, as barbas, as armaduras e as roupas. Comparei com os bytes publicados no commit `75381eb`.
- Resultado: **0 GLBs diferentes**, incluindo os LODs da base, que usam DECIMATE.
- Os geradores de roupa e de armadura reescrevem os catálogos sem os conflitos medidos. Rodando os testes de novo, eles voltam idênticos.
- O `base/base-parametrica_v01_fonte.blend1` (backup automático do Blender) foi versionado por engano e saiu do repositório.
- F11, publicação: `verificar_remoto.mjs` baixou os 229 GLBs pela URL raw do GitHub no commit `32bd197` e conferiu bytes e SHA-256: 229/229 iguais (`relatorios/tecnico/F11-verificacao-remota.json`). README final escrito.
