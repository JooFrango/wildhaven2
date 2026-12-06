// Pasta de assets de cada espécie: a que o projeto já usa (ex.: arraia-de-areia para o id arraia_de_areia), gravada em
// manifest/inventario.json → pastaAssets; sem o campo, o próprio id (detritívoros saem da pasta de grupo para a sua).
import fs from "node:fs";
import path from "node:path";
const LAB = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const mapa = new Map(JSON.parse(fs.readFileSync(path.join(LAB, "manifest/inventario.json"), "utf8")).especies.map(e => [e.id, e.pastaAssets ?? e.id]));
export const pastaAssets = id => mapa.get(id) ?? id;
export const dirLabAssets = (raiz, id) => path.join(raiz, `assets/models/creatures/${pastaAssets(id)}/lab-v01`);
