// Servidor estático mínimo da raiz do laboratório, só em 127.0.0.1, para a página dourada.
// Uso: node testes/dourados/servir.mjs [porta=8707]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, normalize, extname, sep } from 'node:path';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };
const porta = Number(process.argv[2] || 8707);
createServer(async (req, res) => {
  const caminho = normalize(join(RAIZ, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!caminho.startsWith(RAIZ.endsWith(sep) ? RAIZ : RAIZ + sep)) { res.writeHead(403).end(); return; }
  try { const dados = await readFile(caminho); res.writeHead(200, { 'content-type': TIPOS[extname(caminho)] || 'application/octet-stream' }).end(dados); }
  catch { res.writeHead(404).end(); }
}).listen(porta, '127.0.0.1', () => console.log(`http://localhost:${porta}/testes/dourados/dourado-navegador.html`));
