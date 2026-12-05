// Hash e PRNG determinísticos (Hunters V01). Só aritmética de 32 bits e + - * / Math.floor Math.sqrt:
// o resultado é o mesmo em qualquer motor JS (Node, Chromium, Firefox, Safari).

const DOIS32 = 4294967296;

/** FNV-1a de 32 bits sobre os bytes UTF-8 da string. */
export function hash32(texto) {
  let h = 0x811c9dc5;
  const byte = (b) => { h = Math.imul(h ^ b, 0x01000193); };
  for (let i = 0; i < texto.length; i++) {
    let c = texto.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < texto.length) {
      const d = texto.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; }
    }
    if (c < 0x80) byte(c);
    else if (c < 0x800) { byte(0xc0 | (c >> 6)); byte(0x80 | (c & 63)); }
    else if (c < 0x10000) { byte(0xe0 | (c >> 12)); byte(0x80 | ((c >> 6) & 63)); byte(0x80 | (c & 63)); }
    else { byte(0xf0 | (c >> 18)); byte(0x80 | ((c >> 12) & 63)); byte(0x80 | ((c >> 6) & 63)); byte(0x80 | (c & 63)); }
  }
  return h >>> 0;
}

/** splitmix32: devolve um gerador de inteiros sem sinal de 32 bits. */
export function splitmix32(semente) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x9e3779b9) | 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
    return (z ^ (z >>> 16)) >>> 0;
  };
}

/** sfc32: devolve um gerador de inteiros sem sinal de 32 bits. */
export function sfc32(a, b, c, d) {
  return () => {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return t >>> 0;
  };
}

// ---- matemática própria (sem Math.log/exp/pow/sin/cos) ----

const LN2 = 0.6931471805599453;
const PI = 3.141592653589793;

/** Logaritmo natural para x > 0: redução por potências de 2 (exata) e série de atanh. */
export function ln(x) {
  if (!(x > 0)) return x === 0 ? -Infinity : NaN;
  let e = 0;
  while (x >= 2) { x /= 2; e++; }
  while (x < 1) { x *= 2; e--; }
  // agora 1 <= x < 2; reduz para [1/√2, √2) para a série convergir mais rápido
  if (x > 1.4142135623730951) { x /= 2; e++; }
  const y = (x - 1) / (x + 1), y2 = y * y;
  let termo = y, soma = 0;
  for (let k = 1; k < 40; k += 2) { soma += termo / k; termo *= y2; }
  return 2 * soma + e * LN2;
}

/** Cosseno: redução para [-π, π] e série de Taylor. */
export function cos(x) {
  const voltas = Math.floor((x + PI) / (2 * PI));
  x -= voltas * 2 * PI;
  const x2 = x * x;
  let termo = 1, soma = 1;
  for (let k = 1; k < 20; k++) { termo *= -x2 / ((2 * k - 1) * (2 * k)); soma += termo; }
  return soma;
}

/** PRNG com u() em [0,1), int(n) e normal(). */
export function prng(proximo) {
  const p = {
    u: () => proximo() / DOIS32,
    int: (n) => Math.floor((proximo() / DOIS32) * n),
    normal: () => {
      const u1 = (proximo() + 0.5) / DOIS32; // (0,1): ln(0) não ocorre
      const u2 = proximo() / DOIS32;
      return Math.sqrt(-2 * ln(u1)) * cos(2 * PI * u2);
    },
  };
  return p;
}

/** Um fluxo de números por (seed, traço, versão maior do catálogo). */
export function fluxo(seed, chaveDoTraco, versaoMaior) {
  const sm = splitmix32(hash32(`${seed}|${chaveDoTraco}|${versaoMaior}`));
  const g = sfc32(sm(), sm(), sm(), sm());
  for (let i = 0; i < 12; i++) g();
  return prng(g);
}

/** u em (0,1) para o hashing de rendezvous: um valor por (seed, traço, item). */
export function uItem(seed, chaveDoTraco, idItem, versaoMaior) {
  return (splitmix32(hash32(`${seed}|${chaveDoTraco}|${idItem}|${versaoMaior}`))() + 0.5) / DOIS32;
}
