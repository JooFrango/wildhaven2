// Decodifica os arquivos de áudio no Chromium (Web Audio, como o Hunter Lab) e devolve JSON com
// duração, taxa, canais, pico e RMS de cada um. Uso: node validar_navegador.cjs a.wav b.ogg
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const resultados = [];
  for (const arquivo of process.argv.slice(2)) {
    const b64 = readFileSync(arquivo).toString('base64');
    const r = await page.evaluate(async (b64) => {
      const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const ctx = new OfflineAudioContext(1, 48000, 48000);
      try {
        const buf = await ctx.decodeAudioData(bin.buffer);
        const ch = buf.getChannelData(0);
        let soma = 0, pico = 0;
        for (const v of ch) { soma += v * v; pico = Math.max(pico, Math.abs(v)); }
        return { ok: true, duracao_s: buf.duration, taxa_hz: buf.sampleRate, canais: buf.numberOfChannels,
          amostras: buf.length, pico_dbfs: 20 * Math.log10(pico), rms_dbfs: 10 * Math.log10(soma / ch.length) };
      } catch (e) {
        return { ok: false, erro: String(e) };
      }
    }, b64);
    resultados.push({ arquivo: path.basename(arquivo), ...r });
  }
  console.log(JSON.stringify({ navegador: `chromium ${browser.version()}`, resultados }));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
