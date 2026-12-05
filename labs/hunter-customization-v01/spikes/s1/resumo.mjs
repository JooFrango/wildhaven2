// Resume spikes/s1/medidas.json no relatório técnico do S1 (relatorios/tecnico/S1-ossos-auxiliares.json).
// Uso: node spikes/s1/resumo.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const LAB = fileURLToPath(new URL('../../', import.meta.url));
const M = JSON.parse(readFileSync(LAB + 'spikes/s1/medidas.json', 'utf8'));
const GATES = ['ombro', 'dobraCotovelo', 'antebracoPertoCotovelo', 'joelho'];
const r3 = (x) => +x.toFixed(3);
function linha(c) {
  const j = (id, k) => Math.min(...c.juntas.filter((x) => x.id === id).map((x) => x[k]));
  const fr = (id) => Math.max(...c.juntas.filter((x) => x.id === id).map((x) => x.fracaoAbaixo));
  const o = {};
  for (const id of [...GATES, 'punho', 'quadril']) {
    const lim = c.juntas.find((x) => x.id === id).limiar;
    o[id] = { min: r3(j(id, 'min')), p01: r3(j(id, 'p01')), p05: r3(j(id, 'p05')), limiar: lim,
      ...(lim === null ? {} : { fracaoQuadrosAbaixo: fr(id), passaMin: j(id, 'min') >= lim, passaP01: j(id, 'p01') >= lim }) };
  }
  const T = Object.values(c.torcaoSuperficie);
  o.torcaoSuperficieGraus = { max: Math.max(...T.map((t) => t.maxGraus)), p99: Math.max(...T.map((t) => t.p99)), p95: Math.max(...T.map((t) => t.p95)),
    fracaoQuadrosAcima15: Math.max(...T.map((t) => t.fracaoAcima)), limiar: 15 };
  return o;
}
const metricas = Object.fromEntries(Object.entries(M.variantes).map(([v, cs]) => [v, Object.fromEntries(Object.entries(cs).map(([cn, c]) => [cn, linha(c)]))]));
const pe = Object.fromEntries(Object.entries(M.variantes.base).map(([cn, c]) => [cn, { maxExtraCm: Math.max(...Object.values(c.peEscorregamentoExtraCm)), porClipe: c.peEscorregamentoExtraCm }]));

const rel = {
  agente: 'S1',
  data: '2026-12-05',
  objetivo: 'Decidir com medida se a Base Paramétrica precisa de ossos auxiliares além dos 19 do V05.',
  decisao: {
    recomendada: 'manter 19 ossos e os pesos atuais',
    resumo: 'Nenhuma variante com até 4 auxiliares faz passar um portão que os pesos sozinhos não façam passar, e torção e ombro continuam reprovados em todas. O V05 aprovado reprova os mesmos portões com a mesma régua. O ganho real dos auxiliares (torção do antebraço) não paga a mudança de contrato e de pipeline nesta rodada.',
    opcaoProntaSeArtePedir: '2 auxiliares LeftForeArmTwist/RightForeArmTwist (alfa 0,75) + pesos axiais (variante axialTorcao2): 21 ossos, torção p99 cai de 41–64° para 25–29° e o anel do antebraço passa a 0,93 (p01).',
    naoAdotar: ['suavização laplaciana dos pesos (piora antebraço e torção)', 'pesos axiais sozinhos (ganham volume, mas concentram a torção no laço do cotovelo: quadros com torção > 15° sobem de 10–20% para 16–28%)'],
    recomendacaoAoDiretor: 'Os portões de deformação vêm de um teste sintético da Rig v13 (pronação controlada). Sobre os 83 clipes reais nem o V05 os cumpre. Sugere-se recalibrar o portão técnico como não-regressão contra o V05 no p01, mantendo os limiares atuais como meta da Rig v13.',
  },
  metodo: {
    runtime: 'Mesma matemática do montador (src/montagem/nucleo.js): bakeMorphs + adaptarEsqueleto (deltas de juntas) + rebind; LBS de 4 influências; clipes do V05 filtrados como no runtime (só .quaternion e Hips.position × k; escala e posições dos outros ossos descartadas).',
    quadros: `${M.quadros} quadros (todos os 83 clipes amostrados a ${M.fps} fps, interpolação LINEAR = slerp, STEP respeitado)`,
    corpos: 'atletico_m {}, pesado_m {corpo_m_pesado:1}, magro_f {corpo_sexo_feminino:1, corpo_f_magro:1}, pesado_f {corpo_sexo_feminino:1, corpo_f_pesado:1}; v05_referencia = malha e pesos do próprio V05 (calibração).',
    razaoVolume: 'Para cada junta e lado: anel = posições de repouso únicas (costuras de UV contam uma vez) com coordenada axial s ao longo do osso filho C dentro da faixa, peso P + C >= 0,5, lado certo. Razão = média da distância dos vértices posados à polilinha posada (cabeça de P -> cabeça de C -> fim de C; ou ao segmento de C no antebraço) ÷ a mesma média no repouso. Faixas (m): ombro [-0,03; 0,04] em Arm; dobra do cotovelo [-0,04; 0,04] em ForeArm; antebraço perto do cotovelo [0,03; 0,09] em ForeArm (segmento); punho [-0,03; 0,03] em Hand; joelho [-0,06; 0,06] em Leg; quadril [-0,06; 0,04] em UpLeg.',
    estatisticas: 'min (pior quadro, o portão literal), p01 e p05 sobre todos os quadros; fracaoQuadrosAbaixo = parcela de quadros abaixo do limiar. Pior lado vale.',
    torcao: 'Torção da superfície no anel do antebraço perto do cotovelo, em relação ao braço: θ_ForeArm (swing-twist em Y do delta local q_bind⁻¹·q_pose) + média circular da variação do ângulo dos vértices em torno do eixo Y do antebraço, no referencial do antebraço, pose contra repouso.',
    pe: 'Escorregamento extra do pé: nos 9 clipes de locomoção, janelas de contato do esqueleto do V05 (pé até 2 cm acima do mínimo); deslocamento horizontal do pé desde o início da janela no Hunter menos o do V05; maior módulo por clipe.',
    auxiliares: {
      meia: 'XMeia (ElbowHelper/KneeHelper): filho de P, bind = bind de C; rotação local = slerp(r_bind_C, r_pose_C, 0,5). Pesos: 2·min(wP, wC) vai para o auxiliar, o excedente fica no osso dominante.',
      torcao: 'XTwist (ForeArmTwist/ArmTwist): filho de C na cabeça de C, bind = bind de C; rotação local = Ry(−alfa·θ), θ = 2·atan2(d.y, d.w) com d = q_bind_C⁻¹·q_pose_C. Pesos: o auxiliar recebe (1 − u) do peso de C, u = s / comprimento de C.',
      pesosAxiais: 'Sem ossos novos: na junta P/C a partição C/(P+C) vira smoothstep(−h, h, s) ao longo de C (h = 3 cm no cotovelo, 4 cm no joelho), mantendo P + C.',
      formulaRuntime: 'Por Hunter e quadro, depois do mixer: twist: θ = 2·atan2(qd.y, qd.w), qd = conj(q_bind)·q_local(ForeArm); aux.quaternion = (0, sin(−alfa·θ/2), 0, cos(−alfa·θ/2)). meia: aux.quaternion = slerp(q_bind_C, q_local_C, 0,5) e aux.position = position de C. Nenhum canal novo nos clipes.',
    },
    aproximacoes: [
      'Malha low-poly: cada anel tem só 5 a 23 posições únicas, e os laços de corte de regioes.json são serrilhados, por isso o anel é uma faixa axial. A razão é uma aproximação de raio médio, não área de seção.',
      'A distância à polilinha penaliza dobras acima de ~140° (hunter_run dobra o cotovelo a 156–161°), onde nenhuma pele LBS preserva o raio. Por isso o p01 e a fração de quadros acompanham o mínimo.',
      'Os auxiliares foram prototipados só na matemática (Node), sem GLB com ossos novos. As lâminas usam as posições dessa matemática, exportadas para GLB e reimportadas no Blender.',
      'O custo em ms foi medido com o código do spike, que aloca matrizes (Node, máquina compartilhada).',
    ],
  },
  metricas,
  escorregamentoPeExtraCm: { limiar: 3, porCorpo: pe, nota: 'Independe dos auxiliares (eles não mexem nas juntas).' },
  custo: {
    ossos: { atual: 19, opcaoForeArmTwist: 21, opcao4: 23, tetoOrcamento: 29 },
    msDriversMedido: 'Spike (alocando Float64Array): 14–16 µs por Hunter e quadro com 2 auxiliares, 25–28 µs com 4. 16 Hunters: 0,22–0,45 ms por quadro.',
    msDriversEstimadoThree: 'Estimativa sem medida: < 5 µs por Hunter com Quaternion do three.js sem alocação.',
    pipeline: 'Contrato v1.1 (skin com 21–23 juntas e IBMs novas), ESQUELETO e lerGlb do núcleo (hoje rejeitam osso fora do contrato), adaptarEsqueleto/rebind, montador (Bones e drivers), base e LOD1/LOD2 reexportados, pesos de todas as peças retransferidos e portão técnico atualizado. transferir.py herda os grupos da base sem mudança de código.',
  },
  riscos: [
    'Manter 19 ossos mantém o “papel de bala” no antebraço: torção p99 de 41–64° e 10–20% dos quadros acima de 15°, igual ao V05.',
    'Ombro reprova em tudo (min 0,57–0,63, p01 0,60–0,66; V05 0,59/0,63). Nenhum dos auxiliares do plano resolve: precisaria de corretivo de deltoide/clavícula ou de pesos e topologia do ombro.',
    'A base fica um pouco abaixo do V05 no ombro (p01 0,61 contra 0,63 no Atlético M) e no anel do antebraço (p01 0,63 contra 0,67 no Atlético M e no Pesado F).',
    'Escorregamento extra do pé abaixo de 1 cm em todos os corpos; os clipes são no lugar, então a medida é relativa ao V05.',
  ],
  arquivos: {
    medida: 'spikes/s1/medir.mjs',
    dados: 'spikes/s1/medidas.json',
    poses: 'spikes/s1/poses.mjs',
    laminasScript: 'spikes/s1/laminas.py',
    laminas: ['renders/spikes/s1/s1_torcao_antebraco_d_pesado_f.png', 'renders/spikes/s1/s1_dobra_cotovelo_e_pesado_f.png',
      'renders/spikes/s1/s1_ombro_d_pesado_f.png', 'renders/spikes/s1/s1_joelho_pesado_f.png'],
    leitura: 'spikes/s1/README.md',
  },
};
writeFileSync(LAB + 'relatorios/tecnico/S1-ossos-auxiliares.json', JSON.stringify(rel, null, 2));
for (const [v, cs] of Object.entries(metricas)) for (const [cn, o] of Object.entries(cs))
  console.log(v.padEnd(20), cn.padEnd(15), GATES.map((g) => `${g.slice(0, 8)} ${o[g].min}/${o[g].p01}/${(100 * o[g].fracaoQuadrosAbaixo).toFixed(1)}%`).join('  '),
    `torc ${o.torcaoSuperficieGraus.max}/${o.torcaoSuperficieGraus.p99}/${(100 * o.torcaoSuperficieGraus.fracaoQuadrosAcima15).toFixed(1)}%`);
console.log('pé', JSON.stringify(Object.fromEntries(Object.entries(pe).map(([k, v]) => [k, v.maxExtraCm]))));
