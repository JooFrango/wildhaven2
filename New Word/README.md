# Wildhaven — New Word

Manifesto de publicação preparado em 2026-12-02.

## Arquivos reais encontrados e verificados

| Bioma | Versão | Arquivo local verificado | Tamanho | SHA-256 | Cabeçalho |
|---|---:|---|---:|---|---|
| Deserto de Megadunas | V04 | Deserto-de-Megadunas-V04.glb | 25,907,244 bytes | 5BD9C8F31F90312D93F768E48AFC9AA04B17E96CC4DDE4E9F984838FD58FEF3C | glTF |
| Planícies do Sul | V07 | Planicies-do-Sul-V07.glb | 81,846,364 bytes | B4B70FC1E03AFC996D3EB38FC0F9784704158E8828FA3D7F3376B0DFFD558A55 | glTF |
| Savana do Sul | V06 | Savana-do-Sul-V06.glb | 31,702,992 bytes | 48F710A0B6DD70ECB692BD48401AE4EB2F75AAE1041D9EFA84A5CD3D7199DCBC | glTF |

Todos os três arquivos começam com o magic number `glTF`.

## Estado da publicação

Os binários ainda não foram publicados neste commit. O GitHub Contents API disponível nesta sessão aceita apenas arquivos UTF-8, e a tentativa de usar a página de release para anexar os binários foi interrompida pelo seletor de arquivos do navegador. Por isso, não há links de download inventados.

A Floresta Temperada V09 original, descrita no chat Status da Build Real como `Floresta-Temperada-V09-vale-oculto.glb` (347,4 MB), não foi encontrada localmente com identidade verificável e não foi substituída por uma cópia de outra versão.

A Build Real e as versões anteriores não foram alteradas. Para concluir a entrega, os três GLBs acima e a V09 original precisam ser anexados a uma GitHub Release e os URLs dos assets devem ser adicionados aqui.


## Recuperação dos cinco GLBs — 2026-12-02

Os cinco binários das versões solicitadas foram recuperados da Biblioteca, sem reconstrução, centralização ou reexportação. A leitura do cabeçalho glTF 2.0, o comprimento declarado, os chunks e a reabertura da geometria via Trimesh passaram para todos. A contagem inclui as instâncias de malha da cena. As áreas são projetadas em XZ para as malhas principais de terreno (incluindo a extensão oeste das Planícies), não a união territorial.

| Bioma | Versão | Caminho de destino (ainda não publicado) | Bytes | Triângulos | Área projetada (km²) | SHA-256 |
|---|---|---|---:|---:|---:|---|
| Floresta Vertical | V07 | `Floresta Vertical/Floresta-Vertical-V07.glb` | 21604356 | 691405 | 49,599861 | `711fd6c9a1eadd9f474249717b6c2845230e0d0147d4deb242cb6c9c663f0ff9` |
| Deserto Árido | V08 | `Deserto Arido/Deserto-Arido-V08.glb` | 86738820 | 1439155 | 80 | `6b6b0f1910426aaccd4f408c50f67496ca20af2d12c5a3ac4f4f762ec6f27aa0` |
| Megadunas | V04 | `Megadunas/Deserto-de-Megadunas-V04.glb` | 25907244 | 827775 | 95 | `5bd9c8f31f90312d93f768e48afc9aa04b17e96cc4dde4e9f984838fd58fef3c` |
| Planícies do Sul | V07 | `Planicies do Sul/Planicies-do-Sul-V07.glb` | 81846364 | 2703680 | 65,649813 | `b4b70fc1e03afc996d3eb38fc0f9784704158e8828fa3d7f3376b0dffd558a55` |
| Savana Úmida | V06 | `Savana Umida/Savana-do-Sul-V06.glb` | 31702992 | 629305 | 79,998687 | `48f710a0b6dd70ecb692bd48401ae4eb2f75aae1041d9efa84a5cd3d7199dcbc` |

**Origens:** Floresta Vertical V07 de Wildhaven-Transicoes-Norte.zip; Deserto Árido V08 de Wildhaven-Transicoes-Oeste.zip; os demais dos GLBs individuais da Biblioteca (seus hashes coincidem com o manifesto anterior). O relatório anterior de transições documenta emendas entre os biomas e preservação das posições horizontais; a continuidade não foi novamente testada nesta publicação. As coordenadas e todos os bytes dos arquivos recuperados foram preservados.

**Estado real:** 5/5 recuperados e validados localmente; 0/5 publicados no GitHub. A árvore de main e a consulta direta dos cinco blobs Git exatos não encontraram os binários. O terminal não resolve github.com e não possui Git LFS. O conector tem permissão de escrita e suporta blobs Base64, mas não oferece entrada de arquivo do ambiente de validação nem upload de assets de release. Todos os arquivos são menores que 100 MiB e podem ser enviados por Git normal caso não haja regra de repositório exigindo LFS. Não há links remotos de modelos enquanto os binários não estiverem realmente publicados. A Build Real permanece intacta.
