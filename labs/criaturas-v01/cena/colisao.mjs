// Caixa horizontal do tronco em repouso. As pontas da cauda, asas e chifres
// podem entrar na área de contato sem que um tronco atravesse o outro.
export function caixaDoCorpo(xs, zs, frente = {x: 0, z: 0}) {
  function intervalo(amostras, direcao) {
    amostras.sort((a, b) => a - b);
    const quantil = p => amostras[Math.floor((amostras.length - 1) * p)];
    const a = quantil(direcao < -0.5 ? 0.035 : 0.12);
    const b = quantil(direcao > 0.5 ? 0.965 : 0.88);
    return [(a + b) / 2, Math.max(0.05, (b - a) / 2)];
  }
  const [x, rx] = intervalo(xs, frente.x), [z, rz] = intervalo(zs, frente.z);
  return { x, z, rx, rz, alcance: Math.hypot(Math.abs(x) + rx, Math.abs(z) + rz) };
}

function projetar(alvo) {
  const b = alvo.corpo, c = Math.cos(alvo.rumo ?? 0), s = Math.sin(alvo.rumo ?? 0);
  return { x: alvo.pos.x + c*b.x + s*b.z, z: alvo.pos.z - s*b.x + c*b.z,
    c, s, rx: b.rx, rz: b.rz };
}
function raio(b, x, z) {
  return Math.abs(x*b.c - z*b.s)*b.rx + Math.abs(x*b.s + z*b.c)*b.rz;
}
export function bordaFrontal(alvo, dir) {
  const b = projetar(alvo);
  return (b.x-alvo.pos.x)*dir.x + (b.z-alvo.pos.z)*dir.z + raio(b, dir.x, dir.z);
}

// Teorema dos eixos separadores, com o menor deslocamento que libera os corpos.
export function separar(a, b, pesoA = 0.5) {
  const limite = a.corpo.alcance + b.corpo.alcance;
  if (Math.abs(a.pos.x - b.pos.x) >= limite || Math.abs(a.pos.z - b.pos.z) >= limite) return false;
  const u = projetar(a), v = projetar(b), dx = v.x-u.x, dz = v.z-u.z;
  let menor = Infinity, nx = 0, nz = 0;
  for (const [x,z] of [[u.c,-u.s],[u.s,u.c],[v.c,-v.s],[v.s,v.c]]) {
    const d = dx*x + dz*z, sobre = raio(u,x,z) + raio(v,x,z) - Math.abs(d);
    if (sobre <= 1e-7) return false;
    if (sobre < menor) { menor = sobre; nx = d < 0 ? -x : x; nz = d < 0 ? -z : z; }
  }
  a.pos.x -= pesoA*menor*nx; a.pos.z -= pesoA*menor*nz;
  b.pos.x += (1-pesoA)*menor*nx; b.pos.z += (1-pesoA)*menor*nz;
  return true;
}
