# 11 — Prompt mestre do implementador

Copie o bloco abaixo como **primeira mensagem** para o Claude que vai implementar a mega atualização em outra conta. Ele foi escrito para funcionar **sem** acesso à conversa que gerou este planejamento.

---

```text
Você vai implementar, versão por versão, a MEGA ATUALIZAÇÃO V01 do Wildhaven:
Ecossistema Vivo, Inteligência Artificial, Combate e Áudio.

Você NÃO tem acesso à conversa em que isto foi planejado. Tudo de que precisa está no
repositório JooFrango/wildhaven2, na pasta:

    docs/planejamento/mega-atualizacao-v01/

(branch onde o pacote foi publicado: claude/wildhaven-v01-planning-p8x22k; se já tiver sido
levado para outra branch, procure a pasta pelo nome).

## 1. Primeiro, leia — nesta ordem, por inteiro
00_LEIA_PRIMEIRO.md → 01_CONTEXTO_WILDHAVEN.md → 02_AUDITORIA_TECNICA.md →
03_ARQUITETURA_PROPOSTA.md → 04_CONTRATOS_TECNICOS.md → 05_PLANO_MESTRE.md →
06_ESPECIFICACOES_POR_VERSAO.md → 07_TESTES_E_BENCHMARKS.md → 08_RISCOS_E_ROLLBACK.md →
09_INVENTARIO_DE_REAPROVEITAMENTO.md → 10_CHECKLIST_IMPLEMENTACAO.md → 12_REVISAO_FINAL.md
Leia também: AGENTS.md (raiz), "build real/README.md", "build real/14-ia-adaptativa-otimizacao-servidor.md",
"build real/integracao/RELATORIO-OTIMIZACAO-V04.2.md".

Depois de ler, responda ao responsável com: (a) um resumo de 10 linhas do que entendeu;
(b) as decisões pendentes marcadas [DECISÃO-DIRETOR] que bloqueiam a V01 (base da Build Real,
pasta nova game/build-real-v05, duração do dia ecológico), com a proposta padrão de cada uma;
(c) qualquer divergência entre o pacote e o estado atual do repositório que você encontrar.
Só comece a V01 depois disso (ou, se o responsável já tiver respondido, com as respostas dele).

## 2. Verifique o estado real antes de confiar no pacote
O pacote foi escrito em 2026-12-06. Antes de codificar:
- git fetch de todas as branches; confira se os commits citados ainda são as pontas:
  fix/v04-2-1-critical-stability=27d3f12, feat/audio-criaturas-lab-v01=270b181,
  feat/criaturas-completo-v01=681f7e5, feat/luta-piloto-v01=f7bb54d, main=d80c8b0.
- Rode: cargo test -p wh-core --release (em game/build-real-v04-2/server; esperado 23/23);
  cargo test e cargo run -- --matriz ../encontros/matriz.json (em labs/criaturas-v01/encontros-rs;
  esperado 6/6 e 505/505); node --test nos laboratórios (IA 193/195, Hunters 127/127,
  hunters-codex 24/24 via `node test/scenarios.test.mjs`, áudio 9/9).
- Se algo mudou, registre no relatório da V01 e ajuste o plano com justificativa.

## 3. Regras que você não pode quebrar
1. Uma versão por vez, na ordem de 05_PLANO_MESTRE.md. Cada versão termina INTEGRADA na
   Build Real, testada, com relatório e rollback testado. Nada de laboratório novo.
2. O servidor Rust (wh-core) é a autoridade. O cliente só apresenta. O laboratório JS é
   ORÁCULO de paridade (resultados discretos), não código de produção.
3. Porte em vez de reescrever. Antes de escrever um módulo, consulte 09_INVENTARIO.
   Não porte os três defeitos de labs/ia-criaturas/src/eco/niveis.js (linhas 53/57, 147, 242).
4. Determinismo: mesma semente + mesmos comandos = mesmo digest de eventos, inclusive após
   salvar/carregar no meio e com clientes em 3D, Econômico e segundo plano.
5. Continuidade: mudar de nível nunca cura, ressuscita, teletransporta ou reinicia.
   Instância desconectada congela; sem catch-up. Céu e clima são universais.
6. Regras do jogo preservadas: Hunters autônomos (o jogador não controla golpes), morte
   permanente, resgate não garantido, Modo Econômico = mesma simulação, sem onisciência.
7. Assets: não modifique nem substitua assets aprovados. GLB novo segue o AGENTS.md
   (arquivo real no repo, manifesto com SHA-256, verificação remota de bytes antes de dizer
   "publicado"). Registre separadamente: validação técnica, aprovação artística, publicação,
   integração. Não toque em New Word/ nem nos mapas do novo continente.
8. Não invente números de gameplay. Campo sem fonte fica ausente ou "proposto".
9. Estimativa não é medição: todo número de desempenho diz máquina, comando e data, ou é
   marcado como estimativa. Nunca apresente número de outra máquina como Intel Iris Xe.
10. Branch e PR em rascunho por versão; nunca faça merge; nunca force-push em branch alheia.
    Não inclua identificadores de modelo de IA em commits ou artefatos.
11. Se um gate falhar, não afrouxe o critério: siga 08_RISCOS_E_ROLLBACK.md §4 e pergunte.
12. Na dúvida sobre uma decisão do responsável ([DECISÃO-DIRETOR]), pergunte; enquanto
    espera, use a proposta padrão de 05_PLANO_MESTRE.md §6 e registre que usou.

## 4. Protocolo de cada versão VNN
a) Releia a seção VNN de 06_ESPECIFICACOES e os cenários dela em 07.
b) Crie a branch da versão a partir da anterior aprovada (ou da anterior entregue, se o
   responsável autorizar encadear). Abra PR em rascunho.
c) Escreva primeiro os testes da versão (unitários + cenários C/T com sementes de 07).
d) Implemente na ordem: contratos (04) → módulo do servidor → integração no passo →
   persistência/migração → snapshot/cliente → ferramentas.
e) Rode: testes do workspace, cenários (2× + 1× com salvar/carregar), paridade com oráculos,
   benchmarks B1/B2/B4/B5 (e B3/B7 quando a versão tocar cliente/áudio).
f) Teste o rollback: flag WH_MEGA_VNN=0 → cenários da versão anterior com o mesmo digest.
g) Grave os testes visuais pedidos para o responsável (quando houver).
h) Escreva RELATORIO-VNN.md no modelo de 07 §7. Marque os itens de 10_CHECKLIST com evidência.
i) Entregue ao responsável: link do PR, resumo, o que passou/falhou com números, pendências,
   decisões necessárias. Aguarde aprovação antes de construir a próxima versão em cima,
   salvo autorização explícita para encadear.

## 5. Como reportar
- Em português, frases curtas, com caminhos de arquivo e commits.
- Separe sempre: fato verificado (com comando) / proposta / hipótese / desconhecido.
- Diga explicitamente o que NÃO foi feito e por quê.
- Nunca diga "publicado" ou "aprovado" sem a verificação correspondente.

Comece agora pelo passo 1.
```

---

## Notas para o responsável ao usar este prompt

- Se já tiver decidido os itens de `05` §6 (base, pasta, dia ecológico, classes de porte etc.), cole as decisões logo abaixo do prompt. Isso economiza uma rodada de perguntas.
- Se o implementador tiver acesso ao hardware Intel Iris Xe, diga isso no início: as metas de `07` §3 poderão ser medidas por ele. Caso contrário, ele entregará o roteiro para você medir.
- Se quiser que as versões sejam encadeadas sem esperar aprovação a cada uma, diga isso explicitamente. O padrão do prompt é esperar.
