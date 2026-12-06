# Matriz de encontros (lab criaturas-v01)

Gerada por `ferramentas/matriz.mjs`. Intenção = texto da biologia; ações = `ENCONTROS` em `movimento/repertorio.mjs`.
Tempos em segundos a partir do início do clipe de ataque. Distância de engajamento = alcance + investida (m), medidos no clipe.
Esquiva/fuga do alvo e interrupção pelo Hunter são resolvidas pelo crate `encontros-rs` (ver `INTEGRACAO-SERVIDOR.md`).

| Espécie | Contexto | Intenção | Sinais / ações | Ataque | Distância (m) | Antecipação | Janela (contato) | Acerto | Erro | Recuperação |
|---|---|---|---|---|---|---|---|---|---|---|
| arbelio | hunter | congela, depois foge em zigue-zague para a árvore e sobe | `lab_congelar`, `lab_fuga_zigue` | — | — | — | — | — | — | — |
| arbelio | presa | — | — | — | — | — | — | — | — | — |
| arbelio | territorio | empurrões de cabeça entre machos na copa, sem ferimento | — | testa (ritual) | 0.497 | 0.413–0.743 | 0.743–1.733 (0.843) | `lab_atk_empurrao_testa` | `lab_atk_empurrao_testa_erro` | 1.733–2.31 (erro até 2.498) |
| arbelio | carnivoro | — | — | — | — | — | — | — | — | — |
| arenoceto | hunter | ignora a distância; perto demais, bate a nadadeira e mergulha | `lab_abrigar` | nadadeira | 13.298 | 1.02–1.87 | 1.87–2.38 (2.125) | `lab_atk_nadadeira` | `lab_atk_nadadeira_erro` | 2.38–4.08 (erro até 4.505) |
| arenoceto | presa | — | — | — | — | — | — | — | — | — |
| arenoceto | territorio | — | — | — | — | — | — | — | — | — |
| arenoceto | carnivoro | mergulha e se afasta; nada enfrenta o seu porte | `lab_abrigar` | — | — | — | — | — | — | — |
| arraia_de_areia | hunter | foge sob a areia; acuada, ergue a borda e bate a cauda | `lab_abrigar` | cauda | 11.316 | 0.416–0.78 | 0.78–1.04 (0.905) | `lab_atk_cauda` | `lab_atk_cauda_erro` | 1.04–1.872 (erro até 2.132) |
| arraia_de_areia | presa | — | — | — | — | — | — | — | — | — |
| arraia_de_areia | territorio | exibição de nadadeiras entre machos | `lab_exibicao` | — | — | — | — | — | — | — |
| arraia_de_areia | carnivoro | — | — | — | — | — | — | — | — | — |
| arumbar | hunter | aviso de cabeça baixa, carga curta; foge se o Hunter não recuar | `lab_ameaca` | chifres | 7.023 | 0.936–2.184 | 2.184–2.573 (2.371) | `lab_atk_carga_chifres` | `lab_atk_carga_chifres_erro` | 2.573–4.133 (erro até 4.523) |
| arumbar | presa | — | — | — | — | — | — | — | — | — |
| arumbar | territorio | empurrão frontal de testa entre machos | — | testa (ritual) | 2.528 | 0.858–1.544 | 1.544–3.603 (1.644) | `lab_atk_empurrao_testa` | `lab_atk_empurrao_testa_erro` | 3.603–4.804 (erro até 5.194) |
| arumbar | carnivoro | forma círculo protegendo filhotes e carrega | — | chifres | 7.023 | 0.936–2.184 | 2.184–2.573 (2.371) | `lab_atk_carga_chifres` | `lab_atk_carga_chifres_erro` | 2.573–4.133 (erro até 4.523) |
| boscaranha | hunter | recua para a toca; acuada, ergue as patas dianteiras e morde | `lab_recuo`, `lab_erguer` | mordida | 0.574 | 0.262–0.525 | 0.525–0.69 (0.625) | `lab_atk_mordida` | `lab_atk_mordida_erro` | 0.69–1.252 (erro até 1.44) |
| boscaranha | presa | emboscada de seda, salto curto e mordida que imobiliza | — | mordida | 0.828 | 0.3–0.638 | 0.638–0.863 (0.803) | `lab_atk_bote_mordida` | `lab_atk_bote_mordida_erro` | 0.863–1.538 (erro até 1.725) |
| boscaranha | territorio | exibição de patas erguidas, recuo | `lab_erguer`, `lab_recuo` | — | — | — | — | — | — | — |
| boscaranha | carnivoro | recua para a toca | `lab_recuo` | — | — | — | — | — | — | — |
| branquelope | hunter | saltos altos de fuga encosta acima | `lab_fuga_saltos` | — | — | — | — | — | — | — |
| branquelope | presa | — | — | — | — | — | — | — | — | — |
| branquelope | territorio | duelos de chifre entre machos | — | chifres (ritual) | 1.101 | 0.443–0.842 | 0.842–1.64 (0.942) | `lab_atk_duelo_chifres` | `lab_atk_duelo_chifres_erro` | 1.64–2.35 (erro até 2.571) |
| branquelope | carnivoro | — | — | — | — | — | — | — | — | — |
| brejaveo | hunter | salto planado para a água | `lab_salto_fuga` | — | — | — | — | — | — | — |
| brejaveo | presa | espreita na água rasa e lança a língua | — | lingua | 2.956 | 0.733–0.916 | 0.916–1.076 (1.016) | `lab_atk_lingua` | `lab_atk_lingua_erro` | 1.076–1.686 (erro até 1.992) |
| brejaveo | territorio | inflar e coaxar, empurrões com as asas | `lab_inflar` | asas (ritual) | 3.043 | 0.672–1.209 | 1.209–2.821 (1.309) | `lab_atk_empurrao_asas` | `lab_atk_empurrao_asas_erro` | 2.821–3.761 (erro até 4.066) |
| brejaveo | carnivoro | foge para a água | `lab_salto_fuga` | — | — | — | — | — | — | — |
| brotarro | hunter | foge para a toca | `lab_corrida`, `lab_abrigar` | — | — | — | — | — | — | — |
| brotarro | presa | — | — | — | — | — | — | — | — | — |
| brotarro | territorio | empurrões de focinho | — | focinho (ritual) | 0.521 | 0.413–0.743 | 0.743–1.733 (0.843) | `lab_atk_empurrao_focinho` | `lab_atk_empurrao_focinho_erro` | 1.733–2.31 (erro até 2.498) |
| brotarro | carnivoro | — | — | — | — | — | — | — | — | — |
| carniroca | hunter | voa para longe; ameaçada na carcaça, abre as asas e bica | `lab_decolar_fuga`, `lab_exibicao` | bico | 0.444 | 0.225–0.39 | 0.39–0.55 (0.49) | `lab_atk_bicada` | `lab_atk_bicada_erro` | 0.55–0.925 (erro até 1.113) |
| carniroca | presa | mergulho curto sobre presa ferida ou filhote | — | garras | 0.453 | 0.375–0.75 | 0.75–0.938 (0.85) | `lab_atk_mergulho_aereo_garras` | `lab_atk_mergulho_aereo_garras_erro` | 0.938–1.613 (erro até 1.8) |
| carniroca | territorio | brigas barulhentas de asa na carcaça | — | asas | 0.333 | 0.262–0.487 | 0.487–0.647 (0.587) | `lab_atk_golpe_asa` | `lab_atk_golpe_asa_erro` | 0.647–1.172 (erro até 1.36) |
| carniroca | carnivoro | cede a carcaça, espera por perto | `lab_recuo` | — | — | — | — | — | — | — |
| cascarrumo | hunter | enrola-se na carapaça | `lab_abrigar` | — | — | — | — | — | — | — |
| cascarrumo | presa | — | — | — | — | — | — | — | — | — |
| cascarrumo | territorio | — | — | — | — | — | — | — | — | — |
| cascarrumo | carnivoro | — | — | — | — | — | — | — | — | — |
| casquim | hunter | assobio e mergulho na toca | `lab_chamado`, `lab_abrigar` | — | — | — | — | — | — | — |
| casquim | presa | — | — | — | — | — | — | — | — | — |
| casquim | territorio | empurrões com os antebraços | — | bracos (ritual) | 1.288 | 0.413–0.743 | 0.743–1.733 (0.843) | `lab_atk_empurrao_bracos` | `lab_atk_empurrao_bracos_erro` | 1.733–2.31 (erro até 2.498) |
| casquim | carnivoro | — | — | — | — | — | — | — | — | — |
| caudraco | hunter | varre a cauda e bloqueia a toca com o corpo | `lab_abrigar` | cauda | 0.476 | 0.3–0.563 | 0.563–0.75 (0.662) | `lab_atk_cauda` | `lab_atk_cauda_erro` | 0.75–1.35 (erro até 1.538) |
| caudraco | presa | — | — | — | — | — | — | — | — | — |
| caudraco | territorio | golpes de cauda | — | cauda (ritual) | 0.492 | 0.345–0.647 | 0.647–0.862 (0.75) | `lab_atk_cauda_ritual` | `lab_atk_cauda_ritual_erro` | 0.862–1.552 (erro até 1.74) |
| caudraco | carnivoro | entra na fenda | `lab_abrigar` | — | — | — | — | — | — | — |
| cavoru | hunter | foge; acuado, investe e morde | `lab_corrida` | mordida | 2.014 | 0.19–0.428 | 0.428–0.637 (0.528) | `lab_atk_mordida_investida` | `lab_atk_mordida_investida_erro` | 0.637–1.351 (erro até 1.588) |
| cavoru | presa | — | — | — | — | — | — | — | — | — |
| cavoru | territorio | empurrões de ombro | — | ombro (ritual) | 1.172 | 0.523–0.942 | 0.942–2.197 (1.042) | `lab_atk_empurrao_ombro` | `lab_atk_empurrao_ombro_erro` | 2.197–2.93 (erro até 3.167) |
| cavoru | carnivoro | foge para o mato denso | `lab_corrida` | — | — | — | — | — | — | — |
| cervalume | hunter | foge em saltos | `lab_fuga_saltos` | — | — | — | — | — | — | — |
| cervalume | presa | — | — | — | — | — | — | — | — | — |
| cervalume | territorio | duelo de galhadas no cio | — | galhada (ritual) | 1.5 | 0.518–0.985 | 0.985–1.918 (1.085) | `lab_atk_duelo_galhada` | `lab_atk_duelo_galhada_erro` | 1.918–2.748 (erro até 3.007) |
| cervalume | carnivoro | — | — | — | — | — | — | — | — | — |
| cipria | hunter | foge em saltos | `lab_fuga_saltos` | — | — | — | — | — | — | — |
| cipria | presa | — | — | — | — | — | — | — | — | — |
| cipria | territorio | empurrões de testa | — | testa (ritual) | 0.409 | 0.413–0.743 | 0.743–1.733 (0.843) | `lab_atk_empurrao_testa` | `lab_atk_empurrao_testa_erro` | 1.733–2.31 (erro até 2.498) |
| cipria | carnivoro | — | — | — | — | — | — | — | — | — |
| clavascarnio | hunter | emerge da areia e golpeia com a pinça | `lab_abrigar` | pincas | 2.097 | 0.514–0.899 | 0.899–1.156 (0.999) | `lab_atk_pinca` | `lab_atk_pinca_erro` | 1.156–2.184 (erro até 2.506) |
| clavascarnio | presa | emboscada sob a areia por vibração | — | pincas | 2.097 | 0.193–0.964 | 0.964–1.221 (1.064) | `lab_atk_pinca_emboscada` | `lab_atk_pinca_emboscada_erro` | 1.221–2.249 (erro até 2.57) |
| clavascarnio | territorio | duelo de pinças | — | pincas (ritual) | 2.422 | 0.642–1.221 | 1.221–2.377 (1.321) | `lab_atk_duelo_pincas` | `lab_atk_duelo_pincas_erro` | 2.377–3.405 (erro até 3.726) |
| clavascarnio | carnivoro | pinça de ameaça e ataque | `lab_ameaca` | pincas | 2.097 | 0.514–0.899 | 0.899–1.156 (0.999) | `lab_atk_pinca` | `lab_atk_pinca_erro` | 1.156–2.184 (erro até 2.506) |
| cornevio | hunter | infla as costelas, mostra os chifres e foge | `lab_inflar`, `lab_exibicao`, `lab_corrida` | — | — | — | — | — | — | — |
| cornevio | presa | — | — | — | — | — | — | — | — | — |
| cornevio | territorio | exibição de chifres | `lab_exibicao` | — | — | — | — | — | — | — |
| cornevio | carnivoro | — | — | — | — | — | — | — | — | — |
| cromatil | hunter | muda de cor, congela, foge para a pedra | `lab_congelar`, `lab_corrida` | — | — | — | — | — | — | — |
| cromatil | presa | — | — | — | — | — | — | — | — | — |
| cromatil | territorio | balançar de cabeça e mudança de cor | `lab_exibicao` | — | — | — | — | — | — | — |
| cromatil | carnivoro | — | — | — | — | — | — | — | — | — |
| dodarro | hunter | abre as asas, bica e foge correndo | `lab_exibicao`, `lab_corrida` | bico | 1.541 | 0.36–0.623 | 0.623–0.783 (0.723) | `lab_atk_bicada` | `lab_atk_bicada_erro` | 0.783–1.383 (erro até 1.683) |
| dodarro | presa | — | — | — | — | — | — | — | — | — |
| dodarro | territorio | empurrões de peito | — | peito (ritual) | 1.336 | 0.659–1.187 | 1.187–2.77 (1.287) | `lab_atk_empurrao_peito` | `lab_atk_empurrao_peito_erro` | 2.77–3.693 (erro até 3.993) |
| dodarro | carnivoro | cede a carcaça | `lab_recuo` | — | — | — | — | — | — | — |
| dunebrio | hunter | enterra-se | `lab_abrigar` | — | — | — | — | — | — | — |
| dunebrio | presa | — | — | — | — | — | — | — | — | — |
| dunebrio | territorio | — | — | — | — | — | — | — | — | — |
| dunebrio | carnivoro | — | — | — | — | — | — | — | — | — |
| dunlingua | hunter | fica em pé e golpeia com as garras | `lab_erguer` | garra | 2.209 | 0.353–0.707 | 0.707–0.909 (0.808) | `lab_atk_garra` | `lab_atk_garra_erro` | 0.909–1.666 (erro até 1.919) |
| dunlingua | presa | — | — | — | — | — | — | — | — | — |
| dunlingua | territorio | empurrões e fungados | `lab_farejar` | bracos (ritual) | 2.142 | 0.555–1 | 1–2.333 (1.1) | `lab_atk_empurrao_bracos` | `lab_atk_empurrao_bracos_erro` | 2.333–3.11 (erro até 3.363) |
| dunlingua | carnivoro | ergue-se e mostra as garras | `lab_erguer`, `lab_exibicao` | — | — | — | — | — | — | — |
| escarvao | hunter | ergue as pinças e pica com o ferrão | `lab_ameaca` | ferrao | 2.031 | 0.415–0.737 | 0.737–0.903 (0.837) | `lab_atk_ferrao` | `lab_atk_ferrao_erro` | 0.903–1.548 (erro até 1.778) |
| escarvao | presa | espera enterrado, agarra com pinças e pica | — | pincas | 2.321 | 0.138–0.691 | 0.691–0.875 (0.791) | `lab_atk_pinca_emboscada` | `lab_atk_pinca_emboscada_erro` | 0.875–1.612 (erro até 1.842) |
| escarvao | territorio | duelo de pinças | — | pincas (ritual) | 2.254 | 0.461–0.875 | 0.875–1.704 (0.975) | `lab_atk_duelo_pincas` | `lab_atk_duelo_pincas_erro` | 1.704–2.441 (erro até 2.672) |
| escarvao | carnivoro | foge para a areia | `lab_corrida`, `lab_abrigar` | — | — | — | — | — | — | — |
| ferrunco | hunter | ergue-se e golpeia com as garras | `lab_erguer` | garra | 2.057 | 0.375–0.749 | 0.749–0.963 (0.856) | `lab_atk_garra` | `lab_atk_garra_erro` | 0.963–1.766 (erro até 2.033) |
| ferrunco | presa | — | — | — | — | — | — | — | — | — |
| ferrunco | territorio | exibição em pé | `lab_erguer` | — | — | — | — | — | — | — |
| ferrunco | carnivoro | fica em pé e golpeia | `lab_erguer` | garra | 2.057 | 0.375–0.749 | 0.749–0.963 (0.856) | `lab_atk_garra` | `lab_atk_garra_erro` | 0.963–1.766 (erro até 2.033) |
| folhisco | hunter | congela, examina, chama e dispara | `lab_congelar`, `lab_farejar`, `lab_chamado`, `lab_corrida` | — | — | — | — | — | — | — |
| folhisco | presa | — | — | — | — | — | — | — | — | — |
| folhisco | territorio | corridas curtas entre machos | `lab_fuga_zigue` | — | — | — | — | — | — | — |
| folhisco | carnivoro | — | — | — | — | — | — | — | — | — |
| fossario | hunter | mergulha na areia, deixa a cauda-isca | `lab_abrigar` | — | — | — | — | — | — | — |
| fossario | presa | — | — | — | — | — | — | — | — | — |
| fossario | territorio | empurrões | — | ombro (ritual) | 0.392 | 0.413–0.743 | 0.743–1.733 (0.843) | `lab_atk_empurrao_ombro` | `lab_atk_empurrao_ombro_erro` | 1.733–2.31 (erro até 2.498) |
| fossario | carnivoro | — | — | — | — | — | — | — | — | — |
| frutavil | hunter | voo curto para a árvore | `lab_decolar_fuga` | — | — | — | — | — | — | — |
| frutavil | presa | — | — | — | — | — | — | — | — | — |
| frutavil | territorio | disputas de poleiro | — | asas | 0.289 | 0.262–0.487 | 0.487–0.647 (0.587) | `lab_atk_golpe_asa` | `lab_atk_golpe_asa_erro` | 0.647–1.172 (erro até 1.36) |
| frutavil | carnivoro | — | — | — | — | — | — | — | — | — |
| fulgaronte | hunter | aviso elétrico, mordida investindo e chicote de cauda | — | descarga | 5.327 | 1.02–1.7 | 1.7–2.295 (1.8) | `lab_atk_descarga` | `lab_atk_descarga_erro` | 2.295–3.485 (erro até 3.91) |
| fulgaronte | hunter | aviso elétrico, mordida investindo e chicote de cauda | — | mordida | 8.396 | 0.34–0.765 | 0.765–1.139 (0.901) | `lab_atk_mordida_investida` | `lab_atk_mordida_investida_erro` | 1.139–2.414 (erro até 2.839) |
| fulgaronte | hunter | aviso elétrico, mordida investindo e chicote de cauda | — | cauda | 7.389 | 0.68–1.275 | 1.275–1.7 (1.479) | `lab_atk_cauda` | `lab_atk_cauda_erro` | 1.7–3.06 (erro até 3.485) |
| fulgaronte | presa | nado de espreita e mordida investindo | — | mordida | 8.396 | 0.34–0.765 | 0.765–1.139 (0.901) | `lab_atk_mordida_investida` | `lab_atk_mordida_investida_erro` | 1.139–2.414 (erro até 2.839) |
| fulgaronte | territorio | rugido e aviso elétrico | `lab_rugido` | descarga | 5.327 | 1.02–1.7 | 1.7–2.295 (1.8) | `lab_atk_descarga` | `lab_atk_descarga_erro` | 2.295–3.485 (erro até 3.91) |
| fulgaronte | carnivoro | enfrenta | — | mordida | 8.396 | 0.34–0.765 | 0.765–1.139 (0.901) | `lab_atk_mordida_investida` | `lab_atk_mordida_investida_erro` | 1.139–2.414 (erro até 2.839) |
| garruva | hunter | silvo, estalo de mandíbula, varrida de cauda e recuo | `lab_rugido`, `lab_recuo` | cauda | 1.788 | 0.458–0.859 | 0.859–1.145 (0.996) | `lab_atk_cauda` | `lab_atk_cauda_erro` | 1.145–2.062 (erro até 2.348) |
| garruva | presa | acaba com presa ferida | — | mordida | 2.782 | 0.401–0.802 | 0.802–1.054 (0.902) | `lab_atk_mordida` | `lab_atk_mordida_erro` | 1.054–1.913 (erro até 2.199) |
| garruva | territorio | silvo e investida curta na carcaça | `lab_rugido` | mordida | 3.51 | 0.229–0.515 | 0.515–0.767 (0.615) | `lab_atk_mordida_investida` | `lab_atk_mordida_investida_erro` | 0.767–1.626 (erro até 1.913) |
| garruva | carnivoro | disputa a carcaça com estalos | `lab_ameaca` | mordida | 2.782 | 0.401–0.802 | 0.802–1.054 (0.902) | `lab_atk_mordida` | `lab_atk_mordida_erro` | 1.054–1.913 (erro até 2.199) |
| gelfaro | hunter | espreita e investe | `lab_cauteloso` | mordida | 2.275 | 0.182–0.409 | 0.409–0.609 (0.509) | `lab_atk_mordida_investida` | `lab_atk_mordida_investida_erro` | 0.609–1.29 (erro até 1.517) |
| gelfaro | presa | espreita na neve e salto curto | `lab_cauteloso` | mordida | 2.814 | 0.363–0.772 | 0.772–1.045 (0.972) | `lab_atk_bote_mordida` | `lab_atk_bote_mordida_erro` | 1.045–1.862 (erro até 2.089) |
| gelfaro | territorio | uivo e postura | `lab_chamado`, `lab_exibicao` | — | — | — | — | — | — | — |
| gelfaro | carnivoro | evita o wyvern | `lab_recuo` | — | — | — | — | — | — | — |
| gravarto | hunter | ameaça, investe e morde; varre a cauda se cercado | `lab_ameaca` | mordida | 3.107 | 0.233–0.525 | 0.525–0.782 (0.625) | `lab_atk_mordida_investida` | `lab_atk_mordida_investida_erro` | 0.782–1.658 (erro até 1.949) |
| gravarto | hunter | ameaça, investe e morde; varre a cauda se cercado | `lab_ameaca` | cauda | 3.167 | 0.467–0.875 | 0.875–1.167 (1.016) | `lab_atk_cauda` | `lab_atk_cauda_erro` | 1.167–2.101 (erro até 2.393) |
| gravarto | presa | espreita, arrancada curta e mordida | `lab_cauteloso`, `lab_arrancar` | mordida | 2.326 | 0.409–0.817 | 0.817–1.074 (0.917) | `lab_atk_mordida` | `lab_atk_mordida_erro` | 1.074–1.949 (erro até 2.241) |
| gravarto | territorio | ameaça e varrida de cauda | `lab_ameaca` | cauda (ritual) | 3.279 | 0.537–1.007 | 1.007–1.342 (1.168) | `lab_atk_cauda_ritual` | `lab_atk_cauda_ritual_erro` | 1.342–2.416 (erro até 2.708) |
| gravarto | carnivoro | ameaça e disputa | `lab_ameaca` | mordida | 2.326 | 0.409–0.817 | 0.817–1.074 (0.917) | `lab_atk_mordida` | `lab_atk_mordida_erro` | 1.074–1.949 (erro até 2.241) |
| lagarto_papagaio | hunter | solta gás venenoso e recua | `lab_recuo` | gas | 1.404 | 0.564–1.127 | 1.127–1.803 (1.24) | `lab_atk_gas` | `lab_atk_gas_erro` | 1.803–2.592 (erro até 2.874) |
| lagarto_papagaio | presa | bote em insetos | — | bico | 1.694 | 0.338–0.586 | 0.586–0.746 (0.686) | `lab_atk_bicada` | `lab_atk_bicada_erro` | 0.746–1.31 (erro até 1.591) |
| lagarto_papagaio | territorio | exibição de crista | `lab_exibicao` | — | — | — | — | — | — | — |
| lagarto_papagaio | carnivoro | gás de defesa | — | gas | 1.404 | 0.564–1.127 | 1.127–1.803 (1.24) | `lab_atk_gas` | `lab_atk_gas_erro` | 1.803–2.592 (erro até 2.874) |
| lajurim | hunter | entra na fenda e trava o corpo | `lab_abrigar` | — | — | — | — | — | — | — |
| lajurim | presa | — | — | — | — | — | — | — | — | — |
| lajurim | territorio | empurrões | — | flanco (ritual) | 0.378 | 0.413–0.743 | 0.743–1.733 (0.843) | `lab_atk_empurrao_flanco` | `lab_atk_empurrao_flanco_erro` | 1.733–2.31 (erro até 2.498) |
| lajurim | carnivoro | — | — | — | — | — | — | — | — | — |
| lobrapedra | hunter | cerca em matilha e morde | `lab_curva_esq` | mordida | 1.442 | 0.322–0.644 | 0.644–0.847 (0.744) | `lab_atk_mordida` | `lab_atk_mordida_erro` | 0.847–1.537 (erro até 1.767) |
| lobrapedra | presa | perseguição em matilha | `lab_corrida` | mordida | 1.971 | 0.184–0.414 | 0.414–0.617 (0.514) | `lab_atk_mordida_investida` | `lab_atk_mordida_investida_erro` | 0.617–1.307 (erro até 1.537) |
| lobrapedra | territorio | rosnado e postura | `lab_rugido`, `lab_exibicao` | — | — | — | — | — | — | — |
| lobrapedra | carnivoro | matilha encara e afugenta | `lab_ameaca` | — | — | — | — | — | — | — |
| mastelio | hunter | ameaça com a tromba, carga se ameaçado | `lab_ameaca` | tromba | 6.265 | 0.832–1.941 | 1.941–2.287 (2.107) | `lab_atk_carga_tromba` | `lab_atk_carga_tromba_erro` | 2.287–3.674 (erro até 4.02) |
| mastelio | presa | — | — | — | — | — | — | — | — | — |
| mastelio | territorio | empurrões de testa | — | testa (ritual) | 2.751 | 0.762–1.372 | 1.372–3.202 (1.472) | `lab_atk_empurrao_testa` | `lab_atk_empurrao_testa_erro` | 3.202–4.27 (erro até 4.616) |
| mastelio | carnivoro | carga em defesa dos filhotes | — | tromba | 6.265 | 0.832–1.941 | 1.941–2.287 (2.107) | `lab_atk_carga_tromba` | `lab_atk_carga_tromba_erro` | 2.287–3.674 (erro até 4.02) |
| nevisco | hunter | foge saltando | `lab_fuga_saltos` | — | — | — | — | — | — | — |
| nevisco | presa | — | — | — | — | — | — | — | — | — |
| nevisco | territorio | empurrões de chifre | — | chifre (ritual) | 1.034 | 0.413–0.743 | 0.743–1.733 (0.843) | `lab_atk_empurrao_chifre` | `lab_atk_empurrao_chifre_erro` | 1.733–2.31 (erro até 2.498) |
| nevisco | carnivoro | — | — | — | — | — | — | — | — | — |
| nharuk | hunter | espreita, ameaça e bote com garras | `lab_cauteloso`, `lab_ameaca` | garra | 3.055 | 0.411–0.873 | 0.873–1.181 (1.098) | `lab_atk_bote_garra` | `lab_atk_bote_garra_erro` | 1.181–2.104 (erro até 2.361) |
| nharuk | presa | espreita, bote e mordida | `lab_cauteloso` | mordida | 3.055 | 0.411–0.873 | 0.873–1.181 (1.098) | `lab_atk_bote_mordida` | `lab_atk_bote_mordida_erro` | 1.181–2.104 (erro até 2.361) |
| nharuk | territorio | rugido e postura | `lab_rugido`, `lab_exibicao` | — | — | — | — | — | — | — |
| nharuk | carnivoro | ameaça e pode atacar | `lab_ameaca` | garra | 1.436 | 0.359–0.719 | 0.719–0.924 (0.821) | `lab_atk_garra` | `lab_atk_garra_erro` | 0.924–1.694 (erro até 1.95) |
| nivelio | hunter | salta para longe | `lab_salto_fuga` | — | — | — | — | — | — | — |
| nivelio | presa | — | — | — | — | — | — | — | — | — |
| nivelio | territorio | — | — | — | — | — | — | — | — | — |
| nivelio | carnivoro | — | — | — | — | — | — | — | — | — |
| pica_termita | hunter | voa para longe | `lab_decolar_fuga` | — | — | — | — | — | — | — |
| pica_termita | presa | — | — | — | — | — | — | — | — | — |
| pica_termita | territorio | tamborilar e voo de perseguição | `lab_tamborilar`, `lab_decolar_fuga` | — | — | — | — | — | — | — |
| pica_termita | carnivoro | — | — | — | — | — | — | — | — | — |
| quedravo | hunter | voo rasante e garras | — | garras | 2.147 | 0.57–1.139 | 1.139–1.424 (1.276) | `lab_atk_mergulho_aereo_garras` | `lab_atk_mergulho_aereo_garras_erro` | 1.424–2.449 (erro até 2.734) |
| quedravo | presa | agarra em voo e solta sobre as rochas | — | agarrar | 2.147 | 0.57–1.139 | 1.139–1.424 (1.276) | `lab_atk_mergulho_aereo_agarrar` | `lab_atk_mergulho_aereo_agarrar_erro` | 1.424–2.449 (erro até 2.734) |
| quedravo | territorio | voos de exibição | `lab_exibicao` | — | — | — | — | — | — | — |
| quedravo | carnivoro | voo de intimidação | `lab_exibicao` | — | — | — | — | — | — | — |
| raizauro | hunter | bate a cauda e recua | `lab_recuo` | cauda | 1.675 | 0.441–0.826 | 0.826–1.101 (0.958) | `lab_atk_cauda` | `lab_atk_cauda_erro` | 1.101–1.983 (erro até 2.258) |
| raizauro | presa | — | — | — | — | — | — | — | — | — |
| raizauro | territorio | empurrões de flanco | — | flanco (ritual) | 2.312 | 0.606–1.09 | 1.09–2.544 (1.19) | `lab_atk_empurrao_flanco` | `lab_atk_empurrao_flanco_erro` | 2.544–3.392 (erro até 3.668) |
| raizauro | carnivoro | varre a cauda | — | cauda | 1.675 | 0.441–0.826 | 0.826–1.101 (0.958) | `lab_atk_cauda` | `lab_atk_cauda_erro` | 1.101–1.983 (erro até 2.258) |
| rambrel | hunter | foge saltando | `lab_fuga_saltos` | — | — | — | — | — | — | — |
| rambrel | presa | — | — | — | — | — | — | — | — | — |
| rambrel | territorio | duelo de chifres | — | chifres (ritual) | 1.614 | 0.693–1.317 | 1.317–2.564 (1.417) | `lab_atk_duelo_chifres` | `lab_atk_duelo_chifres_erro` | 2.564–3.673 (erro até 4.019) |
| rambrel | carnivoro | — | — | — | — | — | — | — | — | — |
| rambrel_chapadas | hunter | foge pelas encostas | `lab_fuga_saltos` | — | — | — | — | — | — | — |
| rambrel_chapadas | presa | — | — | — | — | — | — | — | — | — |
| rambrel_chapadas | territorio | duelo de chifres | — | chifres (ritual) | 2.348 | 0.793–1.507 | 1.507–2.934 (1.607) | `lab_atk_duelo_chifres` | `lab_atk_duelo_chifres_erro` | 2.934–4.203 (erro até 4.6) |
| rambrel_chapadas | carnivoro | — | — | — | — | — | — | — | — | — |
| rocantraz | hunter | rugido, investida, golpe e esmagamento | `lab_rugido` | cabeca | 6.065 | 1.02–2.38 | 2.38–2.805 (2.584) | `lab_atk_carga_cabeca` | `lab_atk_carga_cabeca_erro` | 2.805–4.505 (erro até 4.93) |
| rocantraz | hunter | rugido, investida, golpe e esmagamento | `lab_rugido` | garra | 1.872 | 0.595–1.19 | 1.19–1.53 (1.36) | `lab_atk_garra` | `lab_atk_garra_erro` | 1.53–2.805 (erro até 3.23) |
| rocantraz | presa | investida explosiva curta | — | mordida | 3.923 | 0.34–0.765 | 0.765–1.139 (0.901) | `lab_atk_mordida_investida` | `lab_atk_mordida_investida_erro` | 1.139–2.414 (erro até 2.839) |
| rocantraz | territorio | rugido e golpe | `lab_rugido` | mordida | 1.866 | 0.654–1.309 | 1.309–1.72 (1.459) | `lab_atk_mordida_ritual` | `lab_atk_mordida_ritual_erro` | 1.72–3.123 (erro até 3.548) |
| rocantraz | carnivoro | enfrenta | — | garra | 1.872 | 0.595–1.19 | 1.19–1.53 (1.36) | `lab_atk_garra` | `lab_atk_garra_erro` | 1.53–2.805 (erro até 3.23) |
| serpaduna | hunter | silvo de aviso, bote e constrição | `lab_rugido`, `lab_constricao` | mordida | 14.588 | 0.262–0.525 | 0.525–0.69 (0.625) | `lab_atk_mordida` | `lab_atk_mordida_erro` | 0.69–1.252 (erro até 1.44) |
| serpaduna | presa | emboscada térmica, bote e constrição | `lab_constricao` | mordida | 14.588 | 0.262–0.525 | 0.525–0.69 (0.625) | `lab_atk_mordida` | `lab_atk_mordida_erro` | 0.69–1.252 (erro até 1.44) |
| serpaduna | territorio | silvo | `lab_rugido` | — | — | — | — | — | — | — |
| serpaduna | carnivoro | silvo e recuo | `lab_rugido`, `lab_recuo` | — | — | — | — | — | — | — |
| serracorion | hunter | pinça e ferrão | — | pincas | 6.58 | 0.68–1.19 | 1.19–1.53 (1.309) | `lab_atk_pinca` | `lab_atk_pinca_erro` | 1.53–2.89 (erro até 3.315) |
| serracorion | hunter | pinça e ferrão | — | ferrao | 7.256 | 0.765–1.36 | 1.36–1.666 (1.513) | `lab_atk_ferrao` | `lab_atk_ferrao_erro` | 1.666–2.856 (erro até 3.281) |
| serracorion | presa | emboscada com pinça e ferrão | — | pincas | 6.581 | 0.255–1.275 | 1.275–1.615 (1.394) | `lab_atk_pinca_emboscada` | `lab_atk_pinca_emboscada_erro` | 1.615–2.975 (erro até 3.4) |
| serracorion | territorio | duelo de pinças | — | pincas (ritual) | 6.44 | 0.85–1.615 | 1.615–3.145 (1.717) | `lab_atk_duelo_pincas` | `lab_atk_duelo_pincas_erro` | 3.145–4.505 (erro até 4.93) |
| serracorion | carnivoro | enfrenta | — | pincas | 6.58 | 0.68–1.19 | 1.19–1.53 (1.309) | `lab_atk_pinca` | `lab_atk_pinca_erro` | 1.53–2.89 (erro até 3.315) |
| sevilho | hunter | foge para a toca | `lab_corrida`, `lab_abrigar` | — | — | — | — | — | — | — |
| sevilho | presa | — | — | — | — | — | — | — | — | — |
| sevilho | territorio | empurrões | — | ombro (ritual) | 0.374 | 0.413–0.743 | 0.743–1.733 (0.843) | `lab_atk_empurrao_ombro` | `lab_atk_empurrao_ombro_erro` | 1.733–2.31 (erro até 2.498) |
| sevilho | carnivoro | — | — | — | — | — | — | — | — | — |
| silvarano | hunter | foge; acuado, varre a cauda | `lab_corrida` | cauda | 1.049 | 0.458–0.858 | 0.858–1.144 (0.995) | `lab_atk_cauda` | `lab_atk_cauda_erro` | 1.144–2.059 (erro até 2.345) |
| silvarano | presa | — | — | — | — | — | — | — | — | — |
| silvarano | territorio | exibição de crista | `lab_exibicao` | — | — | — | — | — | — | — |
| silvarano | carnivoro | — | — | — | — | — | — | — | — | — |
| sirocauro | hunter | investida e mordida | — | mordida | 8.338 | 0.34–0.765 | 0.765–1.139 (0.901) | `lab_atk_mordida_investida` | `lab_atk_mordida_investida_erro` | 1.139–2.414 (erro até 2.839) |
| sirocauro | presa | perseguição e mordida | `lab_corrida` | mordida | 6.219 | 0.595–1.19 | 1.19–1.564 (1.326) | `lab_atk_mordida` | `lab_atk_mordida_erro` | 1.564–2.839 (erro até 3.264) |
| sirocauro | territorio | rugido e cabeçadas | `lab_rugido` | cabeca (ritual) | 4.904 | 0.85–1.615 | 1.615–3.145 (1.717) | `lab_atk_duelo_cabeca` | `lab_atk_duelo_cabeca_erro` | 3.145–4.505 (erro até 4.93) |
| sirocauro | carnivoro | enfrenta | `lab_ameaca` | mordida | 6.219 | 0.595–1.19 | 1.19–1.564 (1.326) | `lab_atk_mordida` | `lab_atk_mordida_erro` | 1.564–2.839 (erro até 3.264) |
| talvero | hunter | foge a galope; coice se acuado | `lab_corrida` | cascos | 1.836 | 0.521–0.912 | 0.912–1.146 (1.029) | `lab_atk_coice` | `lab_atk_coice_erro` | 1.146–2.188 (erro até 2.514) |
| talvero | presa | — | — | — | — | — | — | — | — | — |
| talvero | territorio | coices e empinadas | — | cascos (ritual) | 1.836 | 0.521–0.912 | 0.912–1.146 (1.029) | `lab_atk_coice_ritual` | `lab_atk_coice_ritual_erro` | 1.146–2.188 (erro até 2.514) |
| talvero | carnivoro | — | — | — | — | — | — | — | — | — |
| tarruco | hunter | foge; acuado, investe | `lab_corrida` | presas | 1.676 | 0.45–1.05 | 1.05–1.238 (1.15) | `lab_atk_carga_presas` | `lab_atk_carga_presas_erro` | 1.238–1.988 (erro até 2.175) |
| tarruco | presa | — | — | — | — | — | — | — | — | — |
| tarruco | territorio | empurrões de focinho | — | focinho (ritual) | 0.603 | 0.413–0.743 | 0.743–1.733 (0.843) | `lab_atk_empurrao_focinho` | `lab_atk_empurrao_focinho_erro` | 1.733–2.31 (erro até 2.498) |
| tarruco | carnivoro | — | — | — | — | — | — | — | — | — |
| torvalho | hunter | pisoteia, abaixa os chifres e carrega | `lab_raspar` | chifres | 3.997 | 0.718–1.675 | 1.675–1.974 (1.819) | `lab_atk_carga_chifres` | `lab_atk_carga_chifres_erro` | 1.974–3.171 (erro até 3.47) |
| torvalho | presa | — | — | — | — | — | — | — | — | — |
| torvalho | territorio | empurrões de chifre | — | chifre (ritual) | 1.414 | 0.658–1.185 | 1.185–2.764 (1.285) | `lab_atk_empurrao_chifre` | `lab_atk_empurrao_chifre_erro` | 2.764–3.686 (erro até 3.985) |
| torvalho | carnivoro | carga em defesa | — | chifres | 3.997 | 0.718–1.675 | 1.675–1.974 (1.819) | `lab_atk_carga_chifres` | `lab_atk_carga_chifres_erro` | 1.974–3.171 (erro até 3.47) |
| torvardo | hunter | carga frontal | — | chifres | 6.15 | 0.85–1.984 | 1.984–2.339 (2.155) | `lab_atk_carga_chifres` | `lab_atk_carga_chifres_erro` | 2.339–3.756 (erro até 4.111) |
| torvardo | presa | — | — | — | — | — | — | — | — | — |
| torvardo | territorio | empurrões de testa | — | testa (ritual) | 2.396 | 0.78–1.403 | 1.403–3.274 (1.503) | `lab_atk_empurrao_testa` | `lab_atk_empurrao_testa_erro` | 3.274–4.366 (erro até 4.72) |
| torvardo | carnivoro | carga em defesa | — | chifres | 6.15 | 0.85–1.984 | 1.984–2.339 (2.155) | `lab_atk_carga_chifres` | `lab_atk_carga_chifres_erro` | 2.339–3.756 (erro até 4.111) |
| tufrilo | hunter | foge para a toca | `lab_corrida`, `lab_abrigar` | — | — | — | — | — | — | — |
| tufrilo | presa | — | — | — | — | — | — | — | — | — |
| tufrilo | territorio | boxe | — | patas (ritual) | 0.294 | 0.45–0.675 | 0.675–1.35 (0.775) | `lab_atk_boxe` | `lab_atk_boxe_erro` | 1.35–1.875 (erro até 2.063) |
| tufrilo | carnivoro | — | — | — | — | — | — | — | — | — |
| tufrino | hunter | foge e voa baixo | `lab_corrida` | — | — | — | — | — | — | — |
| tufrino | presa | — | — | — | — | — | — | — | — | — |
| tufrino | territorio | eriçar de penas | `lab_exibicao` | — | — | — | — | — | — | — |
| tufrino | carnivoro | — | — | — | — | — | — | — | — | — |
| tumbira | hunter | foge; acuado, investe | `lab_corrida` | focinho | 0.643 | 0.45–1.05 | 1.05–1.238 (1.15) | `lab_atk_carga_focinho` | `lab_atk_carga_focinho_erro` | 1.238–1.988 (erro até 2.175) |
| tumbira | presa | — | — | — | — | — | — | — | — | — |
| tumbira | territorio | empurrões de focinho | — | focinho (ritual) | 0.7 | 0.413–0.743 | 0.743–1.733 (0.843) | `lab_atk_empurrao_focinho` | `lab_atk_empurrao_focinho_erro` | 1.733–2.31 (erro até 2.498) |
| tumbira | carnivoro | — | — | — | — | — | — | — | — | — |
| turvagal | hunter | bocejo de ameaça e carga | `lab_ameaca` | massa | 4.319 | 0.651–1.519 | 1.519–1.791 (1.65) | `lab_atk_carga_massa` | `lab_atk_carga_massa_erro` | 1.791–2.876 (erro até 3.147) |
| turvagal | presa | — | — | — | — | — | — | — | — | — |
| turvagal | territorio | bocejo e empurrões | `lab_ameaca` | testa (ritual) | 2.113 | 0.597–1.074 | 1.074–2.507 (1.174) | `lab_atk_empurrao_testa` | `lab_atk_empurrao_testa_erro` | 2.507–3.343 (erro até 3.614) |
| turvagal | carnivoro | carga | — | massa | 4.319 | 0.651–1.519 | 1.519–1.791 (1.65) | `lab_atk_carga_massa` | `lab_atk_carga_massa_erro` | 1.791–2.876 (erro até 3.147) |
| varrisco | hunter | espreita, finta, bote e garra em foice | `lab_cauteloso`, `lab_finta` | foice | 2.908 | 0.446–0.948 | 0.948–1.283 (1.193) | `lab_atk_bote_foice` | `lab_atk_bote_foice_erro` | 1.283–2.286 (erro até 2.565) |
| varrisco | presa | espreita, bote e garra | `lab_cauteloso` | garra | 2.908 | 0.446–0.948 | 0.948–1.283 (1.193) | `lab_atk_bote_garra` | `lab_atk_bote_garra_erro` | 1.283–2.286 (erro até 2.565) |
| varrisco | territorio | rugido e mordidas | `lab_rugido` | mordida | 1.14 | 0.429–0.859 | 0.859–1.129 (0.959) | `lab_atk_mordida_ritual` | `lab_atk_mordida_ritual_erro` | 1.129–2.049 (erro até 2.328) |
| varrisco | carnivoro | foge do rocantraz | `lab_corrida` | — | — | — | — | — | — | — |
| velsari | hunter | foge em saltos | `lab_fuga_saltos` | — | — | — | — | — | — | — |
| velsari | presa | — | — | — | — | — | — | — | — | — |
| velsari | territorio | empurrões de chifre | — | chifre (ritual) | 0.91 | 0.49–0.882 | 0.882–2.058 (0.982) | `lab_atk_empurrao_chifre` | `lab_atk_empurrao_chifre_erro` | 2.058–2.743 (erro até 2.966) |
| velsari | carnivoro | — | — | — | — | — | — | — | — | — |
| velufim | hunter | voa para longe | `lab_decolar_fuga` | — | — | — | — | — | — | — |
| velufim | presa | — | — | — | — | — | — | — | — | — |
| velufim | territorio | voos de perseguição | `lab_fuga_zigue` | — | — | — | — | — | — | — |
| velufim | carnivoro | — | — | — | — | — | — | — | — | — |
| wyvern_montanha | hunter | rugido, mordida de cobra e golpe de asa | `lab_rugido` | mordida | 4.368 | 0.25–0.563 | 0.563–0.838 (0.663) | `lab_atk_mordida_investida` | `lab_atk_mordida_investida_erro` | 0.838–1.775 (erro até 2.088) |
| wyvern_montanha | hunter | rugido, mordida de cobra e golpe de asa | `lab_rugido` | asas | 3.072 | 0.438–0.813 | 0.813–1.063 (0.938) | `lab_atk_golpe_asa` | `lab_atk_golpe_asa_erro` | 1.063–1.938 (erro até 2.25) |
| wyvern_montanha | presa | mergulho e mordida | — | mordida | 3.514 | 0.625–1.25 | 1.25–1.563 (1.4) | `lab_atk_mergulho_aereo_mordida` | `lab_atk_mergulho_aereo_mordida_erro` | 1.563–2.688 (erro até 3) |
| wyvern_montanha | territorio | rugido e voo de exibição | `lab_rugido`, `lab_exibicao` | — | — | — | — | — | — | — |
| wyvern_montanha | carnivoro | enfrenta | — | mordida | 4.368 | 0.25–0.563 | 0.563–0.838 (0.663) | `lab_atk_mordida_investida` | `lab_atk_mordida_investida_erro` | 0.838–1.775 (erro até 2.088) |

Esquiva e fuga de cada espécie usam os clipes `lab_esquiva_esq`, `lab_esquiva_dir`, `lab_fuga_zigue`, `lab_fuga_saltos`, `lab_corrida` ou `lab_abrigar` conforme o repertório; interrupção toca `lab_golpe_frente`.
