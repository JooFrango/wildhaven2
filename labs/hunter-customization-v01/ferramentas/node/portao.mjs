// Portão técnico automático (papel do agente 11): valida GLBs do laboratório contra o contrato v1.
// Uso: node portao.mjs <categoria> <arquivo.glb> [...]   (categoria = chave de orcamentos.json, ex.: corpo, camisa, cabelo_longo)
//      node portao.mjs --lista <manifesto-lista.json>    ([{categoria, arquivo, lod}])
// Saída: JSON por arquivo no stdout; código 1 se algum reprovar.
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import validator from 'gltf-validator';
import { lerGlb, accessor, metricas } from './glb.mjs';

const LAB = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ORC = JSON.parse(readFileSync(resolve(LAB, 'contratos/orcamentos.json'), 'utf8'));
const MORPHS = JSON.parse(readFileSync(resolve(LAB, 'contratos/morphs.json'), 'utf8'));
const NOMES_MORPH = new Set([...MORPHS.corpo, ...MORPHS.rosto, ...MORPHS.cranio, ...MORPHS.idade]);
const REGIOES = JSON.parse(readFileSync(resolve(LAB, 'contratos/regioes.json'), 'utf8')).regioes;
const V05 = lerGlb(resolve(LAB, '..', 'hunters/assets/hunter-v05/hunter_combat_v05.glb'));

function ibmPorNome(g) {
  const s = g.json.skins[0];
  const m = accessor(g, s.inverseBindMatrices);
  return Object.fromEntries(s.joints.map((j, i) => [g.json.nodes[j].name, m.slice(i * 16, i * 16 + 16)]));
}
const IBM_V05 = ibmPorNome(V05);

export async function avaliar(categoria, arquivo, lod = 0) {
  const g = lerGlb(arquivo);
  const m = metricas(g);
  const falhas = [], avisos = [];
  const r = await validator.validateBytes(new Uint8Array(g.buf));
  if (r.issues.numErrors) falhas.push(`validador: ${r.issues.numErrors} erros`);
  // esqueleto
  if (m.skins !== 1) falhas.push(`skins = ${m.skins}`);
  else {
    const nomes = [...m.ossos].sort().join();
    if (nomes !== Object.keys(IBM_V05).sort().join()) falhas.push('ossos diferentes do contrato');
    const ibm = ibmPorNome(g);
    let d = 0;
    for (const n in IBM_V05) if (ibm[n]) for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(ibm[n][i] - IBM_V05[n][i]));
    if (d > 1e-4) falhas.push(`inverseBindMatrices diferem do V05 (${d.toExponential(2)})`);
  }
  if (m.maxInfluencias > 4) falhas.push(`influências = ${m.maxInfluencias}`);
  if (m.erroSomaPesos > 1e-3) falhas.push(`soma de pesos com erro ${m.erroSomaPesos}`);
  const estranhos = m.morphs.filter((n) => !NOMES_MORPH.has(n));
  if (estranhos.length) falhas.push(`morphs fora do contrato: ${estranhos.join(',')}`);
  if (m.doubleSided) falhas.push('material doubleSided');
  if (m.clipes.length) avisos.push(`${m.clipes.length} clipes no arquivo (o runtime usa os do V05)`);
  // atributos e materiais
  for (const mesh of g.json.meshes) for (const p of mesh.primitives) {
    const mat = g.json.materials?.[p.material]?.name || '';
    if (!mat.startsWith('mat:')) falhas.push(`material sem prefixo mat: (${mat})`);
    if (p.attributes.TEXCOORD_1 === undefined) { falhas.push('sem TEXCOORD_1 (região/canal)'); continue; }
    const uv1 = accessor(g, p.attributes.TEXCOORD_1);
    for (let i = 0; i < uv1.length; i += 2) {
      const reg = uv1[i], can = uv1[i + 1];
      if (Math.abs(reg - Math.round(reg)) > 1e-3 || reg < 0 || reg >= REGIOES.length) { falhas.push(`região inválida ${reg}`); break; }
      if (Math.abs(can - Math.round(can)) > 1e-3 || can < 0 || can > 2) { falhas.push(`canal inválido ${can}`); break; }
    }
  }
  // orçamento
  const o = ORC.triangulos[categoria];
  if (!o) falhas.push(`categoria sem orçamento: ${categoria}`);
  else {
    const teto = lod === 0 ? (o.teto ?? o.alvo) : (o.lod1 ?? (o.teto * ORC.lod1Fracao * 1.1));
    const tetoLod = lod === 2 ? (o.lod2 ?? teto) : teto;
    if (m.triangulos > tetoLod) falhas.push(`triângulos ${m.triangulos} > teto ${tetoLod}`);
    const alvo = Array.isArray(o.alvo) ? o.alvo : [0, o.alvo];
    if (lod === 0 && m.triangulos < alvo[0]) avisos.push(`triângulos ${m.triangulos} abaixo do alvo ${alvo[0]}`);
  }
  return { arquivo, categoria, lod, aprovado: falhas.length === 0, falhas, avisos,
    metricas: { bytes: m.bytes, sha256: m.sha256, triangulos: m.triangulos, vertices: m.vertices, ossos: m.ossos.length,
      morphs: m.morphs.length, materiais: m.materiais, validador: { erros: r.issues.numErrors, avisos: r.issues.numWarnings } } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  let itens;
  if (a[0] === '--lista') itens = JSON.parse(readFileSync(a[1], 'utf8'));
  else itens = a.slice(1).map((arquivo) => ({ categoria: a[0], arquivo, lod: /lod(\d)/.exec(arquivo)?.[1] | 0 }));
  const res = [];
  for (const it of itens) res.push(await avaliar(it.categoria, resolve(it.arquivo), it.lod ?? 0));
  console.log(JSON.stringify(res, null, 1));
  process.exit(res.every((x) => x.aprovado) ? 0 : 1);
}
