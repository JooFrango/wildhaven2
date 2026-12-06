// Otimização de cliente medida na cena: funde as malhas de uma espécie (feita uma vez por GLB, antes de clonar) em
// uma SkinnedMesh por material. Partes rígidas presas a nós animados viram pele com peso 1 no nó pai; materiais
// sem textura com os mesmos parâmetros viram um só, com a cor assada no vértice. Malhas com morph ou multimaterial
// ficam como estão. O GLB publicado não muda: isto é o que o cliente do jogo pode fazer ao carregar.
import * as THREE from "three";

const chaveMaterial = m => (m.map || m.normalMap || m.emissiveMap || m.alphaMap || m.isShaderMaterial ? "uuid:" + m.uuid
  : `simples:${m.type}:${m.roughness?.toFixed?.(2)}:${m.metalness?.toFixed?.(2)}:${m.transparent}:${m.opacity}:${m.side}:${m.flatShading}:${m.emissive?.getHexString?.()}`);

export function fundir(cenaGLB, clipes) {
  cenaGLB.updateMatrixWorld(true);
  const animados = new Set(clipes.flatMap(c => c.tracks.map(t => t.name.slice(0, t.name.lastIndexOf(".")))));
  const malhas = []; cenaGLB.traverse(o => o.isMesh && malhas.push(o));
  const fundiveis = malhas.filter(m => !Array.isArray(m.material) && !m.morphTargetInfluences && m.geometry.attributes.position && !m.isInstancedMesh);
  if (fundiveis.length < 2) return { antes: malhas.length, depois: malhas.length };
  // ossos: os da pele existente (com as inversas dela) + nós animados que seguram partes rígidas
  const ossos = [], inversas = [], idx = new Map();
  const addOsso = (o, inv) => { if (idx.has(o)) return idx.get(o); idx.set(o, ossos.length); ossos.push(o); inversas.push(inv ?? o.matrixWorld.clone().invert()); return ossos.length - 1; };
  for (const m of fundiveis) if (m.isSkinnedMesh) m.skeleton.bones.forEach((b, i) => addOsso(b, m.skeleton.boneInverses[i]));
  const ehOsso = o => idx.has(o) || animados.has(o.name) || o.isBone;
  const grupos = new Map();
  for (const m of fundiveis) { const k = chaveMaterial(m.material); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(m); }
  const M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3();
  const novas = [];
  for (const [chave, lista] of grupos) {
    const simples = chave.startsWith("simples:");
    const temUV = lista.some(m => m.geometry.attributes.uv), temCor = simples || lista.some(m => m.geometry.attributes.color);
    let nv = 0, ni = 0; for (const m of lista) { nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = temUV ? new Float32Array(nv * 2) : null, cor = temCor ? new Float32Array(nv * 3).fill(1) : null;
    const si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), ind = new Uint32Array(ni);
    let ov = 0, oi = 0;
    for (const m of lista) {
      if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals();
      const g = m.geometry, P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
      let rigido = null;
      if (m.isSkinnedMesh) M.copy(m.bindMatrix);
      else { // parte rígida: peso 1 no nó animado mais próximo (ela mesma, se for animada)
        let b = m; while (b && b !== cenaGLB && !ehOsso(b)) b = b.parent;
        if (!b || b === cenaGLB) b = m.parent ?? cenaGLB;
        rigido = addOsso(b);
        M.copy(inversas[rigido]).invert().multiply(b.matrixWorld.clone().invert()).multiply(m.matrixWorld);
      }
      N.getNormalMatrix(M);
      const cm = simples ? m.material.color : null;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(M); pos.set([v.x, v.y, v.z], 3 * (ov + i));
        if (Nn) { n.fromBufferAttribute(Nn, i).applyMatrix3(N).normalize(); nor.set([n.x, n.y, n.z], 3 * (ov + i)); }
        if (U) uv.set([U.getX(i), U.getY(i)], 2 * (ov + i));
        if (cor) { const r = C ? C.getX(i) : 1, gg = C ? C.getY(i) : 1, bb = C ? C.getZ(i) : 1; cor.set(cm ? [r * cm.r, gg * cm.g, bb * cm.b] : [r, gg, bb], 3 * (ov + i)); }
        if (rigido !== null) { si[4 * (ov + i)] = rigido; sw[4 * (ov + i)] = 1; }
        else { const I = g.attributes.skinIndex, W = g.attributes.skinWeight; for (let k = 0; k < 4; k++) { si[4 * (ov + i) + k] = idx.get(m.skeleton.bones[I.getComponent(i, k)]); sw[4 * (ov + i) + k] = W.getComponent(i, k); } }
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) ind[oi + i] = g.index.getX(i) + ov; else for (let i = 0; i < P.count; i++) ind[oi + i] = i + ov;
      ov += P.count; oi += g.index ? g.index.count : P.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    if (uv) geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); if (cor) geo.setAttribute("color", new THREE.BufferAttribute(cor, 3));
    geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
    geo.setIndex(new THREE.BufferAttribute(ind, 1)); geo.computeBoundingSphere(); geo.boundingSphere.radius *= 1.6; // folga para a pose animada
    const mat = lista[0].material.clone(); if (simples) { mat.color.set(0xffffff); mat.vertexColors = true; } else if (cor) mat.vertexColors = true;
    novas.push([geo, mat, lista.map(m => m.name).join("+").slice(0, 60)]);
  }
  for (const m of fundiveis) {
    if (idx.has(m) || m.children.length) { // nó animado ou com filhos: um Object3D com o mesmo nome assume o lugar (clipes ligam por nome)
      const o = new THREE.Object3D(); o.name = m.name; o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.scale.copy(m.scale);
      m.parent.add(o); for (const f of [...m.children]) o.add(f);
      if (idx.has(m)) ossos[idx.get(m)] = o;
    }
    m.parent.remove(m);
  }
  cenaGLB.updateMatrixWorld(true);
  const esqueleto = new THREE.Skeleton(ossos, inversas);
  for (const [geo, mat, nome] of novas) { const sm = new THREE.SkinnedMesh(geo, mat); sm.name = "fundida:" + nome; cenaGLB.add(sm); sm.bind(esqueleto, new THREE.Matrix4()); }
  return { antes: malhas.length, depois: malhas.length - fundiveis.length + novas.length, ossos: ossos.length };
}
