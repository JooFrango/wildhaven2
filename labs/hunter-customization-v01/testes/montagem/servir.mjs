// Servidor estático mínimo de labs/ (o laboratório e o V05 em ../hunters), só em 127.0.0.1, para a página do montador.
// Uso: node testes/montagem/servir.mjs [porta=8708]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, normalize, extname, sep } from 'node:path';

const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.glb': 'model/gltf-binary' };
const porta = Number(process.argv[2] || 8708);
createServer(async (req, res) => {
  const caminho = normalize(join(RAIZ, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!caminho.startsWith(RAIZ.endsWith(sep) ? RAIZ : RAIZ + sep)) { res.writeHead(403).end(); return; }
  try { const dados = await readFile(caminho); res.writeHead(200, { 'content-type': TIPOS[extname(caminho)] || 'application/octet-stream' }).end(dados); }
  catch { res.writeHead(404).end(); }
}).listen(porta, '127.0.0.1', () => console.log(`http://127.0.0.1:${porta}/hunter-customization-v01/testes/montagem/montador-navegador.html`));
