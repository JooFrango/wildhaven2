// Motor de áudio do laboratório: WebAudio espacial, buffers carregados por espécie sob demanda (contagem de
// referências), limite de vozes simultâneas e variação de amostra/altura. Só cosmético: nada aqui conversa com IA.

const MAX_VOZES = 24, MAX_POR_ESPECIE = 8, MAX_PASSOS_POR_ESPECIE = 4;

export class MotorAudio {
  constructor(kit, base = "./") {
    this.kit = kit; this.base = base;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
    this.gravacao = this.ctx.createMediaStreamDestination(); this.master.connect(this.gravacao);
    this.buffers = new Map();   // arquivo → Promise<AudioBuffer>
    this.refs = new Map();      // espécie → contagem de instâncias que a usam
    this.vozes = [];            // {fonte, ganho, especie, grupo, prioridade, dono}
    this.ultimo = new Map();    // som → última variante (não repete a mesma em seguida)
    this.log = [];              // eventos tocados (para conferência e testes)
    this.stats = { tocados: 0, cortadosDistancia: 0, cortadosLimite: 0, buffersCarregados: 0, buffersLiberados: 0 };
  }
  set volume(v) { this.master.gain.value = v; }
  get volume() { return this.master.gain.value; }

  /** Arquivos usados por uma espécie (vozes próprias + compartilhados que os marcadores dela pedem). */
  arquivosDa(doc) {
    const out = new Set();
    for (const s of Object.values(this.kit.especies[doc.id]?.sons ?? {})) for (const v of s.variantes) out.add(v.arquivo);
    const pedidos = new Set();
    for (const c of Object.values(doc.clipes)) for (const m of c.marcadores) if (!m.som.startsWith("voz_")) for (const id of this.ids(doc, m, true)) pedidos.add(id);
    for (const id of pedidos) for (const v of this.kit.compartilhado[id]?.variantes ?? []) out.add(v.arquivo);
    return [...out];
  }
  /** Ids de som do kit para um marcador (passo vira pé da espécie + camada de solo). */
  ids(doc, m, todosSolos = false, solo = "terra") {
    if (m.som === "passo") return ["passo_" + doc.perfil.pe, ...(todosSolos ? ["solo_terra", "solo_areia", "solo_vegetacao", "solo_agua"] : ["solo_" + solo])];
    if (m.som === "passo_agua") return ["passo_" + (doc.perfil.pe === "nenhum" ? "pata" : doc.perfil.pe), "solo_agua"];
    if (m.som === "impacto") return ["impacto_" + m.tipo];
    return [m.som];
  }

  /** Carga por proximidade: a primeira instância por perto carrega a espécie; a última a sair libera. */
  async reter(doc) {
    const n = (this.refs.get(doc.id) ?? 0) + 1; this.refs.set(doc.id, n);
    if (n === 1) await Promise.all(this.arquivosDa(doc).map(a => this.buffer(a)));
  }
  liberar(doc) {
    const n = (this.refs.get(doc.id) ?? 1) - 1;
    if (n > 0) { this.refs.set(doc.id, n); return; }
    this.refs.delete(doc.id);
    for (const v of this.vozes.filter(v => v.especie === doc.id)) this.parar(v);
    const emUso = new Set(); for (const id of this.refs.keys()) { const d = this.docs?.get(id); if (d) this.arquivosDa(d).forEach(a => emUso.add(a)); }
    for (const a of this.arquivosDa(doc)) if (!emUso.has(a) && this.buffers.delete(a)) this.stats.buffersLiberados++;
  }
  buffer(arquivo) {
    if (!this.buffers.has(arquivo)) {
      this.buffers.set(arquivo, fetch(this.base + arquivo).then(r => { if (!r.ok) throw new Error(arquivo + " " + r.status); return r.arrayBuffer(); }).then(b => this.ctx.decodeAudioData(b)).then(b => { this.stats.buffersCarregados++; return b; }));
    }
    return this.buffers.get(arquivo);
  }
  carregados() { return this.buffers.size; }

  /**
   * Toca um marcador na posição dada. contato: só toca se `acerto` for verdadeiro (o jogo confirmaria o acerto).
   * pos/ouvinte em metros; volta o que tocou (para o log da linha do tempo).
   */
  tocar(doc, m, { pos, ouvinte, acerto = true, solo = "terra", dono = null }) {
    if (m.contato && !acerto) { this.log.push({ t: this.ctx.currentTime, especie: doc.id, som: m.som, ids: [], contato: true, erro: true }); return []; } // golpe errou: só o movimento soa
    const tocou = [];
    const ids = this.ids(doc, m, false, solo);
    ids.forEach((id, camada) => {
      const esp = id.startsWith("voz_");
      const som = esp ? this.kit.especies[doc.id]?.sons[id] : this.kit.compartilhado[id];
      if (!som) return;
      const grupo = som.grupo, [ref, max] = this.kit.distancias[grupo] ?? [2, 30];
      const escala = grupo === "passo" || grupo === "solo" || grupo === "queda" || grupo === "impacto" ? doc.perfil.ganho / 0.68 : 1; // bicho pesado se ouve de mais longe
      const d = Math.hypot(pos.x - ouvinte.x, pos.y - ouvinte.y, pos.z - ouvinte.z);
      if (d > max * escala) { this.stats.cortadosDistancia++; return; }
      const ganho = (m.ganho ?? 1) * (camada ? 0.55 * doc.perfil.ganho : doc.perfil.ganho);
      const prioridade = ganho * ref * escala / Math.max(ref, d);
      if (!this.vaga(doc.id, grupo, prioridade)) { this.stats.cortadosLimite++; return; }
      const vs = som.variantes; let i = Math.floor(Math.random() * vs.length);
      if (vs.length > 1 && i === this.ultimo.get(id)) i = (i + 1) % vs.length;
      this.ultimo.set(id, i);
      const arquivo = vs[i].arquivo;
      const p = this.buffers.get(arquivo); if (!p) return; // espécie não retida: nada toca (carga por proximidade)
      p.then(buf => {
        const fonte = this.ctx.createBufferSource(); fonte.buffer = buf;
        // compartilhado ganha altura pela massa; voz já vem na altura da espécie
        fonte.playbackRate.value = (esp ? 1 : doc.perfil.taxa) * (0.96 + Math.random() * 0.08);
        const g = this.ctx.createGain(); g.gain.value = ganho;
        const pan = this.ctx.createPanner(); pan.panningModel = "equalpower"; pan.distanceModel = "inverse";
        pan.refDistance = ref * escala; pan.maxDistance = max * escala; pan.rolloffFactor = 1;
        pan.positionX.value = pos.x; pan.positionY.value = pos.y; pan.positionZ.value = pos.z;
        fonte.connect(g).connect(pan).connect(this.master);
        const v = { fonte, ganho: g, especie: doc.id, grupo, prioridade, dono };
        this.vozes.push(v); fonte.onended = () => { this.vozes = this.vozes.filter(x => x !== v); };
        fonte.start();
      }).catch(() => {});
      this.stats.tocados++;
      tocou.push(id);
    });
    this.log.push({ t: this.ctx.currentTime, especie: doc.id, som: m.som, ids: tocou, contato: !!m.contato });
    if (this.log.length > 400) this.log.shift();
    return tocou;
  }
  /** Limite de vozes: se cheio, rouba a voz de menor prioridade se a nova for mais importante. */
  vaga(especie, grupo, prioridade) {
    const daEsp = this.vozes.filter(v => v.especie === especie);
    const cheio = grupo === "passo" && daEsp.filter(v => v.grupo === "passo").length >= MAX_PASSOS_POR_ESPECIE ? daEsp.filter(v => v.grupo === "passo")
      : daEsp.length >= MAX_POR_ESPECIE ? daEsp : this.vozes.length >= MAX_VOZES ? this.vozes : null;
    if (!cheio) return true;
    const pior = cheio.reduce((a, b) => (a.prioridade <= b.prioridade ? a : b));
    if (pior.prioridade >= prioridade) return false;
    this.parar(pior); return true;
  }
  parar(v) { try { v.fonte.stop(); } catch {} this.vozes = this.vozes.filter(x => x !== v); }
  pararDono(dono) { for (const v of this.vozes.filter(v => v.dono === dono)) this.parar(v); }
  ouvinte(pos, frente, cima) {
    const L = this.ctx.listener, t = this.ctx.currentTime;
    L.positionX.setValueAtTime(pos.x, t); L.positionY.setValueAtTime(pos.y, t); L.positionZ.setValueAtTime(pos.z, t);
    L.forwardX.setValueAtTime(frente.x, t); L.forwardY.setValueAtTime(frente.y, t); L.forwardZ.setValueAtTime(frente.z, t);
    L.upX.setValueAtTime(cima.x, t); L.upY.setValueAtTime(cima.y, t); L.upZ.setValueAtTime(cima.z, t);
  }
}
