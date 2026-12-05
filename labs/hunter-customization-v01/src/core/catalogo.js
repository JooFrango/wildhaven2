// Catálogo de itens (Hunters V01): índice -> um arquivo por categoria (contratos/catalogo.schema.json).
// Formato do índice: { "versao": "1.0.0", "categorias": { "<categoria>": "<arquivo relativo ao índice>" } }.

const porIdOrdem = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** Monta o catálogo a partir do índice e dos JSON das categorias já lidos. */
export function criarCatalogo(indice, categorias) {
  const cat = { versao: indice.versao, maior: indice.versao.split('.')[0], categorias: {}, porId: new Map() };
  for (const nome of Object.keys(indice.categorias).sort()) {
    const dados = categorias[nome];
    if (!dados || !Array.isArray(dados.itens)) throw new Error(`catálogo: categoria ausente ou inválida: ${nome}`);
    const itens = dados.itens.slice().sort(porIdOrdem);
    const ids = new Set();
    for (const it of itens) {
      if (!/^[a-z0-9_]+$/.test(it.id)) throw new Error(`catálogo: id inválido: ${it.id}`);
      if (ids.has(it.id) || cat.porId.has(it.id)) throw new Error(`catálogo: id repetido: ${it.id}`);
      ids.add(it.id);
      cat.porId.set(it.id, { categoria: nome, item: it });
    }
    cat.categorias[nome] = { itens, ativos: itens.filter((it) => !it.obsoleto) };
  }
  return cat;
}

/**
 * Carrega o índice e as categorias. `lerJson(caminho)` devolve uma Promise do objeto;
 * sem ele, usa fetch (navegador). Ex.: carregarCatalogo('catalogos/simulado/indice.json').
 */
export async function carregarCatalogo(caminhoIndice, lerJson) {
  const ler = lerJson || (async (c) => { const r = await fetch(c); if (!r.ok) throw new Error(`${c}: HTTP ${r.status}`); return r.json(); });
  const base = caminhoIndice.slice(0, caminhoIndice.lastIndexOf('/') + 1);
  const indice = await ler(caminhoIndice);
  const categorias = {};
  for (const [nome, arquivo] of Object.entries(indice.categorias)) categorias[nome] = await ler(base + arquivo);
  return criarCatalogo(indice, categorias);
}

/** Itens ativos (não obsoletos) de uma categoria, ordenados por id. */
export const ativos = (cat, categoria) => cat.categorias[categoria]?.ativos ?? [];

/** Busca por id em todas as categorias: { categoria, item } ou undefined. */
export const buscar = (cat, id) => cat.porId.get(id);
