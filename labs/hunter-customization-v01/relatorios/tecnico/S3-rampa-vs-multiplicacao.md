# Spike S3: rampa contra multiplicação

Agente 04/06D, 2026-12-05. Script: `ferramentas/node/cor_s3.mjs`. Medidas completas: `relatorios/tecnico/S3-medidas.json`. Imagem: `renders/materiais/S3.png`.

## Método

- **Faixa de luminância:** canal R real de `texturas/materiais/cabelo_liso.png` (fios e mechas, média 0,5). A mecha escura é o percentil 10 (R = 0,302) e a clara, o percentil 90 (R = 0,690).
- **Cores:** os presets `preto`, `castanho`, `loiro`, `ruivo`, `grisalho` e `branco` de `pigmentoCabelo` (`src/aparencia/cor.js`).
- **Rampa:** `rampa(base, {tipo: 'cabelo'})` com 32 tons, amostrada como no shader (filtro linear, u = lum).
- **Multiplicação:** `base × lum` em linear, normalizada para que lum 0,5 devolva a cor base, ou seja, `base_lin × lin(lum) / lin(0,5)`, com corte em 1. Sem a normalização, a multiplicação escureceria tudo para cerca de 21% da base, o que a desqualificaria de saída. Por isso foi comparada a versão mais justa.
- **Métricas (OKLab):**
  - ΔL entre a mecha clara e a escura;
  - saturação relativa na sombra: (C/L na mecha escura) ÷ (C/L da base), só nas cores cromáticas;
  - fração de pixels da textura com algum canal cortado em 1.
- **Regra declarada antes da medição:** vence quem tiver o maior ΔL mínimo, a menor dispersão de ΔL entre as cores, saturação relativa na sombra ≥ 0,95 e nenhum pixel cortado. Em caso de empate, vale a rampa, que já está no contrato.

## Resultados

| Cor | ΔL rampa | ΔL mult. | Sat. sombra rampa | Sat. sombra mult. | Cortado rampa | Cortado mult. |
|---|---|---|---|---|---|---|
| preto | **0,160** | 0,136 | 1,124 | 1,002 | 0% | 0% |
| castanho | 0,162 | 0,237 | 1,104 | 0,999 | 0% | 0% |
| loiro | 0,168 | 0,415 | 1,063 | 1,019 | 0% | 15,8% |
| ruivo | 0,165 | 0,316 | 1,079 | 0,995 | 0% | 3,2% |
| grisalho | 0,167 | 0,419 | — | — | 0% | 4,9% |
| branco | 0,169 | 0,371 | — | — | 0% | 30,1% |

| Resumo | Rampa | Multiplicação |
|---|---|---|
| ΔL mínimo | **0,160** | 0,136 |
| Dispersão de ΔL (máx./mín.) | **1,05** | 3,09 |
| Saturação relativa mínima na sombra | **1,063** | 0,995 |
| Fração cortada máxima | **0** | 0,301 |
| Pontos (de 4) | **4** | 1 |

## Decisão: **rampa**

A rampa vence pelos números, e o contrato (`cor.json`, `rampa[linha](R)`) fica como está. Ressalvas honestas:

1. A multiplicação **não** deixa as cores claras chapadas. Nelas, ela dá **mais** contraste (ΔL de 0,37 a 0,42 contra cerca de 0,17), mas à custa de cortar as luzes: 30% dos pixels no branco e 16% no loiro estouram, perdendo matiz e detalhe. Os problemas reais da multiplicação são outros: o contraste proporcional ao L da base (dispersão de 3,1×), a pior leitura justamente no cabelo preto (ΔL 0,136) e o corte nas cores claras.
2. A rampa entrega contraste quase constante (ΔL de 0,160 a 0,169) em qualquer cor e sombras levemente mais saturadas (C/L de +6% a +12%), sem cinza nem corte. O contraste é um parâmetro (`PERFIS_RAMPA.cabelo.amplitude = 0,42`). Se a avaliação artística achar o loiro ou o branco “macios” demais, basta subir a amplitude, sem mudar o contrato.
3. A métrica usa os percentis 10/90 de uma única textura (`cabelo_liso`). As outras texturas de cabelo têm desvio de R parecido (0,13 a 0,16) e não devem mudar a conclusão, mas não foram medidas uma a uma.
