// Servidor estático local do laboratório (raiz do repositório), só em 127.0.0.1.
// Uso: node labs/audio-criaturas/tools/servir.mjs [porta]  →  http://127.0.0.1:8090/labs/audio-criaturas/
// Único caminho gravável: PUT labs/audio-criaturas/demo/<nome>.webm (salva a demonstração gravada no navegador).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const RAIZ = path.resolve(process.cwd());
const PORTA = +(process.argv[2] ?? 8090);
const DEMO = path.join(RAIZ, "labs/audio-criaturas/demo");
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".wav": "audio/wav", ".webm": "video/webm", ".png": "image/png", ".css": "text/css", ".md": "text/markdown; charset=utf-8" };

http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const arq = path.resolve(RAIZ, "." + rel);
  if (!arq.startsWith(RAIZ + path.sep) && arq !== RAIZ) { res.writeHead(403).end(); return; }
  if (req.method === "PUT") {
    if (path.dirname(arq) !== DEMO || !/^[\w.-]+\.webm$/.test(path.basename(arq))) { res.writeHead(403).end("só demo/*.webm"); return; }
    fs.mkdirSync(DEMO, { recursive: true });
    let n = 0; const out = fs.createWriteStream(arq);
    req.on("data", c => { n += c.length; if (n > 200e6) { req.destroy(); out.destroy(); fs.rmSync(arq, { force: true }); } });
    req.pipe(out).on("finish", () => { console.log("demo salva:", path.relative(RAIZ, arq), n, "bytes"); res.writeHead(201).end(); });
    return;
  }
  let alvo = arq; if (fs.existsSync(alvo) && fs.statSync(alvo).isDirectory()) alvo = path.join(alvo, "index.html");
  if (!fs.existsSync(alvo)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { "Content-Type": TIPOS[path.extname(alvo)] ?? "application/octet-stream", "Cache-Control": "no-cache" });
  fs.createReadStream(alvo).pipe(res);
}).listen(PORTA, "127.0.0.1", () => console.log(`laboratório: http://127.0.0.1:${PORTA}/labs/audio-criaturas/`));
