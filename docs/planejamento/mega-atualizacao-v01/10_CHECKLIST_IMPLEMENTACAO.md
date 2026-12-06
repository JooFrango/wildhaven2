# 10 — Checklist de implementação

Marque cada item ao concluir e registre a evidência (comando, commit, relatório) no `RELATORIO-VNN.md`. Um item marcado sem evidência **não conta**.

---

## 0. Preparação (antes da V01)

- [ ] Li `00` a `12` deste pacote, o `AGENTS.md` e os documentos de `09` §8.
- [ ] Confirmei acesso a `JooFrango/wildhaven2` e busquei todas as branches (`git fetch origin`).
- [ ] Verifiquei se os PRs #10–#14 mudaram desde 2026-12-06 (commits `27d3f12`, `270b181`, `681f7e5`, `f7bb54d`). Se mudaram, registrei a diferença.
- [ ] Obtive do responsável (ou registrei a proposta padrão de `05` §6):
  - [ ] base `27d3f12` ou `ed4997d`;
  - [ ] pasta `game/build-real-v05/` ou edição da v04-2;
  - [ ] duração do dia ecológico.
- [ ] Rodei e registrei: `cargo test -p wh-core --release` (esperado 23/23), `encontros-rs` (6/6; matriz 505/505), laboratórios (IA 193/195, Hunters 127/127, codex 24/24, áudio 9/9).
- [ ] Consegui gerar os dados físicos e rodar o servidor e o cliente (README da Build Real). Se não, registrei o bloqueio.
- [ ] Criei a branch da V01 e o PR em rascunho (sem merge).

## V01 — Fundação

- [ ] Linha de base medida (B1, B2, B4, B5, B8) na V04.2.1 e registrada com máquina, comando e data.
- [ ] Pasta `BR/` criada como cópia pura no primeiro commit (se aprovada).
- [ ] `TempoSim` persistido e restaurado; `World::new` recebe o tempo.
- [ ] Criaturas serializadas, com contador de id persistido.
- [ ] Abate de Hunter define `carcass_since_s` (BUG-03).
- [ ] `EventoSim` + tradutor para `Event`; HUD e diário inalterados.
- [ ] Estado `Congelada` explícito, com teste.
- [ ] `world-state.v2` + migração v1 + cópia v1.
- [ ] *Digest* no `wh-sim-check`.
- [ ] Testes: `T-V01-RECARGA`, `T-V01-CARCACA-HUNTER`, `C18`, `C19` (parcial).
- [ ] *Gates* G1–G10; *flag* `WH_MEGA_V01=0` testada.
- [ ] `RELATORIO-V01.md`.

## V02 — Dados e mundo

- [ ] Compilador de perfis com precedência e proveniência; aliases.
- [ ] 34 espécies da Build Real + perfis das demais (60) compilados; só as 34 habilitadas para *spawn*.
- [ ] Relatório de conflitos de dados.
- [ ] Proposta de classe de porte enviada ao responsável.
- [ ] Relatório de orçamento de triângulos (nenhum asset trocado).
- [ ] `ProvedorMundo` com `Mapa272` e `Sintetico`; grade ecológica; camada eco pré-computada.
- [ ] `climate_tiles` substituído por `nos_clima()`.
- [ ] `T-V02-PARIDADE-DADOS` (*digest* idêntico) e `T-V02-MUNDO-SINTETICO`.
- [ ] *Gates*; *flag*; relatório.

## V03 — Níveis e continuidade

- [ ] Testes de continuidade escritos **antes** do porte.
- [ ] Níveis N1/N2a/N2b/N3 com histerese e prisões de nível.
- [ ] Livro-razão; `derivar_semente`.
- [ ] Integração preguiçosa de necessidades.
- [ ] Compactas, populações por célula, povoamento inicial.
- [ ] Materialização e compactação com regras de elegibilidade.
- [ ] Passo N3 fatiado.
- [ ] Defeitos do laboratório **não** portados (conferido no código).
- [ ] *Spawn* legado só sob *flag*; congelamento distante removido.
- [ ] `C17`, `C19`, `C21`, `T-V03-*`.
- [ ] 24 h simuladas sem violação no mapa 272 e no sintético.
- [ ] *Gates*; *flag*; relatório.

## V04 — Saúde

- [ ] Tabelas de regiões por plano corporal (incluindo humano).
- [ ] `ferir`, `integrar` (forma fechada), `fator_mobilidade`, doenças, infecção; veneno sob *flag*.
- [ ] Hunters migrados para `Saude`; 7/7 `gameplay_rules`.
- [ ] Snapshot `mob?`, `ferido?`.
- [ ] `C12` (mecânico), `T-V04-*`.
- [ ] Busca no código: nenhuma operação zera sangramento fora de tratamento ou cicatrização.
- [ ] *Gates*; *flag*; relatório.

## V05 — IA e percepção

- [ ] Camadas reflexo/compromisso/utilidade, com o contrato de intenção mantido.
- [ ] Curvas de utilidade do perfil; inércia; tempo mínimo por objetivo; registro de motivo e pontuação.
- [ ] Compromissos persistidos.
- [ ] Barramento de estímulos; percepção comum a criatura e Hunter; memória com decaimento.
- [ ] Alarme e contágio; abrigo como objetivo.
- [ ] Ferramenta `depurar-ia`.
- [ ] `C01` (sem contato), `C05` (alarme), `C08` (lógico), `C11`, `T-V05-SEM-ONISCIENCIA`.
- [ ] Paridade de tendências com 3 cenários do laboratório.
- [ ] *Gates*; *flag*; relatório.

## V06 — Ecossistema

- [ ] `vida` (dia ecológico) com paridade discreta com `vida.js`.
- [ ] Recursos por célula; cadeia alimentar; carcaças com conservação de massa; necrófagos.
- [ ] Doenças com teto de prevalência; migração; sentinela de extinção sem reposição.
- [ ] Memória de perigo pelas caçadas.
- [ ] Relatório de população (gráficos de 365 dias, 3 sementes).
- [ ] `C01` completo, `C03`, `C13`, `C14`, `C15`, `C16`, `T-V06-SEM-RESPAWN`.
- [ ] *Gates*; *flag*; relatório.

## V07 — Locomoção, animação, orçamento visual

- [ ] Ferramenta `passada` → marchas no perfil.
- [ ] Aceleração, frenagem e giro máximo no `Mover`; giro por clipes com histerese.
- [ ] Separação de corpos (caixas orientadas + cápsulas; quem avançou).
- [ ] Contrato `anim` no snapshot.
- [ ] Ferramenta `trilhas-contato` (SHA do GLB verificado) para arumbar, sirocauro, varrisco.
- [ ] Cliente: `timeScale`, inercialização, âncora de pés, IK de pés no LOD0, fusão de malhas, *pooling*.
- [ ] *Gate* de orçamento para assets **novos** (relatório, sem trocar aprovados).
- [ ] `T-V07-PES`, `T-V07-GIRO`, `T-V07-SOBREPOSICAO`, `C12` (visual), `C20` (render).
- [ ] B3 medido (máquina declarada); roteiro entregue para Iris Xe.
- [ ] Gravações antes/depois para o responsável.
- [ ] *Gates*; *flags*; relatório.

## V08 — Áudio

- [ ] `MotorAudio` e marcadores em TypeScript; testes portados (9).
- [ ] Banco por espécie a partir dos manifestos; pacote gerado; masters intactos.
- [ ] Eventos do servidor → som; passos por superfície; som de contato só no `Acerto`.
- [ ] Oclusão, ambiente, virtualização, carga sob demanda, prioridades, configurações.
- [ ] `T-V08-SINCRONIA`, `T-V08-SEM-EFEITO-NA-SIM`, `C08` (audível).
- [ ] Gravações com som para escuta; aprovação artística registrada como **pendente** até a escuta.
- [ ] *Gates*; relatório.

## V09 — Combate entre criaturas

- [ ] `encontros` no workspace (6/6, 505/505 mantidos).
- [ ] `contato` por trilhas; linha sólida; armadura, raspão, desvio, erro com folga.
- [ ] Calibração N2 por varredura de N1 (40 sementes por par e contexto).
- [ ] Comportamentos de luta (avaliação, ameaça, circulação, investida, esquiva, recuo, contra-ataque, perseguição, carcaça, filhotes, ceder, desistir).
- [ ] VFX e som no ponto de contato.
- [ ] `C01`–`C04` com contato, `C20`, `T-V09-*`.
- [ ] Lutas s29 e s32 regravadas no cliente da Build Real para o responsável.
- [ ] Só o par-piloto liberado, salvo aprovação.
- [ ] *Gates*; *flag*; relatório.

## V10 — Hunter × criatura

- [ ] Repertório por arma × nível mapeado para os clipes existentes; lacunas listadas.
- [ ] Bloqueio, esquiva, contra-ataque, fadiga, regiões, quedas, armadilhas, ataque furtivo.
- [ ] IA tática (alvo, risco, oportunidade, defesa, proteção, recuo, ajuda, coordenação, arma, abandono).
- [ ] Resgate e morte permanente intactos.
- [ ] Ports dos cenários do codex (14, 16, 17, 19).
- [ ] `C09`, `C10`, `T-V10-*`.
- [ ] Montaria e laço registrados como fora do escopo, para decisão do responsável.
- [ ] *Gates*; *flag*; relatório.

## V11 — Social

- [ ] Grupos, papéis, hierarquia, sentinela; relações.
- [ ] Comunicação por estímulos; proteção de filhotes; defesa coletiva; caça cooperativa; fuga coletiva; dispersão; reagrupamento; competição.
- [ ] `C05`, `C06`, `C07` completos; `T-V11-SOLITARIO-NUNCA-AGRUPA`.
- [ ] *Gates*; *flag*; relatório.

## V12 — Ambiente e continente

- [ ] Clima universal (frentes por janela de tempo); estações; o clima sai do `GameState` com migração.
- [ ] Recursos sazonais; neblina; temperatura; abrigo e cavernas; rios e lagos; meio `agua`.
- [ ] `weatherfx.ts` no clima universal.
- [ ] Adaptador do novo continente **se** houver dados publicados; senão, interface + pendência.
- [ ] `C11`, `C14`, `C15` (sazonais), `T-V12-*`.
- [ ] Busca estática: nenhum símbolo de hex fora do `Mapa272`.
- [ ] *Gates*; *flag*; relatório.

## V13 — PvP e consolidação

- [ ] Aparo lâmina × lâmina, iniciativa, *hitstop* determinístico, bloqueio, distância.
- [ ] Duelos dentro da instância (modalidades aprovadas pelo responsável).
- [ ] Ports dos cenários do codex (07, 08, 10, 13, 20, 21).
- [ ] `C21`, `C22` (8 h reais + 24 h aceleradas).
- [ ] Regressão `C01`–`C22` verde.
- [ ] `RELATORIO-CAPACIDADE.md` (medido × estimado).
- [ ] *Gates*; relatório final.

## Checklist de cada PR

- [ ] Só arquivos do escopo da versão (nada em `assets/` aprovados nem em `New Word/`).
- [ ] Testes novos e antigos passam (colar a saída resumida).
- [ ] *Digest* dos cenários registrados.
- [ ] Benchmarks com máquina, comando e data; estimativas separadas.
- [ ] *Flag* de rollback testada.
- [ ] Quatro estados registrados (validação técnica, aprovação artística, publicação, integração).
- [ ] Nenhum valor de gameplay inventado; mudanças de parâmetro com antes e depois.
- [ ] Sem identificador de modelo de IA em commits ou artefatos.
- [ ] PR em rascunho; sem merge automático.
