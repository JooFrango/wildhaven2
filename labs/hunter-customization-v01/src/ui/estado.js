// Estado da interface do laboratório (sem DOM e sem three): identidade atual, desfazer/refazer, travas,
// exportar/importar JSON e seeds reproduzíveis. Os dois modos só leem e escrevem este registro de identidade.
import { gerar, gerarLote, novaSeed, validar } from '../procedural/gerador.js';
import { fluxo } from '../core/hash.js';

const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
export const ler = (o, caminho) => caminho.split('.').reduce((v, k) => (v == null ? undefined : v[k]), o);
function gravar(o, caminho, valor) {
  const ks = caminho.split('.'), ult = ks.pop();
  for (const k of ks) o = o[k] ??= {};
  if (valor === undefined) delete o[ult]; else o[ult] = valor;
}

/** Traços que a interface oferece para travar (caminhos aceitos pelo gerador). */
export const TRACOS = ['natural.sexo', 'natural.idade', 'natural.corpo', 'natural.altura_m', 'natural.proporcoes', 'natural.rosto',
  'natural.pele', 'natural.olhos', 'natural.cabelo', 'natural.marcas', 'cosmetico.penteado', 'cosmetico.barba', 'cosmetico.sobrancelha',
  'cosmetico.tintura', 'cosmetico.roupas.camisa', 'cosmetico.roupas.calca', 'cosmetico.roupas.botas', 'cosmetico.roupas.luvas'];

export const criarEstado = (identidade) => ({ atual: clone(identidade), passado: [], futuro: [], ultimo: null });

/**
 * Escreve `valor` em `caminho` da identidade atual (undefined apaga). Edições seguidas no mesmo caminho (arrastar um slider)
 * viram um só passo de desfazer até `fechar(st)`.
 */
export function aplicar(st, caminho, valor) {
  if (st.ultimo !== caminho) { st.passado.push(clone(st.atual)); st.ultimo = caminho; }
  st.futuro = [];
  gravar(st.atual, caminho, clone(valor));
  return st.atual;
}
/** Troca a identidade inteira (gerar, importar, escolher na galeria) como um passo de desfazer. */
export function substituir(st, identidade) {
  st.passado.push(clone(st.atual)); st.futuro = []; st.ultimo = null;
  st.atual = clone(identidade);
  return st.atual;
}
export const fechar = (st) => { st.ultimo = null; };
export function desfazer(st) {
  if (!st.passado.length) return false;
  st.futuro.push(st.atual); st.atual = st.passado.pop(); st.ultimo = null;
  return true;
}
export function refazer(st) {
  if (!st.futuro.length) return false;
  st.passado.push(st.atual); st.atual = st.futuro.pop(); st.ultimo = null;
  return true;
}

/** Liga/desliga a trava de um traço (identidade.travas, ordenada). */
export function alternarTrava(st, caminho) {
  const t = new Set(st.atual.travas || []);
  if (t.has(caminho)) t.delete(caminho); else t.add(caminho);
  return aplicar(st, 'travas', [...t].sort());
}

export const exportarJSON = (identidade) => JSON.stringify(identidade, null, 2) + '\n';

/** Lê e valida um JSON de identidade (fronteira de confiança: arquivo do usuário). Lança Error com os erros do validador. */
export function importarJSON(texto, cat) {
  let id;
  try { id = JSON.parse(texto); } catch (e) { throw new Error(`JSON inválido: ${e.message}`); }
  const v = validar(id, cat);
  if (!v.valido) throw new Error(`identidade inválida: ${v.erros.join('; ')}`);
  return id;
}

/** Seed derivada (determinística) da atual, para "regerar o resto" sem relógio nem Math.random. */
export const seedDerivada = (seed, cat, n = 0) => novaSeed(fluxo(seed, `ui.regerar.${n}`, cat.maior));

/** Regera tudo o que não está travado em identidade.travas, a partir de uma seed derivada. */
export function regerarResto(identidade, cat, n = 0) {
  return gerar(seedDerivada(identidade.seed, cat, n), cat, { travas: identidade.travas || [], base: identidade });
}

/** Lote de N (1–64) a partir da semente do lote; respeita as travas da identidade base, se houver. */
export function gerarGaleria(n, sementeLote, cat, base = null) {
  const m = Math.max(1, Math.min(64, Math.floor(n) || 1));
  const travas = base?.travas || [];
  return gerarLote(m, sementeLote, cat, travas.length ? { travas, base } : {});
}

export { gerar, validar };
