# Laboratório de criaturas v01

Laboratório **independente**: biologia, ecologia, animação, combate, aparência e som das 60 criaturas do Wildhaven, testados nos mapas R1 reais.

- Não altera o cliente jogável, o servidor Rust, a IA, os mapas nem os assets aprovados.
- Os GLBs novos ficam em pastas versionadas `assets/models/creatures/<pasta>/lab-v01/`.

| estado | |
|---|---|
| validação técnica | 60/60 espécies com ≥ 20 clipes funcionais (falhas por clipe marcadas, não escondidas) |
| aprovação artística | **pendente**: revisão do responsável |
| publicação | GLBs, manifestos e fontes neste PR (SHA remoto conferido no relatório do PR) |
| integração ao jogo | **não integrado** (ver `encontros/INTEGRACAO-SERVIDOR.md`) |

## Onde está cada coisa

| tema | arquivos |
|---|---|
| biologia e ecologia | `biologia/<id>.json`, `biologia/BIOLOGIA.md` (fonte citada ou "proposto") |
| movimento e clipes | `movimento/` (rig, IK, passada, executor, repertório), `ferramentas/sintetizar.mjs` |
| rig das 11 estáticas | `rig-estaticas/rigar.mjs` + `config.json` |
| encontros | `encontros/MATRIZ.md` (espécie × Hunter/presa/território/carnívoro), `encontros/resolver.mjs`, crate `encontros-rs/` |
| som | `som/sintetizar.mjs`, `som/kit/`, `som/especies/<id>.json`, `som/RELATORIO.json` |
| cena nos mapas R1 | `cena/` (multidão, encontros simultâneos, sangue, poças, marcas, LOD, áudio, métricas), `cena/fundir.js`, `cena/teste-fusao.html` |
| desempenho | `desempenho/RELATORIO.md` e `desempenho/*.json` |
| matriz final por espécie | `MATRIZ-ESPECIES.md` / `matriz-especies.json` |
| vídeos com áudio | `videos/<setor>-normal.webm` e `videos/<setor>-lento.webm` (0,25×) |
| luta-piloto arumbar × sirocauro | `luta/LUTA-PILOTO.md`, `cena/luta.js`, `luta/*.json`, `videos/luta-*.webm` |
| diário | `progresso/diario.md` |

## Reproduzir

Na raiz do repositório. Os mapas são lidos de `C:\Users\jfran\wildhaven-continente-novo`, só os arquivos listados em `manifest/mapas.json`; a cena confere o SHA-256 antes de usar.

```powershell
node labs/criaturas-v01/ferramentas/sintetizar.mjs --saida=assets   # GLBs + manifestos (determinístico)
node labs/criaturas-v01/ferramentas/matriz.mjs; node labs/criaturas-v01/encontros/testar-matriz.mjs
node labs/criaturas-v01/som/sintetizar.mjs --manifestos=assets
node labs/criaturas-v01/ferramentas/indice-cena.mjs --saida=assets
node labs/criaturas-v01/ferramentas/servir.mjs 8097                 # http://127.0.0.1:8097/labs/criaturas-v01/cena/?setor=savana
node labs/criaturas-v01/ferramentas/bench.mjs                       # medições e vídeos (Chrome sem cabeça)
node labs/criaturas-v01/ferramentas/relatorio-desempenho.mjs; node labs/criaturas-v01/ferramentas/matriz-especies.mjs --saida=assets
```

Parâmetros da cena (`cena/cena.js`):

- `setor`
- `fonte=lab|base`
- `n` (multidão)
- `enc` (encontros simultâneos)
- `efeitos`
- `audio`
- `vel`
- `fundir`
- `cobertura`
- `cam=alto|chao|perto|lateral`. A câmera lateral acompanha o primeiro encontro ou, em uma cena sem encontros, a primeira criatura.
- `bench=1`
- `gravar=<nome>`
- luta-piloto: `luta=arumbar,sirocauro&semente=<n>`, com `caixas=1` (cápsulas, regiões e ponto de impacto), `replay=acerto|erroContra` e `varrer=<a>-<b>`. Ver `luta/LUTA-PILOTO.md`.

## Limites conhecidos

A cena alinha o eixo vertical de cada rig ao terreno. Os troncos usam caixas orientadas estimadas da malha em repouso. Caudas, patas e chifres podem se tocar durante o ataque. As caixas separam os corpos na cena do laboratório. O resolvedor de dano continua usando o alcance do ataque.

- **Crate Rust `encontros-rs` não compilado:** a máquina não tem `link.exe` nem o Windows SDK. A lógica rodou no espelho JS, com 505/505 cenários. Para validar o crate, instale o VS Build Tools com a carga C++.
- **Som verificado só por instrumento:** marcadores contados e comparados com o resolvedor, nada de escuta. Os vídeos têm áudio para a escuta do responsável.
- **Medições em uma máquina só,** a Intel Iris Xe, com Chrome sem cabeça. O fps fica limitado em 60 Hz, então os ms de CPU mostram a folga.
- **Colisão com rochas:** as criaturas andam sobre a grade de altura do terreno (malhas `Terreno_*`). Rochas e vegetação não colidem.
- **Avisos da arte:**
  - o gelfaro anima como bípede, porque o blockout não apoia os membros traseiros;
  - o sirocauro tem o joelho adiantado.

  Detalhes em `progresso/diario.md`.
