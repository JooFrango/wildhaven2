// JSON canônico (chaves ordenadas por código de unidade, sem espaços) e SHA-256 via WebCrypto (Node 24 e navegador).

const ordenar = (v) => Array.isArray(v) ? v.map(ordenar)
  : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => { if (v[k] !== undefined) o[k] = ordenar(v[k]); return o; }, {})
  : v;

export const canonico = (v) => JSON.stringify(ordenar(v));

export async function sha256hex(texto) {
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}
