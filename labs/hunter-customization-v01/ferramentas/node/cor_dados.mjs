// Gera os dados de cor a partir de src/aparencia/cor.js (fonte única): pele/tons.json, pele/olhos.json,
// pele/cabelo.json e materiais/tinturas.json. Uso: node ferramentas/node/cor_dados.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cor from '../../src/aparencia/cor.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const r4 = (v) => Math.round(v * 1e4) / 1e4;
const lch = (v) => v.map(r4);

export function dados() {
  const tons = {
    versao: '1.0', gerador: 'src/aparencia/cor.js corPele(tom, subtom)',
    descricao: '16 tons (0 muito claro a 15 muito escuro) x 4 subtons contínuos (0 frio, 1 neutro, 2 quente, 3 oliva). Valores intermediários de tom e subtom são válidos em corPele.',
    subtons: cor.SUBTONS,
    tons: Array.from({ length: 16 }, (_, tom) => ({
      tom,
      subtons: Object.fromEntries(cor.SUBTONS.map((s, i) => {
        const c = cor.corPele(tom, i);
        return [s, { oklch: lch(c.oklch), srgb: c.srgb, hex: cor.srgbParaHex(c.srgb) }];
      })),
    })),
  };
  const olhos = {
    versao: '1.0', gerador: 'src/aparencia/cor.js OLHOS',
    cores: cor.OLHOS.map((o) => ({ ...o, srgb: cor.corOlho(o.id), hex: cor.srgbParaHex(cor.corOlho(o.id)) })),
    heterocromia: cor.HETEROCROMIA,
  };
  const cabelo = {
    ...cor.PIGMENTO_CABELO, gerador: 'src/aparencia/cor.js pigmentoCabelo',
    presets: Object.fromEntries(Object.entries(cor.PIGMENTO_CABELO.presets).map(([k, p]) => {
      const s = cor.pigmentoCabelo(p);
      return [k, { ...p, srgb: s, hex: cor.srgbParaHex(s), oklch: lch(cor.srgbParaOklch(s)) }];
    })),
  };
  const tinturas = {
    versao: '1.0', gerador: 'src/aparencia/cor.js TINTURAS', limite: 'croma OKLCH <= 0,13 (sem néon)',
    tinturas: cor.TINTURAS.map((t) => ({ ...t, srgb: cor.corTintura(t.id), hex: cor.srgbParaHex(cor.corTintura(t.id)) })),
  };
  return { 'pele/tons.json': tons, 'pele/olhos.json': olhos, 'pele/cabelo.json': cabelo, 'materiais/tinturas.json': tinturas };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  for (const [rel, obj] of Object.entries(dados())) {
    fs.mkdirSync(path.dirname(path.join(RAIZ, rel)), { recursive: true });
    fs.writeFileSync(path.join(RAIZ, rel), JSON.stringify(obj, null, 2) + '\n');
    console.log(rel);
  }
}
