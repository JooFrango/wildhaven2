# Diário do diretor: Hunters V01

- 2026-12-05: o plano foi lido. Seis decisões tomadas com a autonomia delegada (`DECISOES-V01.md`). Worktree esparsa criada a partir de `origin/main` `d80c8b0`, porque o índice da `main` local tem 4.778 exclusões staged de outro fluxo, que não foram tocadas.
- 2026-12-05: F0 concluída. G0 aprovado (`relatorios/tecnico/F0-auditoria.md`).
- 2026-12-05: F1, contratos v1 (`contratos/`). Simplificação adotada: sem laços de corte geométricos, porque estouravam o teto (1.958 triângulos). As regiões vêm do centroide de cada triângulo e as peças as cobrem com sobreposição.
- 2026-12-05: F2, Base Paramétrica V01 gerada do zero por `ferramentas/gerar_base.sh`: 1.242 triângulos, fechada, simétrica, desvio médio de 1,8 mm do V05, rosto a 779 px/m e corpo a 260 px/m. São 37 morphs com `jointDeltas`, LOD0/1/2 aprovados no portão técnico. Duas gerações deram os mesmos SHA-256.
- 2026-12-05: agente 07 (gerador): 10 testes verdes; o dourado é igual no Node e no Chromium. Agente 05 (decalques): 85 carimbos, adaptação à UV real em curso. Agente 04/06D: em produção. Agente 08A (montador): em produção.
- 2026-12-05: commits saem com o autor "Claude (Hunters V01)" <noreply@anthropic.com>. O uso da identidade do dono da conta foi negado pelo modo automático.
