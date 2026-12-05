// Regrava testes/dourados/procedural-1000.json. Só rode quando uma mudança de saída for intencional
// (nova versão do gerador ou do catálogo simulado) e registre o motivo no relatório.
import { writeFileSync } from 'node:fs';
import { calcularDourado } from './dourado.js';
import { catalogoSimulado } from '../procedural/util.mjs';

const r = await calcularDourado(await catalogoSimulado());
writeFileSync(new URL('./procedural-1000.json', import.meta.url), JSON.stringify(r, null, 1) + '\n');
console.log(r.agregado);
