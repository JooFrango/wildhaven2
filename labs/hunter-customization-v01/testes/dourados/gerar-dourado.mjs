// Regrava testes/dourados/procedural-1000.json sobre o índice real. Só rode quando uma mudança de saída for intencional
// (nova versão do gerador, do catálogo ou de uma fonte) e registre o motivo no relatório.
import { writeFileSync } from 'node:fs';
import { calcularDourado } from './dourado.js';
import { catalogoReal, hashesFontes } from '../procedural/util.mjs';

const r = await calcularDourado(await catalogoReal());
const { hashes, ...cabeca } = r;
writeFileSync(new URL('./procedural-1000.json', import.meta.url), JSON.stringify({ ...cabeca, fontes: hashesFontes(), hashes }, null, 1) + '\n');
console.log(r.agregado);
