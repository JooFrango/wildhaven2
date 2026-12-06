// Servidor local do laboratório de criaturas (127.0.0.1): raiz do repositório + mapas reais da sessão "mapas" em
// /mapas/<arquivo> (somente leitura e somente os arquivos listados com SHA em manifest/mapas.json).
// Único caminho gravável: PUT /labs/criaturas-v01/videos/<nome>.webm (gravação de vídeo com áudio feita na cena).
// Uso (na raiz do repositório): node labs/criaturas-v01/ferramentas/servir.mjs [porta=8097]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const RAIZ = path.resolve(process.cwd()), PORTA = +(process.argv[2] ?? 8097);
const LAB = path.join(RAIZ, "labs/criaturas-v01"), VIDEOS = path.join(LAB, "videos");
const mapas = JSON.parse(fs.readFileSync(path.join(LAB, "manifest/mapas.json"), "utf8"));
const RAIZ_MAPAS = "C:/Users/jfran/wildhaven-continente-novo";
const permitidos = new Set(mapas.arquivos.map(a => a.arquivo.replaceAll("\\", "/")));
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".wav": "audio/wav", ".webm": "video/webm", ".png": "image/png", ".jpg": "image/jpeg", ".css": "text/css", ".md": "text/markdown; charset=utf-8" };

http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (req.method === "PUT") {
    const arq = path.resolve(RAIZ, "." + rel);
    if (path.dirname(arq) !== VIDEOS || !/^[\w.-]+\.webm$/.test(path.basename(arq))) { res.writeHead(403).end("só videos/*.webm"); return; }
    fs.mkdirSync(VIDEOS, { recursive: true });
    let n = 0; const out = fs.createWriteStream(arq);
    req.on("data", c => { n += c.length; if (n > 150e6) { req.destroy(); out.destroy(); fs.rmSync(arq, { force: true }); } });
    req.pipe(out).on("finish", () => { console.log("vídeo salvo:", path.relative(RAIZ, arq), n, "bytes"); res.writeHead(201).end(); });
    return;
  }
  let alvo;
  if (rel.startsWith("/mapas/")) {
    const nome = rel.slice(7);
    if (!permitidos.has(nome)) { res.writeHead(403).end("mapa fora do manifesto"); return; }
    alvo = path.join(RAIZ_MAPAS, nome);
  } else {
    alvo = path.resolve(RAIZ, "." + rel);
    if (!alvo.startsWith(RAIZ + path.sep) && alvo !== RAIZ) { res.writeHead(403).end(); return; }
    if (fs.existsSync(alvo) && fs.statSync(alvo).isDirectory()) alvo = path.join(alvo, "index.html");
  }
  if (!fs.existsSync(alvo)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { "Content-Type": TIPOS[path.extname(alvo)] ?? "application/octet-stream", "Cache-Control": "no-cache", "Content-Length": fs.statSync(alvo).size });
  fs.createReadStream(alvo).pipe(res);
}).listen(PORTA, "127.0.0.1", () => console.log(`criaturas: http://127.0.0.1:${PORTA}/labs/criaturas-v01/cena/`));
