// Leitura do rig de um GLB para o sintetizador: juntas, pose de repouso, eixos da criatura, chão e papéis
// (tronco, pescoço, cabeça, mandíbula, cauda, pernas, asas, braços). Heurística geométrica + nomes; sobrescrita
// opcional em movimento/rigs/<id>.json ({"papeis": {...}, "cima": [0,1,0], "frente": [1,0,0]}).
import fs from "node:fs";
import path from "node:path";
import { readGlb, readAccessor, worldMatrices } from "../../audio-criaturas/tools/gltf.mjs";
import { v, q, qDeMat, posDeMat, transf } from "./mat.mjs";

const DIR = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1"));
const EIXOS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const encaixar = d => EIXOS.reduce((b, e) => (v.dot(e, d) > v.dot(b, d) ? e : b));
const RX = {
  cabeca: /head|skull|cephal|cranio|cabe/i, mandibula: /jaw|mandib|lowerbeak|lower_beak|beak$|chelicer/i, cauda: /tail|cauda|sting|ferr|telson/i,
  asa: /wing|asa|flight|fin_[lr]|fin_root|fin_mid|fin_tip/i, pescoco: /neck|pesco/i, lingua: /tongue|lingua/i,
  perna: /leg|thigh|shank|foot|paw|hoof|fetlock|ankle|tarsus|tibia|femur|coxa|knee|hock|fore|hind|front|back_|upper|lower|elbow|wrist|shoulderhip|hiporshoulder|shoulderorhip|toe/i,
  naoPerna: /tail|neck|head|skull|jaw|wing|chela|palp|chelicer|tongue|ear|horn|antler|crest|fin|tusk|rake|beak|arm|hand|sail|plate|breath|spinneret|trunk/i,
  tronco: /^(root|body|pelvis|hips?|spine|chest|thorax|torso)$|_root$|_body|_pelvis|_spine|_chest|_mantle|body_/i,
};
const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul4(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }

export function carregarRig(arquivo, id) {
  const g = readGlb(arquivo), J = g.json, N = J.nodes;
  const pai = new Array(N.length).fill(-1); N.forEach((n, i) => (n.children ?? []).forEach(c => (pai[c] = i)));
  // juntas: da skin, senão os nós que as animações existentes movem (rig de nós rígidos)
  let juntas = new Set(J.skins?.flatMap(s => s.joints) ?? []);
  if (!juntas.size) for (const a of J.animations ?? []) for (const c of a.channels) if (c.target.node !== undefined) juntas.add(c.target.node);
  const W = worldMatrices(g, null);
  const P = N.map((_, i) => posDeMat(W[i])), QW = N.map((_, i) => qDeMat(W[i]));
  const nome = i => N[i].name ?? "#" + i;
  const idx = n => { const i = N.findIndex(x => x.name === n); if (i < 0) throw new Error(`${id}: nó da sobrescrita não existe: ${n}`); return i; };
  const filhosJ = i => (N[i].children ?? []).flatMap(c => (juntas.has(c) ? [c] : filhosJ(c)));
  const paiJ = i => { let p = pai[i]; while (p >= 0 && !juntas.has(p)) p = pai[p]; return p; };
  const lista = [...juntas].sort((a, b) => a - b);
  const raizes = lista.filter(i => paiJ(i) < 0);

  // vértices da malha em repouso (mundo), com a junta dona de cada um (maior peso na skin; nó rígido = ancestral junta)
  const vert = [], dono = [];
  const skinDe = new Map(); N.forEach((n, i) => n.skin !== undefined && skinDe.set(i, J.skins[n.skin]));
  N.forEach((n, i) => {
    if (n.mesh === undefined) return;
    const sk = skinDe.get(i);
    const ibm = sk?.inverseBindMatrices !== undefined ? readAccessor(g, sk.inverseBindMatrices) : null;
    const M = sk ? sk.joints.map((j, k) => mul4(W[j], ibm ? Array.from(ibm.subarray(k * 16, k * 16 + 16)) : IDENT)) : null;
    let donoRigido = i; while (donoRigido >= 0 && !juntas.has(donoRigido)) donoRigido = pai[donoRigido];
    for (const pr of J.meshes[n.mesh].primitives) {
      const pos = readAccessor(g, pr.attributes.POSITION);
      const jn = sk && pr.attributes.JOINTS_0 !== undefined ? readAccessor(g, pr.attributes.JOINTS_0) : null;
      const wt = sk && pr.attributes.WEIGHTS_0 !== undefined ? readAccessor(g, pr.attributes.WEIGHTS_0) : null;
      const passo = Math.max(1, Math.floor(pos.length / 3 / 6000));
      for (let k = 0; k < pos.length / 3; k += passo) {
        const p0 = [pos[3 * k], pos[3 * k + 1], pos[3 * k + 2]];
        if (jn) {
          let acc = [0, 0, 0], mw = -1, mj = -1;
          for (let c = 0; c < 4; c++) { const w = wt[4 * k + c]; if (w <= 0) continue; acc = v.add(acc, v.mul(transf(M[jn[4 * k + c]], p0), w)); if (w > mw) { mw = w; mj = sk.joints[jn[4 * k + c]]; } }
          vert.push(acc); dono.push(mj);
        } else { vert.push(transf(W[i], p0)); dono.push(donoRigido); }
      }
    }
  });
  const sob = carregarSobrescrita(id);
  const folhas = lista.filter(i => !filhosJ(i).length);
  const centro = v.mul(lista.reduce((s, i) => v.add(s, P[i]), [0, 0, 0]), 1 / lista.length);
  // cadeia candidata a perna pelo nome (pernas penduradas definem o eixo vertical)
  const cadeiaAte = f => { const c = [f]; let p = paiJ(f); while (p >= 0 && filhosJ(p).length === 1 && !raizes.includes(p) && !RX.tronco.test(nome(p))) { c.unshift(p); p = paiJ(p); } return { cadeia: c, base: p }; };
  const candPerna = folhas.filter(f => !RX.naoPerna.test(nome(f))).map(cadeiaAte)
    .filter(({ cadeia, base }) => base >= 0 && cadeia.some(i => RX.perna.test(nome(i))) && !cadeia.some(i => RX.naoPerna.test(nome(i))));
  let cima = sob?.cima;
  if (!cima) {
    const pendente = candPerna.map(({ cadeia }) => v.sub(P[cadeia[0]], P[cadeia.at(-1)])).filter(d => v.len(d) > 1e-6);
    cima = pendente.length >= 2 ? encaixar(v.norm(pendente.reduce((s, d) => v.add(s, v.norm(d)), [0, 0, 0]))) : [0, 1, 0];
  }
  const alt = p => v.dot(p, cima);
  const chao = Math.min(...vert.map(alt)), topo = Math.max(...vert.map(alt)), H = topo - chao;
  const baixa = i => alt(P[i]) - chao < 0.5 * H;
  // ponta real do pé: o vértice mais baixo da junta-folha (ou do seu pai, se a folha não tiver vértices)
  const pontaDe = f => {
    let melhor = null;
    for (const alvo of [f, paiJ(f)]) {
      for (let k = 0; k < vert.length; k++) if (dono[k] === alvo && (!melhor || alt(vert[k]) < alt(melhor))) melhor = vert[k];
      if (melhor) break;
    }
    return melhor ?? v.sub(P[f], v.mul(cima, alt(P[f]) - chao));
  };

  // cabeça: junta com nome de cabeça, senão a mais distante do centro no plano horizontal entre as não-baixas
  const horiz = p => v.sub(p, v.mul(cima, alt(p)));
  let cabeca = sob?.cabeca ? idx(sob.cabeca) : lista.find(i => RX.cabeca.test(nome(i)) && !/forehead|crest/i.test(nome(i)));
  let frente = sob?.frente;
  const cauda0 = lista.filter(i => RX.cauda.test(nome(i)));
  if (!frente) {
    const ref = cabeca ?? lista.filter(i => !baixa(i)).reduce((b, i) => (v.len(horiz(v.sub(P[i], centro))) > v.len(horiz(v.sub(P[b], centro))) ? i : b), lista[0]);
    const tras = cauda0.length ? v.mul(cauda0.reduce((s, i) => v.add(s, P[i]), [0, 0, 0]), 1 / cauda0.length) : centro;
    let d = horiz(v.sub(P[ref], tras));
    if (v.len(d) < 1e-6) d = horiz(v.sub(P[ref], centro));
    frente = encaixar(v.norm(d));
    if (Math.abs(v.dot(frente, cima)) > 0.5) frente = encaixar(v.norm(v.sub(d, v.mul(cima, v.dot(d, cima)))));
  }
  const lado = v.norm(v.cross(frente, cima)); // direita da criatura
  const fr = p => v.dot(p, frente), ld = p => v.dot(p, lado);

  // pernas: cadeias com nome de perna cuja ponta real toca o chão (até 12% da altura); as outras viram braços
  const pernas = [];
  if (sob?.pernas) for (const nomes of sob.pernas) { const cadeia = nomes.map(idx); pernas.push({ cadeia, base: paiJ(cadeia[0]), ponta: pontaDe(cadeia.at(-1)) }); }
  else if (!sob?.semPernas) for (const c of candPerna) {
    const ponta = pontaDe(c.cadeia.at(-1));
    if (alt(ponta) - chao > 0.12 * H || !baixa(c.cadeia.at(-1))) continue;
    if (c.cadeia.length < 2) { const p = paiJ(c.cadeia[0]); if (p < 0 || RX.tronco.test(nome(p))) continue; c.cadeia.unshift(p); c.base = paiJ(p); }
    pernas.push({ ...c, ponta });
  }
  // asas, braços, cauda, pescoço
  const usados = new Set(pernas.flatMap(p => p.cadeia));
  // juntas puladas dentro de uma cadeia de perna (fundidas ao segmento): não viram extras
  for (const p of pernas) for (let k = 1; k < p.cadeia.length; k++) { let j = paiJ(p.cadeia[k]); while (j >= 0 && j !== p.cadeia[k - 1]) { usados.add(j); j = paiJ(j); } }
  const grupo = k => (sob?.[k] ?? []).map(idx); const antenas = grupo("antenas"), placas = grupo("placas"), furcula = grupo("furcula");
  [...antenas, ...placas, ...furcula].forEach(i => usados.add(i));
  const cadeias = (filtro) => {
    const out = [];
    for (const f of folhas) if (!usados.has(f)) { const { cadeia, base } = cadeiaAte(f); if (filtro(cadeia)) out.push({ cadeia, base }); }
    return out;
  };
  const asas = cadeias(c => c.some(i => RX.asa.test(nome(i))));
  asas.forEach(a => a.cadeia.forEach(i => usados.add(i)));
  const cauda = sob?.corpoAxial ? [] : (() => {
    const cs = cadeias(c => c.some(i => RX.cauda.test(nome(i)))).sort((a, b) => b.cadeia.length - a.cadeia.length);
    if (cs.length) return cs[0].cadeia;
    // sem nome: a cadeia que vai mais para trás
    const tr = cadeias(c => c.length >= 2).sort((a, b) => fr(P[a.cadeia.at(-1)]) - fr(P[b.cadeia.at(-1)]))[0];
    return tr && fr(P[tr.cadeia.at(-1)]) < fr(centro) - 0.2 * H ? tr.cadeia : [];
  })();
  cauda.forEach(i => usados.add(i));
  if (cabeca === undefined) {
    const cand = lista.filter(i => !usados.has(i) && !baixa(i));
    cabeca = cand.length ? cand.reduce((b, i) => (fr(P[i]) > fr(P[b]) ? i : b)) : -1;
  }
  const mandibula = sob?.mandibula ? grupo("mandibula") : (cabeca >= 0 ? filhosJ(cabeca).filter(i => RX.mandibula.test(nome(i))) : []);
  // pescoço: juntas entre o tronco e a cabeça
  const pescoco = [];
  if (cabeca >= 0) { let p = paiJ(cabeca); while (p >= 0 && (RX.pescoco.test(nome(p)) || filhosJ(p).length === 1) && !raizes.includes(p)) { pescoco.unshift(p); p = paiJ(p); } }
  // tronco: caminho da raiz até a base das pernas e do pescoço
  const ancestrais = i => { const a = []; let p = i; while (p >= 0) { a.unshift(p); p = paiJ(p); } return a; };
  const tronco = sob?.tronco ? grupo("tronco") : [...new Set([...(cabeca >= 0 ? ancestrais(pescoco[0] ?? cabeca).slice(0, -1) : []), ...pernas.flatMap(p => ancestrais(p.base)), ...(cauda.length ? ancestrais(paiJ(cauda[0])) : [])])]
    .filter(i => !usados.has(i) && !pescoco.includes(i) && i !== cabeca).sort((a, b) => ancestrais(a).length - ancestrais(b).length);
  mandibula.forEach(i => usados.add(i));
  const axial = sob?.corpoAxial ? ancestrais(cabeca) : [];
  const bracos = sob?.corpoAxial || sob?.tronco ? [] : cadeias(c => c.length >= 2 && !c.includes(cabeca) && !c.some(i => pescoco.includes(i)) && v.dot(v.sub(P[c[0]], centro), frente) > -0.1 * H && !c.some(i => RX.lingua.test(nome(i))));
  // classificação das pernas: frente/trás e lado
  for (const p of pernas) {
    p.lado = Math.sign(ld(P[p.cadeia[0]]) - ld(centro)) || 1;
    p.x = fr(P[p.cadeia[0]]);
    const raiz = P[p.cadeia[0]], fim = P[p.cadeia.at(-1)];
    const dh = v.len(horiz(v.sub(fim, raiz))), dv = Math.abs(alt(fim) - alt(raiz));
    p.espraiada = dh > 0.8 * dv;
    p.alturaPe = alt(fim) - chao;
    p.comprimento = p.cadeia.slice(1).reduce((s, i, k) => s + v.len(v.sub(P[i], P[p.cadeia[k]])), 0);
  }
  pernas.sort((a, b) => b.x - a.x || a.lado - b.lado);
  const xs = pernas.map(p => p.x), xMed = xs.length ? (Math.max(...xs) + Math.min(...xs)) / 2 : 0;
  pernas.forEach(p => (p.dianteira = pernas.length >= 4 ? p.x > xMed : false));

  return {
    id, arquivo, g, N, pai, paiJ, filhosJ, juntas: lista, raizes, nome, P, QW,
    restLocal: N.map(n => ({ t: n.translation ?? [0, 0, 0], r: n.rotation ?? [0, 0, 0, 1], s: n.scale ?? [1, 1, 1], m: n.matrix })),
    cima, frente, lado, chao, H, centro,
    papeis: { axial, antenas, placas, furcula, tronco, pescoco, cabeca, mandibula, cauda, pernas, asas, bracos, extras: lista.filter(i => !usados.has(i) && !tronco.includes(i) && !pescoco.includes(i) && i !== cabeca && !mandibula.includes(i) && !bracos.some(b => b.cadeia.includes(i)) && !axial.includes(i)) },
  };
}
function carregarSobrescrita(id) {
  const f = path.join(DIR, "rigs", id + ".json");
  return id && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
}
/** Resumo legível para conferir a detecção. */
export function resumoRig(r) {
  const n = i => r.nome(i), p = r.papeis;
  return {
    cima: r.cima, frente: r.frente, altura: +r.H.toFixed(3),
    tronco: p.tronco.map(n), pescoco: p.pescoco.map(n), cabeca: p.cabeca >= 0 ? n(p.cabeca) : null, mandibula: p.mandibula.map(n), cauda: p.cauda.map(n),
    pernas: p.pernas.map(l => `${l.dianteira ? "D" : "T"}${l.lado > 0 ? "d" : "e"}${l.espraiada ? "~" : ""}:${l.cadeia.map(n).join(">")}`),
    asas: p.asas.map(a => a.cadeia.map(n).join(">")), bracos: p.bracos.map(a => a.cadeia.map(n).join(">")), extras: p.extras.length,
  };
}
