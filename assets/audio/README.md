# Áudio de Wildhaven

Sons publicados como arquivos reais no repositório, versionados como os modelos 3D.

## Organização

`assets/audio/creatures/<species-id>/vNN/`

- `<species-id>-<som>-vNN.wav`: mestre (PCM, 48 kHz).
- `<species-id>-<som>-vNN.ogg`: versão leve para o navegador, quando houver.
- `manifest.json`: bytes, SHA-256, duração, loudness, sincronia com os clipes do modelo e QA.
- `source/`: gerador ou projeto editável, e validação.
- `previews/`: forma de onda e espectrograma.

Versões novas não substituem sons aprovados. Publicar um som não equivale a aprová-lo artisticamente nem a
integrá-lo ao jogo.

## Índice

| Espécie | Som | Versão | Status |
| --- | --- | --- | --- |
| Varrisco | rugido (clipe `roar`) | [v01](creatures/varrisco/v01/README.md) | aprovação artística pendente; não integrado |
