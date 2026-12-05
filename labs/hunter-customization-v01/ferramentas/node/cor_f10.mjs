// Lâmina F10 (retrabalho pedido pela revisão artística 10): antes x depois das famílias refeitas,
// em esfera de 0,5 m com as tinturas usadas nas roupas (render próprio, mesma luz de biblioteca.png).
// Uso: node ferramentas/node/cor_f10.mjs <pasta com os PNG "antes"> [biblioteca.json "antes"]
// Os PNG "antes" são as versões listadas em relatorios/tecnico/04-06d-relatorio.json anterior ao F10.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cor from '../../src/aparencia/cor.js';
import { Tela } from './cor_png.mjs';
import { carregar, esfera, albedoMaterial, LUZES } from './cor_laminas.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [dirAntes, bibAntesArq] = process.argv.slice(2);
if (!dirAntes) throw new Error('informe a pasta com os PNG antes do F10');
const bibAntes = bibAntesArq ? JSON.parse(fs.readFileSync(bibAntesArq, 'utf8')) : null;
const FAM = [['pelagem_curta', 'nogueira'], ['pelagem_longa', 'casca_carvalho'], ['pelagem_malhada', 'ocre'],
  ['la', 'indigo_profundo'], ['canhamo', 'cru'], ['couro_rustico', 'castanha']];
const S = 150, G = 16, X1 = 210;
const tela = new Tela(X1 + 4 * (S + G) + 10, 70 + FAM.length * (S + 14));
tela.texto(10, 10, 'F10  ANTES X DEPOIS  (ESFERA 0,5 M, LUZ DIA)', [240, 240, 240], 2);
tela.texto(X1, 40, 'ANTES', [255, 200, 180], 2); tela.texto(X1 + S - 40, 40, 'COL 2 E 4: PERTO (0,2 M)', [170, 170, 170], 1); tela.texto(X1 + 2 * (S + G), 40, 'DEPOIS', [180, 230, 190], 2);
FAM.forEach(([fam, tinta], k) => {
  const y = 64 + k * (S + 14);
  const ramp = cor.rampa(cor.corTintura(tinta), { tipo: 'tecido' });
  const antes = carregar(fam, path.join(dirAntes, fam + '.png')), depois = carregar(fam);
  if (bibAntes) antes.metrosPorRepeticao = bibAntes.camadas.find((c) => c.familia === fam).metrosPorRepeticao;
  tela.texto(10, y + 8, fam, [235, 235, 235], 2);
  tela.texto(10, y + 30, tinta, [170, 170, 170], 1);
  tela.texto(10, y + 44, `M/REP ${antes.metrosPorRepeticao} -> ${depois.metrosPorRepeticao}`, [170, 170, 170], 1);
  [[antes, 0], [antes, 1], [depois, 2], [depois, 3]].forEach(([t, c]) => {
    // colunas 1 e 3: esfera a 0,5 m; colunas 2 e 4: a mesma esfera vista de perto (0,2 m de diâmetro ampliado)
    esfera(tela, X1 + c * (S + G), y, S, c % 2 ? 0.2 : 0.5, albedoMaterial(t, ramp), LUZES.dia, t.propriedades.roughness);
  });
});
fs.writeFileSync(path.join(RAIZ, 'renders/materiais/F10-antes-depois.png'), tela.png());
console.log('renders/materiais/F10-antes-depois.png');
