# Decisões iniciais da V01

Data: 2026-12-05. Decididas pelo diretor (sessão principal do Claude Code), por delegação expressa do responsável: “Resolva as seis decisões iniciais com seu julgamento, usando as recomendações do plano como ponto de partida.”

Revisão-base conferida: `origin/main` em `d80c8b0`. O V05 (`labs/hunters/assets/hunter-v05/hunter_combat_v05.glb`) tem 1.557.564 bytes, SHA-256 `1824a6c4085f6492857a7d2e81cdbd008a24e5c065ac488ef485a322f1177ab3`, 19 juntas e 83 animações, conferidos no arquivo.

| # | Decisão | Escolha | Consequência prática |
|---|---|---|---|
| 1 | Base Paramétrica V01 | **Autorizada**: derivada do V05, com simetria, UV nova, alvo de ~1.200 tri e teto de 1.400. Preset âncora fiel ao V05. | Rostos, marcas e recoloração passam a ser possíveis. O V05 fica intocado, apenas como referência. |
| 2 | Esqueleto | **Núcleo de 19 ossos intocado.** Os auxiliares procedurais só entram se o spike S1 mostrar ganho medido. | Os 83 clipes valem para todos os Hunters sem reexportação. |
| 3 | Quantidades | **Etapa A confirmada**: 10 corpos, 40 rostos, 40 cabelos, 15 barbas, 10 sobrancelhas, 4 × 10 roupas, materiais, marcas e 8 armaduras de teste. **Etapa B não será executada nesta rodada.** | Concentra o esforço nos mínimos pedidos. A etapa B fica registrada como pendente opcional. |
| 4 | Benchmark no Iris Xe | **A máquina desta sessão é o hardware-alvo**: i7-1165G7, Intel Iris Xe, 19,7 GB de RAM. O benchmark roda nela, sem Remote Control. | O FPS medido é real, com a limitação registrada: a máquina pode não estar ociosa, e o navegador usado é anotado. |
| 5 | Branch de trabalho | **`feat/hunter-customization-v01`**, criada a partir de `origin/main` (`d80c8b0`). Push por lote, sem PR nem mescla. | A `main` remota e a cópia local não são tocadas. |
| 6 | Configuração `.claude/` | **Não adicionar** `.claude/agents/` nem hook. Os prompts canônicos ficam em `agentes/`, e os subagentes são abertos pela ferramenta Agent com esses prompts. O isolamento é provado pela auditoria de `git diff` por caminho. | Nenhum arquivo fora do laboratório: o escopo fora dele fica menor do que o plano previa. |

## Ambiente (premissas do plano que mudaram)

O plano foi escrito para um contêiner Linux. A execução ocorre no Windows 11 do responsável:

- O Blender 5.3 está instalado (`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`). Não foi preciso instalar o `bpy` pelo PyPI. Ele roda em segundo plano (`-b`).
- Também disponíveis: Node 24.21, npm 11.19, Python 3.14 (`py`) e git-lfs 3.8.1.
- CPU: 8 threads lógicas. RAM: 19,7 GB. Disco: cerca de 10 GB livres em C:. Por isso a worktree é esparsa (cerca de 8 MB) e os rascunhos ficam fora do git.
- A cópia local `C:\Users\jfran\wildhaven2` (`main`) tem 4.778 exclusões staged e arquivos não rastreados, de outro fluxo. Ela não foi tocada. O trabalho ocorre na worktree isolada `C:\Users\jfran\wildhaven2-hunters-v01`.
- O `AGENTS.md` cita `docs/prompts/README.md`, `CONTINUIDADE.md` e `MAPAS.md`, que não existem em `origin/main`. Foram lidos `CRIATURAS.md`, o prompt mestre e `POLITICA-ASSETS-3D.md`.

## Simplificações (Ponytail Ultra) que mantêm os entregáveis

- **19 papéis de agente** passam a ser 4 tipos: o diretor; os produtores por família (base e corpos; cabeça; roupas e armaduras; código); a auditoria técnica (11), feita como **script automático** e não como agente; e a avaliação artística (10), em **instância nova** a cada lote. A caixa de mensagens entre agentes foi substituída pelos relatórios JSON em `relatorios/`.
- **Playwright não é instalado.** A interface é testada por um cliente CDP mínimo sobre o Edge/Chromium já instalados, sem dependência nova.
- **KTX2 fica de fora.** O plano dizia “quando validado”; os atlas ficam em PNG e WebP.
- O **cache do montador** fica só em memória; o IndexedDB fica fora.
- O **Web Worker** só seria adotado se a montagem na thread principal passasse de 4 ms.
