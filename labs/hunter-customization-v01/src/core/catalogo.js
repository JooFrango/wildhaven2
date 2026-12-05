// Catálogo de itens (Hunters V01): índice -> arquivos de categoria (contratos/catalogo.schema.json).
// Formato do índice: { "versao": "1.0.0", "categorias": { "<categoria>": "<arquivo>" | <entrada> } }, com
// <entrada> = { "arquivo", "fonte"?: "real"|"simulado", "formato"?: "catalogo"|"tons"|"olhos"|"tinturas", "filtro"?: { campo: valor } }.
// Caminhos relativos ao índice. Formatos != "catalogo" passam por um adaptador determinístico que deriva os campos
// que o gerador usa (escuridao, pigmento, oklch, tags) das fontes reais; nada é copiado à mão.

const porIdOrdem = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const r3 = (x) => Math.round(x * 1000) / 1000;
const lim01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const entradaDe = (e) => (typeof e === 'string' ? { arquivo: e } : e);

/** Tags de paleta derivadas de OKLCH: claro, escuro, neutro, terroso, amarelo, vermelho, verde, azul. */
export function tagsCor([L, C, h]) {
  const t = [];
  if (L >= 0.75) t.push('claro');
  if (L <= 0.42) t.push('escuro');
  if (C < 0.03) { t.push('neutro'); return t; }
  if (h >= 30 && h < 80) t.push('terroso');
  if (h >= 75 && h < 110) t.push('amarelo');
  if (h < 45 || h >= 300) t.push('vermelho');
  if (h >= 110 && h < 200) t.push('verde');
  if (h >= 200 && h < 300) t.push('azul');
  return t;
}

const ADAPTADORES = {
  catalogo: (d) => d.itens,
  // pele/tons.json (agente 04): tom 0..n-1 -> pele_01..pele_n (paleta.js lê o número final); escuridao = tom/(n-1)
  tons: (d) => d.tons.map((t) => ({
    id: `pele_${String(t.tom + 1).padStart(2, '0')}`, nome: `tom ${t.tom + 1}`, peso: 1, tags: ['pele'],
    escuridao: r3(t.tom / (d.tons.length - 1)), oklch: t.subtons.neutro.oklch,
    oklchPorSubtom: Object.fromEntries(Object.entries(t.subtons).map(([s, v]) => [s, v.oklch])),
  })),
  // pele/olhos.json: id -> olho_<id> (paleta.js tira o prefixo); pigmento cai com a luminância, e íris fria (h >= 120) tem 40% dele
  olhos: (d) => d.cores.map((c) => ({
    id: `olho_${c.id}`, nome: c.nome, peso: 1, tags: ['olho'], oklch: c.oklch,
    pigmento: r3(lim01((0.75 - c.oklch[0]) / 0.49) * (c.oklch[2] < 120 ? 1 : 0.4)),
  })),
  // materiais/tinturas.json: ids mantidos (cor.js usa os mesmos); tags de paleta derivadas do OKLCH
  tinturas: (d) => d.tinturas.map((t) => ({ id: t.id, nome: t.nome, peso: 1, tags: tagsCor(t.oklch), oklch: t.oklch })),
};

/** Monta o catálogo a partir do índice e dos JSON das categorias já lidos (categorias[nome] = JSON cru do arquivo). */
export function criarCatalogo(indice, categorias) {
  const cat = { versao: indice.versao, maior: indice.versao.split('.')[0], categorias: {}, porId: new Map() };
  for (const nome of Object.keys(indice.categorias).sort()) {
    const ent = entradaDe(indice.categorias[nome]), dados = categorias[nome];
    const adaptar = ADAPTADORES[ent.formato || 'catalogo'];
    if (!adaptar) throw new Error(`catálogo: formato desconhecido ${ent.formato} (${nome})`);
    const brutos = dados && adaptar(dados);
    if (!Array.isArray(brutos)) throw new Error(`catálogo: categoria ausente ou inválida: ${nome}`);
    const itens = brutos
      .filter((it) => Object.entries(ent.filtro || {}).every(([k, v]) => it[k] === v))
      // famílias de material viram tags "mat:<familia>": regras e arquétipos casam por tag
      .map((it) => (it.materiais ? { ...it, tags: [...new Set([...(it.tags || []), ...Object.values(it.materiais).map((m) => `mat:${m}`)])] } : it))
      .sort(porIdOrdem);
    for (const it of itens) {
      if (!/^[a-z0-9_]+$/.test(it.id)) throw new Error(`catálogo: id inválido: ${it.id}`);
      if (cat.porId.has(it.id)) throw new Error(`catálogo: id repetido: ${it.id}`);
      cat.porId.set(it.id, { categoria: nome, item: it });
    }
    const { itens: _i, tons: _t, cores: _c, tinturas: _n, ...meta } = dados;
    cat.categorias[nome] = { itens, ativos: itens.filter((it) => !it.obsoleto), fonte: ent.fonte || 'real', meta };
  }
  return cat;
}

/**
 * Carrega o índice e as categorias (cada arquivo é lido uma vez). `lerJson(caminho)` devolve uma Promise do objeto;
 * sem ele, usa fetch (navegador). Ex.: carregarCatalogo('catalogos/indice.json').
 */
export async function carregarCatalogo(caminhoIndice, lerJson) {
  const ler = lerJson || (async (c) => { const r = await fetch(c); if (!r.ok) throw new Error(`${c}: HTTP ${r.status}`); return r.json(); });
  const base = caminhoIndice.slice(0, caminhoIndice.lastIndexOf('/') + 1);
  const indice = await ler(caminhoIndice);
  const lidos = new Map(), categorias = {};
  for (const [nome, e] of Object.entries(indice.categorias)) {
    const arq = entradaDe(e).arquivo;
    if (!lidos.has(arq)) lidos.set(arq, await ler(base + arq));
    categorias[nome] = lidos.get(arq);
  }
  return criarCatalogo(indice, categorias);
}

/** Itens ativos (não obsoletos) de uma categoria, ordenados por id. */
export const ativos = (cat, categoria) => cat.categorias[categoria]?.ativos ?? [];

/** Busca por id em todas as categorias: { categoria, item } ou undefined. */
export const buscar = (cat, id) => cat.porId.get(id);
