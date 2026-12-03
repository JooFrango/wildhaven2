// Uso: node shot.cjs <pagina.html?query> <saida.png> [largura] [altura]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const root = __dirname;
const types = { ".html": "text/html", ".js": "text/javascript", ".glb": "model/gltf-binary", ".png": "image/png", ".json": "application/json" };
const srv = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});
srv.listen(0, async () => {
  const port = srv.address().port;
  const [page0, out, w, h] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width: +(w || 1800), height: +(h || 700) } });
  page.on("console", m => console.log("[page]", m.text()));
  page.on("pageerror", e => console.log("[erro]", e.message));
  await page.goto(`http://127.0.0.1:${port}/${page0}`);
  await page.waitForFunction("window.__done === true", null, { timeout: 120000 });
  const info = await page.evaluate("window.__out");
  if (info) console.log(JSON.stringify(info));
  const canvas = await page.$("canvas");
  await canvas.screenshot({ path: out });
  await browser.close(); srv.close();
});
