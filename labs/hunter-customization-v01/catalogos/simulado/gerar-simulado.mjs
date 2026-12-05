// Gera o catálogo simulado (ids provisórios) no formato de contratos/catalogo.schema.json.
// Determinístico: rodar de novo produz os mesmos bytes. Uso: node catalogos/simulado/gerar-simulado.mjs
import { writeFileSync, readFileSync } from 'node:fs';
import { fluxo } from '../../src/core/hash.js';

const DIR = new URL('./', import.meta.url);
const VERSAO = '1.0.0';
const morphs = JSON.parse(readFileSync(new URL('../../contratos/morphs.json', import.meta.url), 'utf8'));
const r2 = (x) => Math.round(x * 100) / 100;
const TEX = ['liso', 'ondulado', 'cacheado', 'crespo'];

const arquivos = {};
const categoria = (nome, itens) => { arquivos[nome] = { categoria: nome, versao: VERSAO, itens }; };

// ---- rostos: 20 M + 20 F, pesos de morph de rosto (soma dos quadrados <= 1,5). M01 = rosto do V05 (neutro).
const rostos = [];
for (const s of ['m', 'f']) for (let i = 1; i <= 20; i++) {
  const id = `${s}${String(i).padStart(2, '0')}`;
  const pesosMorph = {};
  if (id !== 'm01') {
    const g = fluxo('simulado', `rosto/${id}`, '1');
    const nomes = morphs.rosto.slice();
    for (let k = 0; k < 6; k++) {
      const m = nomes.splice(g.int(nomes.length), 1)[0];
      pesosMorph[m] = r2(g.u() - 0.5);
    }
  }
  rostos.push({ id, nome: id.toUpperCase(), peso: 1, sexo: s, tags: ['rosto'], pesosMorph });
}
categoria('rostos', rostos);

// ---- penteados: 16 M, 16 F, 8 unissex; texturas compatíveis
const P = (id, sexo, texturas, tags = []) => ({ id: `cab_${id}_v01`, nome: id.replace(/_/g, ' '), peso: 1, sexo, texturas, tags: ['cabelo', ...tags] });
categoria('penteados', [
  P('u_raspado', 'u', TEX, ['raspado']), P('u_curto_simples', 'u', TEX), P('u_rabo_baixo', 'u', ['liso', 'ondulado', 'cacheado']),
  P('u_coque_alto', 'u', TEX), P('u_trancas_raiz', 'u', ['cacheado', 'crespo']), P('u_dreads_medios', 'u', ['ondulado', 'cacheado', 'crespo']),
  P('u_meio_preso', 'u', ['liso', 'ondulado', 'cacheado']), P('u_black_power', 'u', ['crespo', 'cacheado']),
  P('m_militar', 'm', TEX), P('m_topete', 'm', ['liso', 'ondulado']), P('m_lateral_raspada', 'm', TEX), P('m_ondas_curtas', 'm', ['ondulado', 'cacheado']),
  P('m_cachos_curtos', 'm', ['cacheado', 'crespo']), P('m_crespo_baixo', 'm', ['crespo']), P('m_longo_solto', 'm', ['liso', 'ondulado']),
  P('m_rabo_guerreiro', 'm', ['liso', 'ondulado', 'cacheado']), P('m_moicano_curto', 'm', TEX), P('m_calvicie_coroa', 'm', TEX, ['calvicie']),
  P('m_entradas', 'm', TEX, ['calvicie']), P('m_franja_reta', 'm', ['liso']), P('m_trancas_nagou', 'm', ['cacheado', 'crespo']),
  P('m_cachos_medios', 'm', ['cacheado']), P('m_desgrenhado', 'm', ['liso', 'ondulado', 'cacheado']), P('m_nos_bantu', 'm', ['crespo']),
  P('f_longo_liso', 'f', ['liso']), P('f_longo_ondulado', 'f', ['ondulado']), P('f_trancas_longas', 'f', ['ondulado', 'cacheado', 'crespo']),
  P('f_coque_baixo', 'f', TEX), P('f_curto_pixie', 'f', TEX), P('f_rabo_alto', 'f', ['liso', 'ondulado', 'cacheado']),
  P('f_cachos_volumosos', 'f', ['cacheado']), P('f_crespo_volume', 'f', ['crespo']), P('f_trancas_coroa', 'f', TEX),
  P('f_chanel', 'f', ['liso', 'ondulado']), P('f_lateral_trancada', 'f', TEX), P('f_dois_coques', 'f', TEX),
  P('f_ondas_soltas', 'f', ['ondulado', 'cacheado']), P('f_nos_bantu', 'f', ['crespo', 'cacheado']), P('f_franja_longa', 'f', ['liso', 'ondulado']),
  P('f_trancas_finas', 'f', ['cacheado', 'crespo']),
]);

// ---- barbas (só masculino)
categoria('barbas', ['cavanhaque', 'bigode_simples', 'bigode_grosso', 'bigode_ferradura', 'curta', 'cheia_media', 'longa', 'bifurcada',
  'trancada', 'costeletas_largas', 'queixo', 'lenhador', 'van_dyke', 'curta_bigode_separado', 'longa_aneis']
  .map((n) => ({ id: `bar_${n}_v01`, nome: n.replace(/_/g, ' '), peso: 1, sexo: 'm', tags: ['barba'] })));

// ---- sobrancelhas
categoria('sobrancelhas', ['arco_suave', 'reta', 'grossa', 'fina', 'arqueada', 'angulada', 'espessa_natural', 'rala', 'falhada', 'unida']
  .map((n) => ({ id: `sob_${n}_v01`, nome: n.replace(/_/g, ' '), peso: n === 'falhada' || n === 'unida' ? 0.5 : 1, sexo: 'u', tags: ['sobrancelha'] })));

// ---- roupas: 10 por slot, com tags, conflitos e multiplicadores por arquétipo
const R = (slot, camada, canais) => (id, tags = [], extra = {}) => ({
  id: `${id}_v01`, nome: id.replace(/_/g, ' '), peso: 1, sexo: 'u', slot, camada, canaisCor: canais, tags, conflitos: [], ...extra,
});
const cam = R('camisa', 1, ['A', 'B', 'C']), cal = R('calca', 1, ['A', 'B', 'C']), bot = R('botas', 2, ['A', 'B']), luv = R('luvas', 1, ['A', 'B']);
categoria('camisas', [
  cam('cam_tunica_linho', ['linho', 'leve']), cam('cam_manga_longa_la', ['la', 'quente', 'manga_longa']),
  cam('cam_bata_cordao', ['linho', 'leve']), cam('cam_regata_couro', ['couro', 'sem_manga'], { arquetipos: { montanhes: 0.3 } }),
  cam('cam_gibao_leve', ['acolchoado', 'manga_longa'], { arquetipos: { veterano: 2 } }), cam('cam_couro_laco', ['couro', 'manga_longa']),
  cam('cam_pelagem_curta', ['pelagem', 'quente'], { arquetipos: { montanhes: 2.5, nomade_deserto: 0.2 } }),
  cam('cam_tunica_longa', ['linho', 'longa'], { arquetipos: { nomade_deserto: 2 } }), cam('cam_mangas_enroladas', ['algodao', 'manga_curta']),
  cam('cam_canhamo', ['canhamo'], { arquetipos: { ribeirinho: 1.8 } }),
]);
categoria('calcas', [
  cal('cal_linho_larga', ['linho', 'larga', 'leve']), cal('cal_couro_justa', ['couro', 'justa']), cal('cal_bombacha', ['larga'], { arquetipos: { nomade_deserto: 2 } }),
  cal('cal_remendos', ['remendo'], { arquetipos: { veterano: 2 } }), cal('cal_la_grossa', ['la', 'quente']), cal('cal_curta_expedicao', ['curta', 'leve'], { conflitos: ['cano_alto'] }),
  cal('cal_perneiras_enroladas', ['perneira'], { conflitos: ['perneira'] }), cal('cal_pele', ['pelagem', 'quente']),
  cal('cal_trabalho_bolsos', ['algodao']), cal('cal_canhamo_reforcada', ['canhamo'], { arquetipos: { ribeirinho: 1.8 } }),
]);
categoria('botas', [
  bot('bot_couro_alta', ['couro', 'cano_alto']), bot('bot_cano_curto', ['couro']), bot('bot_sandalia_tiras', ['sandalia', 'leve'], { arquetipos: { montanhes: 0.2 } }),
  bot('bot_mocassim', ['leve']), bot('bot_pele', ['pelagem', 'quente', 'cano_alto']), bot('bot_perneira', ['perneira', 'cano_alto'], { conflitos: ['perneira'] }),
  bot('bot_montaria', ['couro', 'cano_alto', 'montaria']), bot('bot_couro_cru', ['couro']), bot('bot_deserto_faixa', ['leve', 'deserto'], { arquetipos: { nomade_deserto: 2.5 } }),
  bot('bot_cravos', ['montanha'], { arquetipos: { montanhes: 2 } }),
]);
categoria('luvas', [
  luv('luv_couro_curta', ['couro']), luv('luv_sem_dedos', ['leve']), luv('luv_arqueiro', ['couro'], { arquetipos: { rastreador: 2 } }),
  luv('luv_manopla_couro', ['couro', 'manopla'], { arquetipos: { veterano: 2 } }), luv('luv_faixas', ['leve']), luv('luv_pele', ['pelagem', 'quente']),
  luv('luv_trabalho', ['algodao']), luv('luv_bracadeira', ['couro', 'bracadeira']), luv('luv_punho_dobrado', ['couro']), luv('luv_mitene_la', ['la', 'quente']),
]);

// ---- pele (16 tons; escuridao 0..1), olhos (12; pigmento 0..1), tinturas (28, OKLCH)
categoria('peles', Array.from({ length: 16 }, (_, i) => ({
  id: `pele_${String(i + 1).padStart(2, '0')}`, nome: `tom ${i + 1}`, peso: 1, tags: ['pele'],
  escuridao: r2(i / 15), oklch: [r2(0.92 - 0.04 * i), r2(0.04 + 0.002 * i), 55 + i],
})));
categoria('olhos', [
  ['azul_claro', 0.0], ['azul', 0.08], ['cinza', 0.1], ['azul_acinzentado', 0.15], ['verde', 0.3], ['verde_acinzentado', 0.3],
  ['avela', 0.5], ['ambar', 0.55], ['mel', 0.6], ['castanho_claro', 0.7], ['castanho', 0.85], ['castanho_escuro', 1.0],
].map(([n, p]) => ({ id: `olho_${n}`, nome: n.replace(/_/g, ' '), peso: 1, tags: ['olho'], pigmento: p })));
categoria('tinturas', [
  ['linho_cru', 0.86, 0.03, 85, 'claro neutro'], ['cinza_lenha', 0.62, 0.01, 250, 'neutro'], ['carvao', 0.30, 0.01, 260, 'escuro neutro'],
  ['nogueira', 0.40, 0.05, 60, 'escuro terroso'], ['casca_carvalho', 0.50, 0.06, 65, 'terroso'], ['ocre', 0.68, 0.10, 80, 'terroso amarelo'],
  ['curcuma', 0.78, 0.14, 90, 'amarelo'], ['urucum', 0.62, 0.15, 45, 'vermelho'], ['garanca', 0.50, 0.14, 25, 'vermelho'],
  ['ferrugem', 0.52, 0.11, 45, 'vermelho terroso'], ['indigo', 0.38, 0.09, 265, 'azul escuro'], ['indigo_claro', 0.62, 0.07, 250, 'azul'],
  ['pastel_azul', 0.74, 0.05, 240, 'azul claro'], ['musgo', 0.50, 0.07, 125, 'verde'], ['liquen', 0.70, 0.05, 120, 'verde claro'],
  ['folha_escura', 0.36, 0.05, 140, 'verde escuro'], ['argila', 0.64, 0.07, 55, 'terroso'], ['areia', 0.80, 0.04, 80, 'claro terroso'],
  ['couro_natural', 0.58, 0.07, 60, 'terroso'], ['castanha', 0.44, 0.06, 50, 'terroso escuro'], ['amora', 0.40, 0.08, 340, 'vermelho escuro'],
  ['vinho', 0.36, 0.09, 15, 'vermelho escuro'], ['salvia', 0.66, 0.04, 145, 'verde'], ['ardosia', 0.48, 0.02, 240, 'neutro escuro'],
  ['osso', 0.90, 0.02, 90, 'claro neutro'], ['mel', 0.72, 0.09, 75, 'amarelo'], ['cobre_vegetal', 0.56, 0.12, 50, 'vermelho'],
  ['anil_profundo', 0.30, 0.08, 270, 'azul escuro'],
].map(([n, L, C, h, tags]) => ({ id: `tin_${n}`, nome: n.replace(/_/g, ' '), peso: 1, tags: tags.split(' '), oklch: [L, C, h] })));

// ---- marcas: naturais (sem zona na identidade), cicatrizes, tatuagens e pinturas (com zonas)
const M = (pref, tag) => (n, zonas, extra = {}) => ({ id: `${pref}_${n}`, nome: n.replace(/_/g, ' '), peso: 1, tags: [tag], zonas, ...extra });
const nat = (n, tag) => ({ id: n, nome: n.replace(/_/g, ' '), peso: 1, tags: [tag] });
categoria('marcas_naturais', [
  ...[1, 2, 3, 4].map((i) => nat(`sardas_0${i}`, 'sardas')), ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => nat(`pinta_0${i}`, 'pinta')),
  ...[1, 2, 3, 4].map((i) => nat(`mancha_nascenca_0${i}`, 'mancha_nascenca')), ...[1, 2, 3].map((i) => nat(`vitiligo_0${i}`, 'vitiligo')),
  ...[1, 2, 3].map((i) => ({ ...nat(`idade_0${i}`, 'idade'), peso: 0 })), // escolhidas pela idade, não por sorteio
]);
const cic = M('cic', 'cicatriz');
const BR = ['braco_e', 'braco_d', 'antebraco_e', 'antebraco_d'];
categoria('cicatrizes', [
  cic('corte_sobrancelha', ['testa']), cic('garra_bochecha', ['bochecha_e', 'bochecha_d']), cic('corte_labio', ['rosto']),
  cic('queimadura_rosto', ['bochecha_e', 'bochecha_d']), cic('raspao_testa', ['testa']), cic('perfuracao_queixo', ['rosto']),
  cic('corte_pescoco', ['pescoco']), cic('garra_peito', ['peito']), cic('sutura_peito', ['peito']), cic('mordida_ombro', ['peito']),
  cic('garra_costas', ['costas']), cic('corte_costas', ['costas']), cic('queimadura_costas', ['costas']),
  cic('mordida_braco', BR), cic('corte_antebraco', ['antebraco_e', 'antebraco_d']), cic('sutura_braco', BR),
  cic('corte_mao', ['mao_e', 'mao_d']), cic('queimadura_mao', ['mao_e', 'mao_d']),
  cic('garra_coxa', ['coxa_e', 'coxa_d']), cic('mordida_canela', ['canela_e', 'canela_d']),
]);
const tat = M('tat', 'tatuagem');
categoria('tatuagens', [
  tat('folha_samambaia', BR), tat('cervo_galhudo', ['costas', 'peito']), tat('faixa_trancada', BR), tat('constelacao_garra', ['costas', 'antebraco_e', 'antebraco_d']),
  tat('marca_expedicao_norte', ['antebraco_e', 'antebraco_d', 'mao_e', 'mao_d']), tat('peixe_rio', BR), tat('raiz_espiral', ['peito', 'costas']),
  tat('pena_falcao', ['pescoco', 'braco_e', 'braco_d']), tat('faixa_pontos', ['antebraco_e', 'antebraco_d', 'canela_e', 'canela_d']),
  tat('lua_crescente_galhos', ['costas']), tat('pegadas_lobo', ['coxa_e', 'coxa_d', 'canela_e', 'canela_d']), tat('flor_do_charco', ['peito', 'braco_e', 'braco_d']),
  tat('marca_expedicao_rosto', ['bochecha_e', 'bochecha_d'], { peso: 0.3 }), tat('serpente_juncos', BR), tat('constelacao_cervo', ['costas', 'peito']),
]);
const pin = M('pin', 'pintura');
categoria('pinturas', [
  pin('ocre_mascara_olhos', ['rosto']), pin('carvao_mascara_olhos', ['rosto']), pin('argila_listras_rosto', ['bochecha_e', 'bochecha_d']),
  pin('indigo_pontos_testa', ['testa']), pin('ocre_maos', ['mao_e', 'mao_d']), pin('carvao_maos', ['mao_e', 'mao_d']),
  pin('argila_camuflagem_braco', BR), pin('indigo_listras_braco', BR), pin('ocre_pontos_peito', ['peito']),
  pin('carvao_camuflagem_rosto', ['rosto']), pin('argila_faixa_testa', ['testa']), pin('indigo_faixa_antebraco', ['antebraco_e', 'antebraco_d']),
  pin('ocre_listras_canela', ['canela_e', 'canela_d']), pin('carvao_pontos_ombro', ['braco_e', 'braco_d']), pin('argila_maos_palma', ['mao_e', 'mao_d']),
]);

const indice = { versao: VERSAO, descricao: 'Catálogo simulado (ids provisórios) para testes do gerador procedural.', categorias: {} };
for (const nome of Object.keys(arquivos).sort()) {
  indice.categorias[nome] = `${nome}.json`;
  writeFileSync(new URL(`${nome}.json`, DIR), JSON.stringify(arquivos[nome], null, 2) + '\n');
}
writeFileSync(new URL('indice.json', DIR), JSON.stringify(indice, null, 2) + '\n');
console.log(Object.entries(arquivos).map(([k, v]) => `${k}: ${v.itens.length}`).join('\n'));
