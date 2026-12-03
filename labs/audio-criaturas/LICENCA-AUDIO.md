# Licença e origem do kit de áudio

## Origem

Todos os 301 arquivos em `kit/` foram **gerados por síntese procedural original** pelo script
[`tools/sintetizar.mjs`](tools/sintetizar.mjs), escrito para este laboratório:

- ruído e osciladores filtrados (biquads) para passadas, solo, asas, golpes e foley;
- síntese fonte-filtro (pulso glotal aditivo + formantes) e FM para as vozes;
- sementes fixas: rodar o script de novo reproduz os mesmos arquivos, byte a byte.

**Nenhuma amostra, gravação, biblioteca ou banco de sons de terceiros foi usado.** Não há atribuição a fazer.
O `manifest/kit.json` registra o SHA-256, os bytes e a duração de cada arquivo.

## Licença

Os arquivos de áudio de `kit/` e os manifestos de `manifest/` ficam sob
**CC0 1.0 Universal (domínio público)**: <https://creativecommons.org/publicdomain/zero/1.0/deed.pt_BR>.
O código do laboratório (`src/`, `tools/`, `test/`, `index.html`) segue a licença do repositório Wildhaven.

## Fontes de leitura (não modificadas)

- GLBs listados em `manifest/especies/<id>.json` → `modelo.lods`, com o SHA-256 do LOD0 lido.
- Catálogo `game/build-real-v04-2/data/gameplay-provisorio-v04.json` (massa e caminhos dos LODs).
- GLBs do laboratório `labs/ia-criaturas/animacoes/v4/` para brotarro, cipria, tumbira e velufim.

## Status

Kit **provisório para revisão de áudio**: sem aprovação artística e sem integração ao cliente jogável.
Para trocar um som por outro gravado ou licenciado, substitua o arquivo e atualize a entrada em `manifest/kit.json`.
Os marcadores não mudam. Registre origem e licença do novo arquivo aqui.
