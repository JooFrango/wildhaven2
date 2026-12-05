// Mede as frequências em 10.000 seeds e grava relatorios/tecnico/f5-procedural-distribuicao.json (determinístico).
import { writeFileSync } from 'node:fs';
import { gerarLote, GERADOR_VERSAO } from '../../src/procedural/gerador.js';
import { catalogoSimulado, medir, RAIZ } from './util.mjs';

const cat = await catalogoSimulado();
const r = medir(gerarLote(10000, 'DISTRIBUICAO-V01', cat), cat);
const rel = {
  agente: '07', fase: 'F5 (catálogo simulado)', sementeLote: 'DISTRIBUICAO-V01', catalogo: 'catalogos/simulado/indice.json',
  catalogVersion: cat.versao, generatorVersion: GERADOR_VERSAO, tolerancia: '±2 pontos percentuais',
  aprovado: r.invalidas === 0 && r.maiorDesvioPP <= 2, ...r,
};
writeFileSync(new URL('relatorios/tecnico/f5-procedural-distribuicao.json', RAIZ), JSON.stringify(rel, null, 2) + '\n');
console.log(JSON.stringify({ invalidas: r.invalidas, maiorDesvioPP: r.maiorDesvioPP, aprovado: rel.aprovado }));
