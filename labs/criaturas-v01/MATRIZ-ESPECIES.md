# Matriz por espécie — laboratório criaturas v01

Gerada por `ferramentas/matriz-especies.mjs` a partir dos manifestos, de `encontros/`, de `som/` e das medições em `desempenho/` (só conta o que rodou num mapa R1 com SHA conferido).

Contextos: H = Hunter, P = presa, T = território, K = outro carnívoro. Ataque "—" = a espécie não ataca nesse contexto (as ações estão em `encontros/MATRIZ.md`).
Marcas de garra e sangue valem para todas as espécies (shader na pose de ligação + instâncias); a coluna conta marcas aplicadas a ela como alvo nas cenas medidas.

"Áudio conferido" conta os encontros com áudio ligado (ok/total). Um encontro está ok quando todos os contatos de acerto foram despachados ao motor sem duplicata, nenhum impacto soou fora de contato e nada soou após uma interrupção. Cortes da mixagem por distância ou limite de vozes são regra do motor, não falha; ver `desempenho/RELATORIO.md`.

| espécie | rig | clipes funcionais (novos / existentes úteis) | falhas | ataques H / P / T / K | peles | sons (marcadores / contatos / vozes novas) | marcas na cena | mapas R1 testados | encontros na cena (resultado) | áudio conferido |
|---|---|---|---|---|---|---|---|---|---|---|
| arbelio | existente | 29 (30 / 5) | 6 | — / — / empurrao_testa / — | padrao | 249 / 3 / 3 | 31 | planicies, savana | 42: Acerto 13, Erro 10, Esquiva 10, Fuga 9 | 30/30 |
| arenoceto | existente | 40 (20 / 20) | 0 | nadadeira / — / — / — | padrao | 46 / 3 / 0 | 7 | deserto, megadunas | 11: Acerto 4, Erro 2, Esquiva 2, Fuga 2, Interrompido 1 | 6/6 |
| arraia_de_areia | existente | 44 (22 / 22) | 0 | cauda / — / — / — | padrao | 52 / 4 / 1 | 0 | deserto, megadunas | 11: Acerto 2, Erro 4, Esquiva 2, Fuga 2, Interrompido 1 | 8/8 |
| arumbar | existente | 32 (29 / 4) | 1 | carga_chifres / — / empurrao_testa / carga_chifres | padrao | 237 / 5 / 3 | 8 | planicies, savana | 111: Acerto 32, Erro 32, Esquiva 30, Fuga 15, Interrompido 2 | 81/81 |
| boscaranha | existente | 35 (32 / 7) | 4 | mordida / bote_mordida / — / — | padrao | 469 / 4 / 1 | 2 | bosque, temperada | 58: Acerto 16, Erro 15, Esquiva 11, Fuga 11, Interrompido 5 | 32/32 |
| branquelope | gerado no lab (rig-estaticas) | 31 (32 / 0) | 1 | — / — / duelo_chifres / — | padrao | 178 / 3 / 3 | 6 | cordilheira | 5: Acerto 2, Erro 1, Esquiva 1, Fuga 1 | 3/3 |
| brejaveo | gerado no lab (rig-estaticas) | 35 (35 / 0) | 0 | — / lingua / empurrao_asas / — | padrao | 208 / 4 / 3 | 8 | aguas, manguezal | 31: Acerto 10, Erro 8, Esquiva 7, Fuga 6 | 17/17 |
| brotarro | existente | 34 (28 / 6) | 0 | — / — / empurrao_focinho / — | padrao | 197 / 4 / 1 | 13 | bosque, temperada | 27: Acerto 7, Erro 6, Esquiva 8, Fuga 6 | 16/16 |
| carniroca | existente | 50 (34 / 16) | 0 | bicada / mergulho_aereo_garras / golpe_asa / — | padrao | 148 / 3 / 0 | 66 | cordilheira, planicies, savana, temperada | 139: Acerto 41, Erro 38, Esquiva 36, Fuga 20, Interrompido 4 | 106/106 |
| cascarrumo | existente | 20 (30 / 4) | 14 | — / — / — / — | padrao | 1004 / 0 / 3 | 0 | bosque, temperada | — | — |
| casquim | gerado no lab (rig-estaticas) | 30 (32 / 0) | 2 | — / — / empurrao_bracos / — | padrao | 174 / 3 / 3 | 1 | cordilheira | 5: Acerto 2, Erro 1, Esquiva 1, Fuga 1 | 3/3 |
| caudraco | existente | 30 (29 / 6) | 5 | cauda / — / cauda_ritual / — | padrao | 206 / 2 / 3 | 1 | deserto | 10: Acerto 2, Erro 2, Esquiva 3, Fuga 3 | 8/8 |
| cavoru | existente | 37 (26 / 12) | 1 | mordida_investida / — / empurrao_ombro / — | forest, plains | 234 / 5 / 1 | 0 | planicies, temperada | 18: Acerto 4, Erro 5, Esquiva 4, Fuga 5 | 12/12 |
| cervalume | existente | 33 (27 / 7) | 1 | — / — / duelo_galhada / — | padrao | 173 / 4 / 1 | 2 | cordilheira, planicies, temperada | 14: Acerto 5, Erro 3, Esquiva 3, Fuga 3 | 10/10 |
| cipria | existente | 25 (30 / 4) | 9 | — / — / empurrao_testa / — | padrao | 232 / 4 / 1 | 5 | bosque, temperada | 26: Acerto 7, Erro 7, Esquiva 6, Fuga 6 | 16/16 |
| clavascarnio | gerado no lab (rig-estaticas) | 36 (36 / 0) | 0 | pinca / pinca_emboscada / duelo_pincas / pinca | padrao | 369 / 5 / 3 | 6 | deserto, megadunas | 40: Acerto 11, Erro 9, Esquiva 9, Fuga 9, Interrompido 2 | 31/31 |
| cornevio | existente | 31 (27 / 5) | 1 | — / — / — / — | padrao | 187 / 0 / 3 | 0 | deserto | — | — |
| cromatil | existente | 33 (29 / 5) | 1 | — / — / — / — | padrao | 193 / 1 / 2 | 0 | deserto, savana | — | — |
| dodarro | gerado no lab (rig-estaticas) | 35 (35 / 0) | 0 | bicada / — / empurrao_peito / — | padrao | 110 / 4 / 3 | 5 | planicies, savana | 71: Acerto 22, Erro 20, Esquiva 20, Fuga 7, Interrompido 2 | 56/56 |
| dunebrio | existente | 25 (30 / 2) | 7 | — / — / — / — | padrao | 259 / 0 / 3 | 0 | deserto, megadunas | — | — |
| dunlingua | existente | 39 (32 / 7) | 0 | garra / — / empurrao_bracos / — | padrao | 240 / 4 / 1 | 1 | deserto, megadunas | 20: Acerto 5, Erro 5, Esquiva 4, Fuga 5, Interrompido 1 | 14/14 |
| escarvao | existente | 39 (33 / 6) | 0 | ferrao / pinca_emboscada / duelo_pincas / — | cobre, oliva, rubro | 346 / 9 / 1 | 1 | deserto, megadunas | 25: Acerto 6, Erro 6, Esquiva 6, Fuga 6, Interrompido 1 | 16/16 |
| ferrunco | existente | 35 (28 / 7) | 0 | garra / — / — / garra | padrao | 237 / 1 / 1 | 4 | planicies, temperada, vertical | 29: Acerto 9, Erro 7, Esquiva 6, Fuga 6, Interrompido 1 | 19/19 |
| folhisco | existente | 30 (27 / 8) | 5 | — / — / — / — | padrao | 132 / 0 / 1 | 0 | temperada | — | — |
| fossario | existente | 32 (28 / 5) | 1 | — / — / empurrao_ombro / — | padrao | 202 / 3 / 3 | 0 | deserto, megadunas | 7: Acerto 2, Erro 2, Esquiva 2, Fuga 1 | 4/4 |
| frutavil | existente | 37 (31 / 6) | 0 | — / — / golpe_asa / — | padrao | 123 / 1 / 3 | 4 | planicies, savana, temperada | 40: Acerto 12, Erro 12, Esquiva 11, Fuga 5 | 31/31 |
| fulgaronte | existente | 34 (34 / 4) | 4 | descarga+mordida_investida+cauda / mordida_investida / descarga / mordida_investida | padrao | 178 / 3 / 3 | 1 | aguas, cordilheira | 61: Acerto 18, Erro 15, Esquiva 12, Fuga 12, Interrompido 4 | 34/34 |
| garruva | existente | 40 (32 / 8) | 0 | cauda / mordida / mordida_investida / mordida | padrao | 263 / 5 / 2 | 2 | deserto, savana | 132: Acerto 43, Erro 40, Esquiva 39, Fuga 8, Interrompido 2 | 97/97 |
| gelfaro | gerado no lab (rig-estaticas) | 32 (35 / 0) | 3 | mordida_investida / bote_mordida / — / — | padrao | 117 / 2 / 3 | 0 | cordilheira | 8: Acerto 2, Erro 2, Esquiva 2, Fuga 2 | 6/6 |
| gravarto | existente | 37 (31 / 6) | 0 | mordida_investida+cauda / mordida / cauda_ritual / mordida | padrao | 235 / 4 / 2 | 1 | planicies, savana | 167: Acerto 51, Erro 50, Esquiva 48, Fuga 14, Interrompido 4 | 117/117 |
| lagarto_papagaio | existente | 44 (26 / 18) | 0 | gas / bicada / — / gas | padrao | 147 / 2 / 3 | 4 | manguezal, vertical | 45: Acerto 14, Erro 11, Esquiva 9, Fuga 9, Interrompido 2 | 24/24 |
| lajurim | existente | 27 (28 / 4) | 5 | — / — / empurrao_flanco / — | padrao | 198 / 3 / 3 | 0 | deserto | 3: Acerto 1, Erro 1, Esquiva 1 | 2/2 |
| lobrapedra | existente | 34 (30 / 6) | 2 | mordida / mordida_investida / — / — | padrao | 213 / 4 / 1 | 0 | cordilheira, temperada | 16: Acerto 4, Erro 4, Esquiva 4, Fuga 4 | 12/12 |
| mastelio | existente | 36 (29 / 8) | 1 | carga_tromba / — / empurrao_testa / carga_tromba | padrao | 223 / 4 / 2 | 6 | savana | 87: Acerto 27, Erro 27, Esquiva 26, Fuga 6, Interrompido 1 | 60/60 |
| nevisco | gerado no lab (rig-estaticas) | 31 (32 / 0) | 1 | — / — / empurrao_chifre / — | padrao | 185 / 3 / 3 | 0 | cordilheira | 4: Acerto 1, Erro 1, Esquiva 1, Fuga 1 | 3/3 |
| nharuk | existente | 35 (30 / 11) | 6 | bote_garra / bote_mordida / — / garra | temperate-plains, tropical | 226 / 6 / 1 | 1 | planicies, temperada, vertical | 38: Acerto 12, Erro 10, Esquiva 9, Fuga 6, Interrompido 1 | 25/25 |
| nivelio | existente | 23 (29 / 6) | 12 | — / — / — / — | padrao | 271 / 0 / 3 | 0 | cordilheira | — | — |
| pica_termita | existente | 41 (28 / 13) | 0 | — / — / — / — | padrao | 133 / 0 / 1 | 0 | planicies, savana, temperada | — | — |
| quedravo | gerado no lab (rig-estaticas) | 37 (38 / 0) | 1 | mergulho_aereo_garras / mergulho_aereo_agarrar / — / — | padrao | 118 / 2 / 3 | 0 | cordilheira | 8: Acerto 2, Erro 2, Esquiva 2, Fuga 2 | 6/6 |
| raizauro | existente | 38 (31 / 7) | 0 | cauda / — / empurrao_flanco / cauda | padrao | 236 / 5 / 2 | 8 | deserto, savana | 96: Acerto 30, Erro 30, Esquiva 29, Fuga 6, Interrompido 1 | 68/68 |
| rambrel | existente | 35 (29 / 6) | 0 | — / — / duelo_chifres / — | padrao | 192 / 4 / 2 | 8 | savana | 29: Acerto 9, Erro 9, Esquiva 9, Fuga 2 | 21/21 |
| rambrel_chapadas | existente | 34 (29 / 6) | 1 | — / — / duelo_chifres / — | padrao | 171 / 3 / 3 | 9 | cordilheira, savana | 33: Acerto 10, Erro 10, Esquiva 10, Fuga 3 | 24/24 |
| rocantraz | existente | 40 (35 / 5) | 0 | carga_cabeca+garra / mordida_investida / mordida_ritual / garra | desert, forest | 150 / 7 / 2 | 2 | deserto, temperada, vertical | 60: Acerto 18, Erro 15, Esquiva 15, Fuga 10, Interrompido 2 | 40/40 |
| serpaduna | existente | 40 (28 / 13) | 1 | mordida / mordida / — / — | padrao | 49 / 3 / 2 | 0 | deserto, megadunas | 14: Acerto 4, Erro 4, Esquiva 4, Fuga 2 | 8/8 |
| serracorion | existente | 40 (33 / 7) | 0 | pinca+ferrao / pinca_emboscada / duelo_pincas / pinca | padrao | 300 / 12 / 1 | 2 | deserto, megadunas | 35: Acerto 10, Erro 10, Esquiva 10, Fuga 5 | 25/25 |
| sevilho | existente | 31 (28 / 4) | 1 | — / — / empurrao_ombro / — | padrao | 196 / 3 / 3 | 5 | savana | 29: Acerto 9, Erro 9, Esquiva 9, Fuga 2 | 21/21 |
| silvarano | existente | 40 (25 / 15) | 0 | cauda / — / — / — | temperate, tropical | 175 / 3 / 0 | 0 | temperada, vertical | 9: Acerto 2, Erro 2, Esquiva 2, Fuga 2, Interrompido 1 | 6/6 |
| sirocauro | gerado no lab (rig-estaticas) | 36 (36 / 0) | 0 | mordida_investida / mordida / duelo_cabeca / mordida | padrao | 111 / 5 / 3 | 9 | deserto, savana | 128: Acerto 40, Erro 40, Esquiva 39, Fuga 8, Interrompido 1 | 96/96 |
| talvero | existente | 29 (30 / 3) | 4 | coice / — / coice_ritual / — | padrao | 186 / 3 / 3 | 8 | savana | 58: Acerto 18, Erro 18, Esquiva 17, Fuga 4, Interrompido 1 | 47/47 |
| tarruco | existente | 32 (29 / 4) | 1 | carga_presas / — / empurrao_focinho / — | padrao | 254 / 4 / 3 | 5 | savana | 58: Acerto 18, Erro 18, Esquiva 17, Fuga 4, Interrompido 1 | 52/52 |
| torvalho | existente | 37 (24 / 14) | 1 | carga_chifres / — / empurrao_chifre / carga_chifres | padrao | 214 / 8 / 1 | 2 | planicies, temperada | 21: Acerto 6, Erro 6, Esquiva 6, Fuga 3 | 15/15 |
| torvardo | existente | 34 (28 / 6) | 0 | carga_chifres / — / empurrao_testa / carga_chifres | padrao | 213 / 7 / 2 | 10 | planicies, savana | 96: Acerto 30, Erro 30, Esquiva 29, Fuga 6, Interrompido 1 | 87/87 |
| tufrilo | existente | 30 (28 / 7) | 5 | — / — / boxe / — | padrao | 249 / 1 / 1 | 2 | planicies, temperada | 7: Acerto 2, Erro 2, Esquiva 2, Fuga 1 | 5/5 |
| tufrino | gerado no lab (rig-estaticas) | 30 (30 / 0) | 0 | — / — / — / — | padrao | 95 / 0 / 3 | 0 | cordilheira | — | — |
| tumbira | existente | 26 (23 / 24) | 21 | carga_focinho / — / empurrao_focinho / — | padrao | 109 / 5 / 1 | 2 | planicies, temperada | 14: Acerto 4, Erro 4, Esquiva 4, Fuga 2 | 10/10 |
| turvagal | existente | 31 (29 / 5) | 3 | carga_massa / — / empurrao_testa / carga_massa | padrao | 232 / 4 / 2 | 18 | aguas, manguezal, savana | 129: Acerto 39, Erro 37, Esquiva 35, Fuga 15, Interrompido 3 | 107/107 |
| varrisco | existente | 49 (30 / 22) | 3 | bote_foice / bote_garra / mordida_ritual / — | padrao | 211 / 16 / 1 | 10 | deserto, savana | 96: Acerto 30, Erro 30, Esquiva 29, Fuga 6, Interrompido 1 | 93/93 |
| velsari | existente | 33 (28 / 5) | 0 | — / — / empurrao_chifre / — | padrao | 199 / 3 / 2 | 6 | savana | 28: Acerto 9, Erro 9, Esquiva 8, Fuga 2 | 27/27 |
| velufim | existente | 43 (26 / 19) | 2 | — / — / — / — | padrao | 144 / 1 / 0 | 0 | bosque, temperada | — | — |
| wyvern_montanha | gerado no lab (rig-estaticas) | 40 (41 / 0) | 1 | mordida_investida+golpe_asa / mergulho_aereo_mordida / — / mordida_investida | padrao | 122 / 3 / 3 | 0 | cordilheira | 16: Acerto 4, Erro 4, Esquiva 4, Fuga 4 | 12/12 |
