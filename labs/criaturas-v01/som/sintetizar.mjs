// Sons das ações novas do laboratório de criaturas, sobre o kit do laboratório de áudio (receitas e motor reaproveitados).
// 1) sintetiza o que falta: impactos de chifres/descarga, gás, língua, tamborilar, rasgar e as vozes de cada espécie
//    (chamado/ameaça/dor) que o kit de áudio ainda não tem;
// 2) converte os eventos de cada clipe lab_* (manifesto da espécie) em marcadores do motor (`MotorAudio`):
//    passo → pé da espécie + camada de solo; contato → impacto da arma (contato: true, só toca com acerto confirmado);
//    golpe_vazio → estalo de mandíbula/pinça fechando no ar (nunca impacto); impacto_recebido → silêncio (quem soa é o
//    contato do atacante: sem duplicar);
// 3) checagens instrumentais por clipe (relatório): contato só em clipe de acerto, nada de impacto em clipe de erro,
//    sem marcador duplicado (mesmo som < 40 ms), tudo dentro de [0, dur).
// Uso: node labs/criaturas-v01/som/sintetizar.mjs [--manifestos=.tmp|assets]
// Saídas: som/kit/** (WAV), som/kit.json (kit do áudio + novos), som/especies/<id>.json, som/RELATORIO.json
import fs from "node:fs";
import path from "node:path";
import { dirLabAssets } from "../ferramentas/pastas.mjs";
import crypto from "node:crypto";
import * as A from "../../audio-criaturas/tools/sintetizar.mjs";

const AQUI = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1"));
const LAB = path.resolve(AQUI, ".."), RAIZ = path.resolve(LAB, "../.."), AUDIO = path.join(RAIZ, "labs/audio-criaturas");
const opc = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => a.slice(2).split("=")));
const inv = JSON.parse(fs.readFileSync(path.join(LAB, "manifest/inventario.json"), "utf8"));
const kitAudio = JSON.parse(fs.readFileSync(path.join(AUDIO, "manifest/kit.json"), "utf8"));
const perfisAudio = JSON.parse(fs.readFileSync(path.join(AUDIO, "manifest/perfis.json"), "utf8")).especies;
const { mix, env, tone, noise, biquad, decay, bell, grains, click, hiss, normalize, wav, rng, seedOf, LEVEL, VOZ } = A;
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

// ---------------------------------------------------------------- receitas novas (originais, mesmas primitivas)
const NOVOS = {
  impacto_chifres: r => mix(0.32, [click(r, 900 + r() * 300, 0.012), 0, 1], [env(tone(0.22, t => 150 - 120 * t), decay(0.05)), 0, 0.8], [env(biquad(noise(0.18, r), "bp", 700, 1.2), decay(0.04)), 0.004, 0.6]),
  impacto_descarga: r => { const parts = []; for (let k = 0; k < 14; k++) parts.push([click(r, 2500 + r() * 5000, 0.003), k * 0.012 + r() * 0.006, 0.6 + r() * 0.4]); return mix(0.3, ...parts, [env(tone(0.25, 120), (t, u) => (1 - u) * (0.6 + 0.4 * Math.sin(t * 2 * Math.PI * 60))), 0, 0.5]); },
  gas: r => mix(0.7, [hiss(0.6, 1800, r, 1.2), 0, 1], [env(biquad(noise(0.25, r), "lp", 500), bell(0.02, 1.5)), 0, 0.6]),
  lingua: r => mix(0.14, [env(biquad(noise(0.05, r), "bp", 2400, 2), bell(0.003, 2)), 0, 1], [env(tone(0.06, t => 900 - 6000 * t), decay(0.015)), 0.01, 0.7]),
  tamborilar: r => { const parts = []; for (let k = 0; k < 6; k++) parts.push([env(tone(0.06, 85 + r() * 15), decay(0.018)), k * 0.07 + r() * 0.01, 0.8 + r() * 0.2]); return mix(0.5, ...parts); },
  rasgar: r => mix(0.3, [env(biquad(noise(0.26, r), "bp", 1100, 0.9), (t, u) => Math.sin(Math.PI * u) * (0.6 + 0.4 * Math.abs(Math.sin(t * 160)))), 0, 1], [grains(0.2, 10, r, 300, 1200, 0.005), 0.02, 0.6]),
};
const GRUPO_NOVO = { impacto_chifres: "impacto", impacto_descarga: "impacto", gas: "impacto", lingua: "impacto", tamborilar: "foley", rasgar: "foley" };
const NIVEL = id => (GRUPO_NOVO[id] === "impacto" ? LEVEL.impacto : LEVEL.foley ?? -28);

// ---------------------------------------------------------------- mapa evento → marcador
const IMPACTO = { mordida: "mordida", bico: "bicada", garra: "garra", patas: "garra", ferrao: "ferrao", pincas: "pinca", pinca: "pinca",
  chifres: "chifres", galhada: "chifres", descarga: "descarga" };
const SOM_DIRETO = { gas: "gas", lingua: "lingua" }; // armas cujo "impacto" é outro som
const estaloNoAr = arma => /mordida|bico|pinca/.test(arma ?? "");
function marcador(ev, ctx) {
  switch (ev.tipo) {
    case "passo": return { som: "passo", ...(ev.forca && ev.forca !== 1 ? { ganho: +Math.min(1.6, Math.max(0.5, ev.forca)).toFixed(2) } : {}) };
    case "contato": {
      const arma = ev.arma ?? "golpe", ritual = { ...(ev.ritual ? { ganho: ev.pulso ? 0.4 : 0.6 } : {}), ...(ev.pulso ? { pulso: true } : {}) };
      if (SOM_DIRETO[arma]) return { som: SOM_DIRETO[arma], contato: true, ...ritual };
      return { som: "impacto", tipo: IMPACTO[arma] ?? "golpe", contato: true, ...ritual };
    }
    case "golpe_vazio": return estaloNoAr(ev.arma) ? { som: "estalo", ganho: 0.7 } : null;
    case "fase_janela": return { som: "sopro", ganho: 0.8 }; // o movimento do golpe soa sempre (acerto e erro)
    case "voz": { const tipo = (ev.som ?? "").split(":")[1] ?? "chamado"; return { som: "voz_" + (tipo === "rugido" ? "ameaca" : tipo) }; }
    case "corpo_chao": return { som: "queda" };
    case "pouso": return { som: "queda", ganho: 0.6 };
    case "impulso": return { som: "passo", ganho: 1.3 };
    case "batida_pe": return { som: "passo", ganho: 1.6 };
    case "frear": case "tropeco": return { som: "cavar", ganho: 0.7 };
    case "raspar": case "cavar": return { som: "cavar" };
    case "lamber_agua": return { som: "beber" };
    case "batida_asa": return { som: "asa" };
    case "arrancar_planta": return { som: "farfalhar" };
    case "rasgar": return { som: "rasgar" };
    case "fungar": return { som: "farejar" };
    case "tamborilar": return { som: "tamborilar" };
    case "finta": return { som: "sopro", ganho: 0.6 };
    case "apertar": return { som: "escamas" };
    case "sacudir": case "exibir": case "sobressalto": return { som: ctx.cobertura };
    default: return null; // fase_*, recuperar, impacto_recebido (o contato do atacante já soa)
  }
}
const PE_ANAT = { quad_casco: "casco", quad_pata: "pata", quad_garra: "garra", bipede_raptor: "garra", bipede_grande: "garra", ave_terrestre: "ave", ave_voadora: "ave", aracnideo8: "quitina", escorpiao8: "quitina", hexapode: "quitina", miriapode: "quitina", octopode_quela: "quitina", serpente: "nenhum", nadador_areia: "nenhum", raia: "nenhum", wyvern: "garra", anfibio_alado: "pata" };
const VOZ_ANAT = { quad_casco: "bovino", quad_pata: "canideo", quad_garra: "reptil_sibilo", bipede_raptor: "raptor", bipede_grande: "rugido_grande", ave_terrestre: "ave_grande", ave_voadora: "ave_grande", aracnideo8: "artropode", escorpiao8: "artropode", hexapode: "artropode", miriapode: "artropode", serpente: "reptil_sibilo", nadador_areia: "baleia_areia", raia: "raia", wyvern: "rugido_grande", anfibio_alado: "fungador", octopode_quela: "artropode" };
const cobertura = an => (/^ave|wyvern/.test(an) ? "penas" : /serpente|quad_garra|bipede|nadador|raia/.test(an) ? "escamas" : /aracn|escorp|hexa|miria|octo/.test(an) ? "seda" : "farfalhar");

// ---------------------------------------------------------------- principal
const OUT = path.join(AQUI, "kit");
fs.rmSync(OUT, { recursive: true, force: true }); // só a pasta gerada por este script
const escrever = (rel, b) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); const w = wav(b); fs.writeFileSync(f, w);
  return { arquivo: "../criaturas-v01/som/kit/" + rel.replaceAll("\\", "/"), bytes: w.length, dur: +(b.length / A.SR).toFixed(3), sha256: sha(w) }; };
const kit = structuredClone(kitAudio);
kit.versao = "kit-audio-criaturas-v01+lab-criaturas-v01"; kit.nota = "arquivos ../criaturas-v01/som/kit/** são do laboratório de criaturas (síntese original, CC0); o resto é o kit do laboratório de áudio";
for (const [id, fn] of Object.entries(NOVOS)) {
  const vs = []; for (let v = 1; v <= 3; v++) vs.push(escrever(`compartilhado/${id}-${v}.wav`, normalize(fn(rng(seedOf(id + v))), NIVEL(id))));
  kit.compartilhado[id] = { grupo: GRUPO_NOVO[id], variantes: vs };
}
// contato de bico: o kit do lab de áudio só tem "bicada" (foley); o impacto usa as mesmas amostras no grupo impacto
kit.compartilhado.impacto_bicada = { grupo: "impacto", variantes: kit.compartilhado.bicada.variantes };
const dirMan = opc.manifestos === "assets" ? id => dirLabAssets(RAIZ, id) : id => path.join(LAB, ".tmp", id);
fs.mkdirSync(path.join(AQUI, "especies"), { recursive: true });
const relatorio = { geradoPor: "labs/criaturas-v01/som/sintetizar.mjs", verificacao: "instrumental (contagem de marcadores, sem escuta)", especies: {}, problemas: [] };
for (const e of inv.especies) {
  const man = path.join(dirMan(e.id), `${e.id}-lab-v01.manifest.json`);
  if (!fs.existsSync(man)) { relatorio.especies[e.id] = { pendente: "sem manifesto lab-v01" }; continue; }
  const M = JSON.parse(fs.readFileSync(man, "utf8")), bio = JSON.parse(fs.readFileSync(path.join(LAB, `biologia/${e.id}.json`), "utf8"));
  const docAudio = fs.existsSync(path.join(AUDIO, `manifest/especies/${e.id}.json`)) ? JSON.parse(fs.readFileSync(path.join(AUDIO, `manifest/especies/${e.id}.json`), "utf8")) : null;
  const an = bio.anatomia, massa = bio.massaKg ?? docAudio?.perfil.massaKg ?? 50;
  const perfil = docAudio?.perfil ?? { massaKg: massa, massaEstimada: !bio.massaKg, anatomia: an, pe: perfisAudio[e.id]?.pe ?? PE_ANAT[an] ?? "pata", voz: perfisAudio[e.id]?.voz ?? VOZ_ANAT[an] ?? "fungador",
    taxa: +Math.min(1.8, Math.max(0.4, (70 / massa) ** (1 / 6))).toFixed(3), ganho: +Math.min(1.2, Math.max(0.35, 0.35 + 0.18 * Math.log10(massa))).toFixed(3), justificativa: "derivado da anatomia e da massa (laboratório de criaturas)" };
  const ctx = { cobertura: cobertura(an) };
  const doc = { id: e.id, nome: bio.nome, origem: "laboratório de criaturas v01", perfil, clipes: { ...(docAudio?.clipes ?? {}) } };
  const vozesUsadas = new Set(), contagem = { clipes: 0, marcadores: 0, contatos: 0 };
  for (const c of M.clipes) {
    const ms = [];
    for (const ev of c.eventos) { const m = marcador(ev, ctx); if (!m) continue; if (ev.t >= c.dur) { relatorio.problemas.push(`${e.id}/${c.nome}: ${ev.tipo} fora do clipe (${ev.t})`); continue; } const t = +Math.max(0, ev.t).toFixed(3); ms.push({ t, ...m }); if (m.som.startsWith("voz_")) vozesUsadas.add(m.som); }
    ms.sort((a, b) => a.t - b.t);
    for (const m of ms) { // todo id que o MotorAudio vai pedir precisa existir no kit (senão ele cala sem avisar)
      const id = m.som === "impacto" ? "impacto_" + m.tipo : m.som;
      if (!/^(passo|passo_agua|voz_)/.test(id) && !kit.compartilhado[id]) relatorio.problemas.push(`${e.id}/${c.nome}: som ${id} não existe no kit`);
    }
    // checagens instrumentais
    const erro = /_erro$/.test(c.nome);
    if (erro && ms.some(m => m.contato)) relatorio.problemas.push(`${e.id}/${c.nome}: impacto em clipe de erro`);
    if (/^lab_atk_/.test(c.nome) && !erro && !ms.some(m => m.contato)) relatorio.problemas.push(`${e.id}/${c.nome}: ataque sem contato`);
    for (let i = 1; i < ms.length; i++) if (ms[i].som === ms[i - 1].som && ms[i].som !== "passo" && ms[i].t - ms[i - 1].t < 0.04) relatorio.problemas.push(`${e.id}/${c.nome}: ${ms[i].som} duplicado em ${ms[i].t}`);
    doc.clipes[c.nome] = { dur: +c.dur.toFixed(3), categoria: c.categoria, classe: "laboratorio", loop: c.loop, marcadores: ms };
    contagem.clipes++; contagem.marcadores += ms.length; contagem.contatos += ms.filter(m => m.contato).length;
  }
  // vozes que faltam no kit de áudio para esta espécie
  const preset = VOZ[perfil.voz] ?? VOZ.fungador, k = Math.min(1.6, Math.max(0.6, Math.pow(preset.m / perfil.massaKg, 0.18)));
  kit.especies[e.id] ??= { voz: perfil.voz, fatorAltura: +k.toFixed(3), sons: {} };
  const novos = [];
  for (const som of [...vozesUsadas].sort()) {
    if (kit.especies[e.id].sons[som]) continue;
    const tipo = som.slice(4), make = preset[tipo] ?? preset.ameaca, vs = [];
    for (let v = 1; v <= (A.VOICE_VARIANTS[som] ?? 2); v++) { const r = rng(seedOf(e.id + som + v)); vs.push(escrever(`especies/${e.id}/${som}-${v}.wav`, normalize(make(k * (0.96 + r() * 0.08), v / 3, r), LEVEL[som]))); }
    kit.especies[e.id].sons[som] = { grupo: som, variantes: vs }; novos.push(som);
  }
  fs.writeFileSync(path.join(AQUI, `especies/${e.id}.json`), JSON.stringify(doc, null, 1) + "\n");
  relatorio.especies[e.id] = { ...contagem, perfil: { pe: perfil.pe, voz: perfil.voz }, vozesNovas: novos };
}
fs.writeFileSync(path.join(AQUI, "kit.json"), JSON.stringify(kit, null, 1) + "\n");
fs.writeFileSync(path.join(AQUI, "RELATORIO.json"), JSON.stringify(relatorio, null, 1) + "\n");
const arq = fs.readdirSync(OUT, { recursive: true }).filter(f => f.endsWith(".wav"));
console.log(`espécies ${Object.values(relatorio.especies).filter(x => !x.pendente).length}, WAV novos ${arq.length}, problemas ${relatorio.problemas.length}`);
if (relatorio.problemas.length) console.log(relatorio.problemas.slice(0, 15));
