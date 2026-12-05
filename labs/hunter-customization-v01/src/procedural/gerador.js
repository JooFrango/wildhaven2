// Gerador procedural de identidades visuais de Hunters (V01). Módulo ES sem dependências (Node 24 e navegador).
// Um fluxo de números por traço (src/core/hash.js), itens por rendezvous (escolha.js), regras em config/procedural/.
// Nenhuma função transcendental do JS entra nas decisões; arredondamentos usam só Math.round sobre * e /.

import { fluxo, cos } from '../core/hash.js';
import { ativos, buscar } from '../core/catalogo.js';
import { validarSchema } from '../core/schema.js';
import { escolher } from './escolha.js';
import D from '../../config/procedural/distribuicoes.json' with { type: 'json' };
import REGRAS from '../../config/procedural/regras.json' with { type: 'json' };
import PERFIS from '../../config/procedural/perfis.json' with { type: 'json' };
import ARQ from '../../config/procedural/arquetipos.json' with { type: 'json' };
import MORPHS from '../../contratos/morphs.json' with { type: 'json' };
import SCHEMA from '../../contratos/identidade.schema.json' with { type: 'json' };

export const GERADOR_VERSAO = '1.0.0';
const ALFABETO = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const MORPHS_AJUSTE = D.rosto.grupos.flatMap((g) => MORPHS[g]);
const SLOTS = Object.keys(D.roupas.slots);

const r2 = (x) => Math.round(x * 100) / 100 + 0; // + 0 troca -0 por 0 (o clone JSON não preserva -0)
const r3 = (x) => Math.round(x * 1000) / 1000 + 0;
const lim = (x, a, b) => (x < a ? a : x > b ? b : x);
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const ler = (o, caminho) => caminho.split('.').reduce((v, k) => (v == null ? undefined : v[k]), o);
function gravar(o, caminho, valor) {
  const ks = caminho.split('.'), ult = ks.pop();
  for (const k of ks) o = o[k] ??= {};
  if (valor === undefined) delete o[ult]; else o[ult] = valor;
}
/** Sorteio por probabilidade acumulada sobre { rotulo: peso } (ordem do JSON). */
function rotulo(g, pesos) {
  const ks = Object.keys(pesos);
  let total = 0; for (const k of ks) total += pesos[k];
  let x = g.u() * total;
  for (const k of ks) { x -= pesos[k]; if (x < 0) return k; }
  return ks[ks.length - 1];
}
const faixaDe = (idade) => D.faixasEtarias.findIndex((f) => idade >= f.min && idade <= f.max);
const casa = (item, c) => (!c.slot || item.slot === c.slot) && (!c.tag || (item.tags || []).includes(c.tag))
  && (!c.tags || c.tags.some((t) => (item.tags || []).includes(t)));
const zonaRosto = (z) => D.marcas.zonasRosto.includes(z);
/** Luminância OKLCH da pele no subtom escolhido (cai para o oklch do tom). */
const lPele = (cat, pele) => { const it = buscar(cat, pele?.tom)?.item; return it?.oklchPorSubtom?.[pele.subtom]?.[0] ?? it?.oklch?.[0]; };
/** Limite da soma dos quadrados dos pesos do rosto: o do catálogo de rostos, se houver. */
const limiteRosto = (cat) => (cat.categorias.rostos?.meta?.raioPlausibilidade ?? D.rosto.limiteRaio2) + D.rosto.toleranciaRaio2;
/** Distância OKLab entre duas cores OKLCH (h em graus), com o cos próprio. */
const distOklab = ([L1, C1, h1], [L2, C2, h2]) => Math.sqrt((L1 - L2) * (L1 - L2) + C1 * C1 + C2 * C2 - 2 * C1 * C2 * cos(((h1 - h2) * 3.141592653589793) / 180));

/** Nova seed no formato WH-XXXX-XXXX a partir de um PRNG (fluxo). */
export function novaSeed(g) {
  let s = 'WH-';
  for (let i = 0; i < 8; i++) { if (i === 4) s += '-'; s += ALFABETO[g.int(36)]; }
  return s;
}

/** Pigmentos derivados do cabelo: sobrancelha um pouco mais escura; barba com mais feomelanina e grisalha antes. */
export function pigmentos(identidade) {
  const c = identidade.natural.cabelo, ps = D.pigmentosDerivados;
  return {
    cabelo: { eumelanina: c.eumelanina, feomelanina: c.feomelanina, grisalho: c.grisalho },
    sobrancelha: { eumelanina: r2(lim(c.eumelanina + ps.sobrancelha.eumelaninaExtra, 0, 1)), feomelanina: c.feomelanina, grisalho: r2(c.grisalho * ps.sobrancelha.grisalhoFator) },
    barba: { eumelanina: c.eumelanina, feomelanina: r2(lim(c.feomelanina + ps.barba.feomelaninaExtra, 0, 1)), grisalho: r2(lim(c.grisalho * ps.barba.grisalhoFator + (c.grisalho > 0 ? ps.barba.grisalhoExtra : 0), 0, 1)) },
  };
}

/** Travas expandidas pelas dependências declaradas em regras.json (ex.: penteado trava sexo e textura). */
function expandirTravas(travas) {
  const out = new Set(travas), fila = [...travas];
  while (fila.length) for (const d of REGRAS.dependenciasTrava[fila.pop()] || []) if (!out.has(d)) { out.add(d); fila.push(d); }
  return [...out].sort();
}

// ---------------------------------------------------------------- pesos e regras de peças

function multiplicador(item, ctx) {
  let m = item.arquetipos?.[ctx.arquetipo] ?? 1;
  for (const r of REGRAS.modificaPeso) {
    const s = r.se;
    if (s.arquetipo && s.arquetipo !== ctx.arquetipo) continue;
    if (s.sexo && s.sexo !== ctx.sexo) continue;
    if (s.idadeMin !== undefined && !(ctx.idade >= s.idadeMin)) continue;
    if (s.idadeMax !== undefined && !(ctx.idade <= s.idadeMax)) continue;
    if ((s.tag || s.tags) && !ctx.escolhidos.some((e) => casa(e, s))) continue;
    if (casa(item, r.alvo)) m *= r.fator;
  }
  return m;
}

/** O item pode entrar ao lado das peças já escolhidas? (camada do slot, sobreposição na mesma camada, conflitos por tag, exclui e requer) */
export function compativel(item, escolhidos) {
  const camada = REGRAS.camadas[item.slot];
  if (camada !== undefined && item.camada !== undefined && item.camada !== camada) return false;
  const porCima = (x) => (x.tags || []).some((t) => REGRAS.sobreposicaoMesmaCamada.permitidaComTags.includes(t));
  for (const e of escolhidos) {
    if (e.camada === item.camada && !porCima(e) && !porCima(item) && (item.regioesOcultas || []).some((r) => (e.regioesOcultas || []).includes(r))) return false;
    if ((item.conflitos || []).some((t) => (e.tags || []).includes(t))) return false;
    if ((e.conflitos || []).some((t) => (item.tags || []).includes(t))) return false;
  }
  for (const r of REGRAS.exclui) {
    if (casa(item, r.se) && escolhidos.some((e) => casa(e, r.proibe))) return false;
    if (casa(item, r.proibe) && escolhidos.some((e) => casa(e, r.se))) return false;
  }
  for (const r of REGRAS.requer) {
    const alvo = escolhidos.find((e) => e.slot === r.exige.slot);
    if (casa(item, r.se) && alvo && !casa(alvo, r.exige)) return false;
    if (item.slot === r.exige.slot && escolhidos.some((e) => casa(e, r.se)) && !casa(item, r.exige)) return false;
  }
  return true;
}

/** Erros das roupas: peças, conflitos, regras e harmonia OKLCH. Slots travados não contam contra o gerador. */
function errosRoupas(id, cat) {
  const erros = [], roupas = id.cosmetico.roupas || {}, travas = id.travas || [];
  const trav = (slot) => travas.some((t) => t === 'cosmetico' || t === 'cosmetico.roupas' || t === `cosmetico.roupas.${slot}` || t.startsWith(`cosmetico.roupas.${slot}.`));
  const pecas = [];
  for (const [slot, p] of Object.entries(roupas)) {
    const it = buscar(cat, p.id)?.item;
    if (!it || it.slot !== slot) { erros.push(`roupas.${slot}: peça ${p.id} inexistente ou de outro slot`); continue; }
    pecas.push(it);
    for (const c of Object.keys(p.cores || {})) {
      if (!(it.canaisCor || []).includes(c)) erros.push(`roupas.${slot}: canal ${c} inexistente`);
      if (buscar(cat, p.cores[c])?.categoria !== 'tinturas') erros.push(`roupas.${slot}: tintura ${p.cores[c]} inexistente`);
    }
  }
  pecas.forEach((it, i) => { if (!compativel(it, pecas.filter((_, j) => j !== i))) erros.push(`roupas: ${it.id} viola conflito ou regra`); });
  for (const r of REGRAS.requer) if (pecas.some((e) => casa(e, r.se)) && !pecas.some((e) => casa(e, r.exige))) erros.push(`roupas: regra ${r.id} não atendida`);
  const L = (slot) => buscar(cat, roupas[slot]?.cores?.A)?.item.oklch?.[0];
  for (const [a, b] of D.roupas.vizinhos) {
    if (L(a) === undefined || L(b) === undefined || (trav(a) && trav(b))) continue;
    if (Math.abs(L(a) - L(b)) < D.roupas.contrasteMinL) erros.push(`roupas: contraste ${a}/${b} < ${D.roupas.contrasteMinL}`);
  }
  const Lpele = lPele(cat, id.natural.pele);
  if (L('camisa') !== undefined && Lpele !== undefined && !trav('camisa') && Math.abs(L('camisa') - Lpele) < D.roupas.contrastePeleMinL) erros.push('roupas: contraste camisa/pele');
  let acentos = 0, acentoLivre = false;
  for (const [slot, p] of Object.entries(roupas)) for (const t of Object.values(p.cores || {})) {
    if ((buscar(cat, t)?.item.oklch?.[1] ?? 0) >= D.roupas.acentoMinC) { acentos++; if (!trav(slot)) acentoLivre = true; }
  }
  if (acentos > D.roupas.acentosMax && acentoLivre) erros.push(`roupas: ${acentos} acentos saturados`);
  return erros;
}

// ---------------------------------------------------------------- geração

/**
 * gerar(seed, catalogo, { travas, base }) -> identidade resolvida (identidade.schema.json).
 * travas: caminhos ("natural.pele", "cosmetico.penteado", "cosmetico.roupas.camisa"...) copiados de base; o resto é regerado.
 */
export function gerar(seed, cat, { travas = [], base } = {}) {
  if (!/^WH-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(seed)) throw new Error(`seed inválida: ${seed}`);
  if (travas.length && !base) throw new Error('travas exigem base');
  const maior = cat.maior;
  const T = expandirTravas(travas);
  const travado = (c) => T.some((t) => c === t || c.startsWith(t + '.'));
  const f = (traco) => fluxo(seed, traco, maior);
  const id = {
    schema: SCHEMA.properties.schema.const, seed, catalogVersion: cat.versao, generatorVersion: GERADOR_VERSAO,
    natural: {}, adquirido: {}, cosmetico: {}, travas: travas.slice(),
  };
  for (const t of T) gravar(id, t, clone(ler(base, t))); // valores travados visíveis desde o início
  const passo = (caminho, gerarValor) => {
    if (!travado(caminho)) {
      gravar(id, caminho, gerarValor());
      for (const t of T) if (t.startsWith(caminho + '.')) gravar(id, t, clone(ler(base, t))); // trava mais fina vale já, antes dos passos seguintes
    }
    return ler(id, caminho);
  };
  const N = id.natural, C = id.cosmetico;
  const ctx = { escolhidos: [] };
  const esc = (traco, itens) => escolher(seed, traco, maior, itens, (it) => it.peso * multiplicador(it, ctx));

  // sexo -> faixa etária
  ctx.sexo = passo('natural.sexo', () => rotulo(f('sexo'), D.sexo));
  ctx.idade = passo('natural.idade', () => {
    const g = f('idade'), fx = D.faixasEtarias[Number(rotulo(g, Object.fromEntries(D.faixasEtarias.map((x, i) => [i, x.p]))))];
    return fx.min + g.int(fx.max - fx.min + 1);
  });
  const faixa = faixaDe(ctx.idade);
  const sx = ctx.sexo === 'masculino' ? 'm' : 'f';

  // perfil de pigmentação latente (não é gravado)
  const gP = f('perfil');
  const perfil = PERFIS.perfis[rotulo(gP, Object.fromEntries(Object.entries(PERFIS.perfis).map(([k, v]) => [k, v.peso])))];
  const z = lim(perfil.pigmento.media + perfil.pigmento.dp * gP.normal(), 0, 1);

  // tipo corporal, altura, proporções
  const tipo = passo('natural.corpo', () => {
    const g = f('corpo'), tipo = rotulo(g, D.tipoCorporal), m = D.corpoPorTipo[tipo];
    return { tipo, massa: r2(lim(m.massa + D.corpoDp * g.normal(), -1, 1)), gordura: r2(lim(m.gordura + D.corpoDp * g.normal(), -1, 1)) };
  }).tipo;
  passo('natural.altura_m', () => {
    const g = f('altura'), a = D.altura[ctx.sexo];
    let n = g.normal();
    for (let i = 0; i < 16 && (n > D.altura.corteDp || n < -D.altura.corteDp); i++) n = g.normal();
    return r3(lim(a.media + a.dp * lim(n, -D.altura.corteDp, D.altura.corteDp), a.min, a.max));
  });
  passo('natural.proporcoes', () => {
    const g = f('proporcoes'), out = {};
    for (const [k, amp] of Object.entries(D.proporcoes.amplitude)) {
      const desl = D.proporcoes.porTipo[tipo]?.[k] ?? 0;
      out[k] = r3(lim(1 + desl + (amp / 2.2) * lim(g.normal(), -2.2, 2.2), 1 - amp, 1 + amp));
    }
    return out;
  });

  // rosto: preset + ajustes dentro do raio de plausibilidade
  passo('natural.rosto', () => {
    const preset = esc('rosto.preset', ativos(cat, 'rostos').filter((r) => r.sexo === sx));
    const g = f('rosto.ajustes'), livres = MORPHS_AJUSTE.slice(), aj = {};
    const n = g.int(D.rosto.ajustesMax + 1);
    for (let i = 0; i < n; i++) aj[livres.splice(g.int(livres.length), 1)[0]] = r2(lim(D.rosto.dp * g.normal(), -1, 1));
    let ajustes = aj;
    for (let k = 0; k < 9 && raio2(preset, ajustes) > limiteRosto(cat); k++) {
      const s = k < 8 ? 1 / (2 << k) : 0; // metade, um quarto... e por fim zero
      ajustes = Object.fromEntries(Object.entries(aj).map(([m, v]) => [m, r2(v * s)]).filter(([, v]) => v !== 0));
    }
    return { preset: preset.id, ajustes };
  });

  // pele, olhos e cabelo (pigmento), textura capilar
  const nucleo = (pos, c, piso) => piso + 1 / (1 + ((pos - z) / c) * ((pos - z) / c));
  passo('natural.pele', () => ({
    tom: escolher(seed, 'pele.tom', maior, ativos(cat, 'peles'), (p) => p.peso * nucleo(p.escuridao, D.pigmento.nucleoTom, D.pigmento.pisoTom)).id,
    subtom: rotulo(f('pele.subtom'), D.subtom),
  }));
  passo('natural.olhos', () => escolher(seed, 'olhos', maior, ativos(cat, 'olhos'), (o) => o.peso * nucleo(o.pigmento, D.pigmento.nucleoOlhos, D.pigmento.pisoOlhos)).id);
  passo('natural.olhoDireito', () => {
    const h = { ...D.heterocromia, ...cat.categorias.olhos?.meta?.heterocromia }, o1 = buscar(cat, N.olhos)?.item;
    if (!(f('olhos.heterocromia').u() < h.probabilidade)) return undefined;
    return escolher(seed, 'olhos.direito', maior, ativos(cat, 'olhos').filter((o) => o.id !== N.olhos
      && !(o1?.oklch && o.oklch && distOklab(o1.oklch, o.oklch) < h.distanciaMinimaOklab)))?.id;
  });
  passo('natural.cabelo', () => {
    const g = f('cabelo'), pg = D.pigmento;
    const eumelanina = r2(lim(pg.eumelanina.base + pg.eumelanina.porLatente * z + pg.eumelanina.dp * g.normal(), 0, 1));
    const feomelanina = r2(lim(perfil.feomelanina + pg.feomelanina.porEumelanina * eumelanina + pg.feomelanina.dp * g.normal(), 0, 1));
    const inicio = pg.grisalho.inicio + pg.grisalho.inicioDp * g.normal();
    const grisalho = ctx.idade <= inicio ? 0 : r2(lim((ctx.idade - inicio) / (pg.grisalho.fim - inicio) + pg.grisalho.dp * g.normal(), 0, 1));
    return { textura: rotulo(f('cabelo.textura'), perfil.textura), eumelanina, feomelanina, grisalho };
  });
  const textura = N.cabelo.textura;

  // penteado -> barba -> sobrancelhas
  passo('cosmetico.penteado', () => esc('penteado', ativos(cat, 'penteados').filter((p) => (p.sexo === sx || p.sexo === 'u') && (p.texturas || []).includes(textura)))?.id ?? null);
  const gB = f('barba');
  const tipoBarba = ctx.sexo === 'masculino' ? rotulo(gB, probsBarba(faixa)) : 'sem';
  passo('cosmetico.barba', () => (tipoBarba === 'modelo' ? esc('barba', ativos(cat, 'barbas').filter((b) => b.sexo === sx || b.sexo === 'u'))?.id ?? null : null));
  passo('cosmetico.sombraBarba', () => (ctx.sexo === 'masculino' && tipoBarba === 'sombra' && C.barba === null ? r2(0.3 + 0.7 * gB.u()) : 0));
  passo('cosmetico.sombraBarbaId', () => (C.sombraBarba > 0 ? esc('sombraBarbaId', ativos(cat, 'sombras_barba'))?.id : undefined));
  const padraoSob = buscar(cat, N.rosto.preset)?.item.sobrancelhaPadrao;
  passo('cosmetico.sobrancelha', () => escolher(seed, 'sobrancelha', maior, ativos(cat, 'sobrancelhas').filter((s) => s.sexo !== (sx === 'm' ? 'f' : 'm')),
    (s) => s.peso * (s.id === padraoSob ? D.rosto.pesoSobrancelhaPadrao : 1)).id);
  passo('cosmetico.sobrancelhaDensidade', () => r2(D.rosto.sobrancelhaDensidadeMin + (1 - D.rosto.sobrancelhaDensidadeMin) * f('sobrancelha.densidade').u()));

  // marcas naturais
  passo('natural.marcas', () => {
    const g = f('marcas'), m = D.marcas, out = [], cab = N.cabelo;
    const grupo = (tag) => ativos(cat, 'marcas_naturais').filter((x) => x.tags.includes(tag));
    const pSardas = lim(D.pigmento.sardas.base + D.pigmento.sardas.porFeoClara * cab.feomelanina * (1 - z), 0, D.pigmento.sardas.max);
    const sorteio = (p, tag, traco) => { if (g.u() < p) { const it = esc(traco, grupo(tag)); if (it) out.push({ tipo: it.id, intensidade: r2(0.3 + 0.7 * g.u()) }); } };
    sorteio(pSardas, 'sardas', 'marcas.sardas');
    sorteio(m.pinta, 'pinta', 'marcas.pinta');
    sorteio(m.manchaNascenca, 'mancha_nascenca', 'marcas.mancha');
    sorteio(m.vitiligo, 'vitiligo', 'marcas.vitiligo');
    // linhas de idade: nível k (idade >= m.idade[k]) usa o k-ésimo item com a tag "idade", em ordem de id
    const nivel = m.idade.filter((min) => ctx.idade >= min).length - 1, itIdade = grupo('idade')[nivel];
    if (nivel >= 0 && itIdade) out.push({ tipo: itIdade.id, intensidade: r2(lim((ctx.idade - m.idade[nivel]) / 10, 0.2, 1)) });
    return out;
  });

  // cicatrizes, tatuagens e pinturas (decalques), com no máximo D.marcas.rostoMax no rosto
  const listas = { 'adquirido.cicatrizes': 'cicatrizes', 'adquirido.tatuagens': 'tatuagens', 'cosmetico.pinturas': 'pinturas' };
  const noRosto = (exceto) => Object.keys(listas).filter((c) => c !== exceto).reduce((n, c) => n + (ler(id, c) || []).filter((d) => zonaRosto(d.zona)).length, 0);
  const decalques = (caminho, traco, quantos) => passo(caminho, () => {
    const g = f(traco), out = [];
    let rosto = noRosto(caminho);
    const n = quantos(g);
    for (let k = 0; k < n; k++) {
      const usados = new Set(out.map((d) => d.id));
      const zonasOk = (it) => (it.zonas || []).filter((zn) => !zonaRosto(zn) || rosto < D.marcas.rostoMax);
      const it = esc(`${traco}#${k}`, ativos(cat, listas[caminho]).filter((x) => !usados.has(x.id) && zonasOk(x).length));
      if (!it) break;
      const zs = zonasOk(it), zona = zs[g.int(zs.length)];
      if (zonaRosto(zona)) rosto++;
      out.push({ id: it.id, zona, uv: [r3(0.3 + 0.4 * g.u()), r3(0.3 + 0.4 * g.u())], rot: g.int(61) - 30, escala: r2(0.8 + 0.4 * g.u()), intensidade: r2(0.6 + 0.4 * g.u()) });
    }
    return out;
  });
  const m = D.marcas;
  const extras = (p, extra, max) => (g) => { if (!(g.u() < p)) return 0; let n = 1; while (n < max && g.u() < extra) n++; return n; };
  decalques('adquirido.cicatrizes', 'cicatrizes', extras(m.cicatrizPorFaixa[faixa], m.cicatrizExtra, m.cicatrizMax));
  decalques('adquirido.tatuagens', 'tatuagens', extras(m.tatuagem, m.tatuagemExtra, m.tatuagemMax));
  decalques('cosmetico.pinturas', 'pinturas', extras(m.pintura, 0, m.pinturaMax));

  // tintura cosmética do cabelo
  passo('cosmetico.tintura', () => {
    const g = f('tintura');
    if (!(g.u() < D.tinturaCabelo)) return null;
    return { id: esc('tintura', ativos(cat, 'tinturas')).id, intensidade: r2(0.5 + 0.5 * g.u()) };
  });

  // arquétipo visual -> peças -> materiais e cores -> validação e reparo
  ctx.arquetipo = passo('cosmetico.arquetipo', () => rotulo(f('arquetipo'), Object.fromEntries(Object.entries(ARQ.arquetipos).map(([k, v]) => [k, v.peso]))));
  if (!travado('cosmetico.roupas') || SLOTS.some((s) => !travado(`cosmetico.roupas.${s}`))) {
    const fixos = clone(C.roupas) || {};
    let ok = false;
    for (let t = 0; t <= D.reparo.tentativas && !ok; t++) {
      C.roupas = montarRoupas(t);
      ok = C.roupas && errosRoupas(id, cat).length === 0;
    }
    if (!ok) C.roupas = montarRoupas('fallback');
    if (!C.roupas) throw new Error(`gerar(${seed}): nenhuma combinação de roupas atende às regras`);

    function montarRoupas(tentativa) {
      const sufixo = tentativa === 0 ? '' : `@${tentativa}`;
      const roupas = {}, itens = {};
      for (const slot of SLOTS) if (travado(`cosmetico.roupas.${slot}`) && fixos[slot]) { roupas[slot] = fixos[slot]; itens[slot] = buscar(cat, fixos[slot].id)?.item; }
      ctx.escolhidos = Object.values(itens).filter(Boolean);
      for (const slot of SLOTS) {
        if (roupas[slot]) continue;
        const cands = ativos(cat, D.roupas.slots[slot]).filter((it) => compativel(it, ctx.escolhidos));
        const it = tentativa === 'fallback' ? cands[0] : esc(`roupa.${slot}${sufixo}`, cands);
        if (!it) return null;
        itens[slot] = it; ctx.escolhidos.push(it);
        roupas[slot] = { id: it.id, cores: {}, estampa: null, desgaste: 0 };
      }
      // cores: canal A com contraste entre vizinhos e com a pele; no máximo D.roupas.acentosMax acentos saturados
      const tint = (tid) => buscar(cat, tid)?.item;
      const Lpele = lPele(cat, N.pele);
      const paleta = ARQ.arquetipos[ctx.arquetipo]?.paleta || {};
      let acentos = 0;
      for (const s of SLOTS) if (fixos[s] && roupas[s] === fixos[s]) for (const t of Object.values(fixos[s].cores || {})) if ((tint(t)?.oklch?.[1] ?? 0) >= D.roupas.acentoMinC) acentos++;
      for (const slot of SLOTS) {
        if (roupas[slot] === fixos[slot]) continue;
        const g = f(`cores.${slot}${sufixo}`);
        for (const canal of itens[slot].canaisCor || ['A']) {
          const cands = ativos(cat, 'tinturas').filter((t) => {
            if (acentos >= D.roupas.acentosMax && t.oklch[1] >= D.roupas.acentoMinC) return false;
            if (canal !== 'A') return true;
            if (slot === 'camisa' && Lpele !== undefined && Math.abs(t.oklch[0] - Lpele) < D.roupas.contrastePeleMinL) return false;
            return D.roupas.vizinhos.every(([a, b]) => {
              const outro = a === slot ? b : b === slot ? a : null;
              const Lo = outro && tint(roupas[outro]?.cores?.A)?.oklch?.[0];
              return Lo === undefined || Lo === null || Math.abs(t.oklch[0] - Lo) >= D.roupas.contrasteMinL;
            });
          });
          const peso = (t) => t.peso * (t.tags || []).reduce((mm, tag) => mm * (paleta[tag] ?? 1), 1);
          const t = tentativa === 'fallback' ? cands[0] : escolher(seed, `cor.${slot}.${canal}${sufixo}`, maior, cands, peso);
          if (!t) return null;
          if (t.oklch[1] >= D.roupas.acentoMinC) acentos++;
          roupas[slot].cores[canal] = t.id;
        }
        const est = D.roupas.estampa;
        roupas[slot].estampa = est.slots.includes(slot) && g.u() < est.p ? est.ids[g.int(est.ids.length)] : null;
        roupas[slot].desgaste = r2(lim(g.u() * D.roupas.desgasteMax + (ARQ.arquetipos[ctx.arquetipo]?.desgaste ?? 0), 0, 1));
      }
      return roupas;
    }
  }

  // travas mais finas que os passos (ex.: natural.cabelo.textura) prevalecem no fim
  for (const t of T) gravar(id, t, clone(ler(base, t)));
  return id;
}

function probsBarba(faixa) {
  const b = D.barba, out = {};
  for (const k of ['sem', 'modelo']) {
    const d = b.deslocamentoPorFaixa[k], media = D.faixasEtarias.reduce((s, fx, i) => s + fx.p * d[i], 0);
    out[k] = lim(b.probs[k] + d[faixa] - media, 0, 1);
  }
  return { sem: out.sem, sombra: lim(1 - out.sem - out.modelo, 0, 1), modelo: out.modelo };
}

function raio2(preset, ajustes) {
  const pm = preset.pesosMorph || {};
  let s = 0;
  for (const m of new Set([...Object.keys(pm), ...Object.keys(ajustes)])) { const v = lim((pm[m] || 0) + (ajustes[m] || 0), -1, 1); s += v * v; }
  return s;
}

/** Lote reproduzível: n seeds derivadas de sementeLote, cada uma gerada com as mesmas opções. */
export function gerarLote(n, sementeLote, cat, opcoes = {}) {
  const g = fluxo(sementeLote, 'lote', cat.maior);
  return Array.from({ length: n }, () => gerar(novaSeed(g), cat, opcoes));
}

// ---------------------------------------------------------------- referências, validação e migração

/** Lista as referências a itens do catálogo: { caminho, categoria, ler(), gravar(v) }. */
function referencias(id) {
  const refs = [], N = id.natural || {}, A = id.adquirido || {}, C = id.cosmetico || {};
  const ref = (caminho, categoria, o, k) => { if (o && typeof o[k] === 'string') refs.push({ caminho, categoria, id: o[k], gravar: (v) => { o[k] = v; } }); };
  ref('natural.rosto.preset', 'rostos', N.rosto, 'preset');
  ref('natural.pele.tom', 'peles', N.pele, 'tom');
  ref('natural.olhos', 'olhos', N, 'olhos');
  ref('natural.olhoDireito', 'olhos', N, 'olhoDireito');
  (N.marcas || []).forEach((x, i) => ref(`natural.marcas[${i}]`, 'marcas_naturais', x, 'tipo'));
  (A.cicatrizes || []).forEach((x, i) => ref(`adquirido.cicatrizes[${i}]`, 'cicatrizes', x, 'id'));
  (A.tatuagens || []).forEach((x, i) => ref(`adquirido.tatuagens[${i}]`, 'tatuagens', x, 'id'));
  (C.pinturas || []).forEach((x, i) => ref(`cosmetico.pinturas[${i}]`, 'pinturas', x, 'id'));
  ref('cosmetico.penteado', 'penteados', C, 'penteado');
  ref('cosmetico.barba', 'barbas', C, 'barba');
  ref('cosmetico.sombraBarbaId', 'sombras_barba', C, 'sombraBarbaId');
  ref('cosmetico.sobrancelha', 'sobrancelhas', C, 'sobrancelha');
  ref('cosmetico.tintura', 'tinturas', C.tintura, 'id');
  for (const [slot, p] of Object.entries(C.roupas || {})) {
    ref(`cosmetico.roupas.${slot}`, D.roupas.slots[slot], p, 'id');
    for (const c of Object.keys(p.cores || {})) ref(`cosmetico.roupas.${slot}.cores.${c}`, 'tinturas', p.cores, c);
  }
  return refs;
}

/** validar(identidade, catalogo) -> { valido, erros, avisos }. Itens obsoletos são avisos (migrar resolve). */
export function validar(id, cat) {
  const erros = validarSchema(id, SCHEMA), avisos = [];
  if (erros.length) return { valido: false, erros, avisos };
  for (const r of referencias(id)) {
    const achado = buscar(cat, r.id);
    if (!achado || achado.categoria !== r.categoria) erros.push(`${r.caminho}: ${r.id} não existe em ${r.categoria}`);
    else if (achado.item.obsoleto) avisos.push(`${r.caminho}: ${r.id} obsoleto`);
  }
  if (erros.length) return { valido: false, erros, avisos };
  const N = id.natural, C = id.cosmetico, sx = N.sexo === 'masculino' ? 'm' : 'f';
  const item = (x) => buscar(cat, x)?.item;
  const preset = item(N.rosto.preset);
  if (preset.sexo !== sx) erros.push('rosto: preset de outro sexo');
  for (const m of Object.keys(N.rosto.ajustes)) if (!MORPHS_AJUSTE.includes(m)) erros.push(`rosto: morph desconhecido ${m}`);
  if (raio2(preset, N.rosto.ajustes) > limiteRosto(cat) + 1e-9) erros.push('rosto: fora do raio de plausibilidade');
  if (N.olhoDireito !== undefined) {
    const a = item(N.olhos).oklch, b = item(N.olhoDireito).oklch, h = { ...D.heterocromia, ...cat.categorias.olhos?.meta?.heterocromia };
    if (N.olhoDireito === N.olhos || (a && b && distOklab(a, b) < h.distanciaMinimaOklab)) erros.push('olhos: heterocromia com cores próximas demais');
  }
  if (C.penteado) {
    const p = item(C.penteado);
    if (p.sexo !== 'u' && p.sexo !== sx) erros.push('penteado: de outro sexo');
    if (!(p.texturas || []).includes(N.cabelo.textura)) erros.push('penteado: incompatível com a textura');
  }
  if (C.barba && item(C.barba).sexo !== 'u' && item(C.barba).sexo !== sx) erros.push('barba: de outro sexo');
  if (sx === 'f' && ((C.sombraBarba ?? 0) > 0)) erros.push('sombraBarba: só no masculino');
  let rosto = 0;
  for (const d of [...id.adquirido.cicatrizes, ...id.adquirido.tatuagens, ...C.pinturas]) {
    if (!(item(d.id).zonas || []).includes(d.zona)) erros.push(`${d.id}: zona ${d.zona} não permitida`);
    if (zonaRosto(d.zona)) rosto++;
  }
  if (rosto > D.marcas.rostoMax) erros.push(`marcas: ${rosto} no rosto (máx. ${D.marcas.rostoMax})`);
  erros.push(...errosRoupas(id, cat));
  return { valido: erros.length === 0, erros, avisos };
}

/** migrar(identidade, catalogo): troca itens obsoletos pelo fallbackVariant (em cadeia) e grava a versão do catálogo. */
export function migrar(identidade, cat) {
  const id = clone(identidade);
  for (const r of referencias(id)) {
    let atual = r.id;
    for (let i = 0; i < 16; i++) {
      const it = buscar(cat, atual)?.item;
      if (!it?.obsoleto || !it.fallbackVariant) break;
      atual = it.fallbackVariant;
    }
    if (atual !== r.id) r.gravar(atual);
  }
  id.catalogVersion = cat.versao;
  return id;
}
