# Preâmbulo comum a todos os agentes do Laboratório de Personalização dos Hunters V01

- Raiz do laboratório: `C:\Users\jfran\wildhaven2-hunters-v01\labs\hunter-customization-v01` (worktree git isolada, branch `feat/hunter-customization-v01`). Escreva **somente** nas pastas do seu cartão dentro dessa raiz.
- Não altere nada fora do laboratório: Build Real, V05, Oficina, `labs/hunters`, continente, gameplay. O V05 (`../hunters/assets/hunter-v05/hunter_combat_v05.glb`) serve só como referência.
- **Não faça commits, push ou qualquer operação git que escreva.** Só o diretor faz git.
- Leia antes `PLANO-V01.html` (a especificação; extraia o texto se precisar), `DECISOES-V01.md` e `contratos/contrato-v1.md`, mais os JSON citados no seu cartão.
- Ferramentas: Blender 5.3 em `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`, rodado em segundo plano (`-b --factory-startup -P script.py -- args`); o utilitário comum está em `ferramentas/bpy/wh.py`. Também: Node 24, com `three@0.170.0` e `gltf-validator` em `ferramentas/node/node_modules`; e `py` (Python 3.14, sem numpy: use o Python do Blender para numpy). Shell: Git Bash ou PowerShell no Windows.
- No máximo 1 processo pesado (Blender ou navegador) por vez no seu trabalho.
- Saídas **determinísticas**: duas execuções geram os mesmos SHA-256. Não use `Math.random` nem relógio.
- Documentos e relatórios em português. Nada de dependência npm nova.
- Não aprove o próprio trabalho. Termine com o relatório JSON pedido no cartão, também salvo em `relatorios/tecnico/<agente>-relatorio.json`.
