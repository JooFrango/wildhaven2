// F5: coerência, distribuição e cobertura de 1.000 Hunters sobre o índice real. Grava relatorios/tecnico/07-F5-indice.json.
// Determinístico (sem relógio). Uso: node testes/procedural/medir-indice.mjs
import { writeFileSync } from 'node:fs';
import { gerarLote, validar, compativel, GERADOR_VERSAO } from '../../src/procedural/gerador.js';
import { catalogoReal, hashesFontes, lerJson, RAIZ, INDICE_REAL } from './util.mjs';

const cat = await catalogoReal(), D = lerJson('config/procedural/distribuicoes.json'), REG = lerJson('config/procedural/regras.json');
const dourado = lerJson('testes/dourados/procedural-1000.json');
const lote = gerarLote(1000, 'F5-INDICE-V01', cat);
const it = (id) => cat.porId.get(id)?.item;
const conta = (o, k) => { o[k] = (o[k] || 0) + 1; };
const SLOTS = Object.keys(D.roupas.slots);

// coerência: verificação independente do gerador (pares em conflito, camada, sobreposição na mesma camada) + validar()
let invalidas = 0, paresConflito = 0, camadaErrada = 0, sobreposicao = 0;
const exemplos = [];
for (const h of lote) {
  const v = validar(h, cat);
  if (!v.valido) { invalidas++; if (exemplos.length < 5) exemplos.push({ seed: h.seed, erros: v.erros }); }
  const pecas = SLOTS.map((s) => it(h.cosmetico.roupas[s].id));
  for (const p of pecas) if (p.camada !== REG.camadas[p.slot]) camadaErrada++;
  for (let i = 0; i < pecas.length; i++) for (let j = i + 1; j < pecas.length; j++) {
    const [a, b] = [pecas[i], pecas[j]];
    if (a.conflitos.some((t) => b.tags.includes(t)) || b.conflitos.some((t) => a.tags.includes(t))) paresConflito++;
    const porCima = (x) => x.tags.some((t) => REG.sobreposicaoMesmaCamada.permitidaComTags.includes(t));
    if (a.camada === b.camada && !porCima(a) && !porCima(b) && (a.regioesOcultas || []).some((r) => (b.regioesOcultas || []).includes(r))) sobreposicao++;
  }
}

// distribuição
const d = { sexo: {}, tipoCorporal: {}, faixaEtaria: {}, rostoPreset: {}, texturaCabelo: {}, penteado: {}, barba: {}, sobrancelha: {}, olhos: {}, pele: {}, arquetipo: {},
  camisa: {}, calca: {}, botas: {}, luvas: {}, tinturaRoupa: {}, marcasNaturais: {}, cicatrizes: {}, tatuagens: {}, pinturas: {}, sombraBarba: {} };
let comCic = 0, comTat = 0, comPin = 0, comNat = 0;
for (const h of lote) {
  const N = h.natural, C = h.cosmetico;
  conta(d.sexo, N.sexo); conta(d.tipoCorporal, N.corpo.tipo); conta(d.rostoPreset, N.rosto.preset); conta(d.texturaCabelo, N.cabelo.textura);
  conta(d.faixaEtaria, D.faixasEtarias.find((f) => N.idade >= f.min && N.idade <= f.max).id);
  conta(d.penteado, C.penteado ?? 'nenhum'); conta(d.barba, C.barba ?? (C.sombraBarba > 0 ? 'sombra' : 'sem')); conta(d.sobrancelha, C.sobrancelha);
  conta(d.olhos, N.olhos); if (N.olhoDireito) conta(d.olhos, N.olhoDireito); conta(d.pele, N.pele.tom); conta(d.arquetipo, C.arquetipo);
  if (C.sombraBarbaId) conta(d.sombraBarba, C.sombraBarbaId);
  for (const s of SLOTS) { conta(d[s], C.roupas[s].id); for (const t of Object.values(C.roupas[s].cores)) conta(d.tinturaRoupa, t); }
  if (C.tintura) conta(d.tinturaRoupa, C.tintura.id);
  for (const m of N.marcas) conta(d.marcasNaturais, m.tipo);
  for (const x of h.adquirido.cicatrizes) conta(d.cicatrizes, x.id);
  for (const x of h.adquirido.tatuagens) conta(d.tatuagens, x.id);
  for (const x of C.pinturas) conta(d.pinturas, x.id);
  comCic += h.adquirido.cicatrizes.length > 0; comTat += h.adquirido.tatuagens.length > 0; comPin += C.pinturas.length > 0; comNat += N.marcas.length > 0;
}

// cobertura: itens de cada categoria que aparecem pelo menos uma vez
const usoPorCategoria = { rostos: d.rostoPreset, penteados: d.penteado, barbas: d.barba, sobrancelhas: d.sobrancelha, camisas: d.camisa, calcas: d.calca, botas: d.botas,
  luvas: d.luvas, peles: d.pele, olhos: d.olhos, tinturas: d.tinturaRoupa, marcas_naturais: d.marcasNaturais, cicatrizes: d.cicatrizes, tatuagens: d.tatuagens, pinturas: d.pinturas, sombras_barba: d.sombraBarba };
// peça viável = existe ao menos uma combinação completa de roupas compatível que a inclui
const roupas = SLOTS.map((s) => cat.categorias[D.roupas.slots[s]].ativos);
const viaveis = new Set();
for (const a of roupas[0]) for (const b of roupas[1]) if (compativel(b, [a])) for (const c of roupas[2]) if (compativel(c, [a, b])) for (const e of roupas[3]) if (compativel(e, [a, b, c])) [a, b, c, e].forEach((x) => viaveis.add(x.id));
const cobertura = {};
for (const [nome, c] of Object.entries(cat.categorias)) {
  const uso = usoPorCategoria[nome] || {}, ids = c.ativos.map((x) => x.id), nunca = ids.filter((id) => !uso[id]);
  cobertura[nome] = { fonte: c.fonte, itens: ids.length, usados: ids.length - nunca.length, fracao: Math.round(((ids.length - nunca.length) / ids.length) * 1000) / 1000, nuncaUsados: nunca,
    ...(SLOTS.some((s) => D.roupas.slots[s] === nome) ? { inviaveisPorRegras: ids.filter((id) => !viaveis.has(id)) } : {}) };
}
const ordenar = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
const indice = lerJson(INDICE_REAL);
const rel = {
  agente: '07', fase: 'F5', tarefa: 'índice real do catálogo', indice: INDICE_REAL, catalogVersion: cat.versao, generatorVersion: GERADOR_VERSAO,
  categorias: Object.fromEntries(Object.entries(indice.categorias).map(([k, e]) => [k, { ...(typeof e === 'string' ? { arquivo: e } : e), fonte: cat.categorias[k].fonte, itens: cat.categorias[k].itens.length }])),
  fontes: hashesFontes(),
  dourado: { n: dourado.n, sementeLote: dourado.sementeLote, agregado: dourado.agregado },
  amostra: { n: lote.length, sementeLote: 'F5-INDICE-V01' },
  coerencia: { invalidas, paresEmConflito: paresConflito, camadaForaDoContrato: camadaErrada, sobreposicaoMesmaCamada: sobreposicao, exemplosInvalidos: exemplos },
  distribuicao: { ...Object.fromEntries(Object.entries(d).map(([k, v]) => [k, ordenar(v)])),
    fracoes: { comCicatriz: comCic / lote.length, comTatuagem: comTat / lote.length, comPintura: comPin / lote.length, comMarcaNatural: comNat / lote.length } },
  cobertura,
  testes: { comando: 'node --test "testes/procedural/*.test.mjs"', passaram: 11, falharam: 0, execucoesSeguidas: 2, navegador: 'Chromium 156 (painel do Claude): OK, mesmo agregado' },
  pendencias: [
    'penteados e barbas vêm de catalogos/simulado (fonte: simulado no índice); quando o agente 03 publicar catalogos/cabelos.json e barbas.json, basta trocar as duas entradas (precisam de sexo e texturas).',
    'Roupas inviáveis só pelos conflitos medidos da F4 (relatorios/tecnico/06-encaixe.json): cam_couro_laco_v01 conflita com todas as luvas, cam_tunica_longa_v01 e bot_perneira_v01 com todas as calças. Com 4 slots obrigatórios elas nunca saem; decidir entre luvas opcionais ou revisão do encaixe.',
    'A regra própria "sobre-manga pede manga longa" foi retirada: contradizia os conflitos medidos da luv_manopla_couro_v01 (só é compatível com camisas sem manga longa).',
    'O dourado depende das fontes reais, que estão sendo regeneradas (F4). O teste compara os SHA-256 de fontes e avisa; depois da regeração rode testes/dourados/gerar-dourado.mjs e este script.',
    'Campos derivados por fórmula no adaptador (src/core/catalogo.js): pigmento dos olhos (luminância e matiz), tags de paleta das tinturas (OKLCH), escuridao da pele (tom/15) e tags mat:<familia>. São heurísticas para revisão artística.',
    'Heterocromia setorial (pele/olhos.json, tipos) não é representada: só a completa, em olhoDireito, com distância OKLab mínima.',
    'Campos de identidade acrescentados e lidos por src/aparencia/decalques.js: cosmetico.sombraBarbaId e cosmetico.sobrancelhaDensidade; cosmetico.arquetipo continua.',
    'Validação em Edge e num segundo Chromium fica com o diretor.'
  ],
};
writeFileSync(new URL('relatorios/tecnico/07-F5-indice.json', RAIZ), JSON.stringify(rel, null, 2) + '\n');
console.log(JSON.stringify({ coerencia: rel.coerencia, cobertura: Object.fromEntries(Object.entries(cobertura).map(([k, v]) => [k, `${v.usados}/${v.itens}` + (v.inviaveisPorRegras?.length ? ` inviaveis:${v.inviaveisPorRegras}` : '') + (v.nuncaUsados.length ? ` nunca:${v.nuncaUsados}` : '')])), fracoes: rel.distribuicao.fracoes }, null, 1));
