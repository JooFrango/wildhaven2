// HunterMaterial: MeshStandardMaterial estendido por onBeforeCompile (contratos/cor.json). Um material por Hunter,
// um único programa de shader para todos (customProgramCacheKey fixo). Atributos usados: uv, aSlot (linha da paleta)
// e aCamada (vec2: camada do atlas de materiais, −1 = corpo; camada da estampa, −1 = sem estampa).
import { Vector2, MeshStandardMaterial, DataTexture, DataArrayTexture, RGBAFormat, UnsignedByteType, LinearFilter, RepeatWrapping, ClampToEdgeWrapping } from 'three';

const VERT_DECL = /* glsl */`
attribute float aSlot;
attribute vec2 aCamada;
varying float vHSlot;
varying vec2 vHCamada;
varying vec2 vHUv;
varying float vHX;`;

const FRAG_DECL = /* glsl */`
uniform sampler2D uPaleta;
uniform sampler2D uCorpo;
uniform highp sampler2DArray uMateriais;
uniform sampler2D uDecalques;
uniform float uFeminino;
uniform float uDecalquesAtivos;
uniform vec2 uEscalaUV[64]; // (u, v) por camada do atlas: escalaUV da biblioteca (UV das peças em unidades de 2 m); cabelo escala só u
varying float vHSlot;
varying vec2 vHCamada;
varying vec2 vHUv;
varying float vHX; // x de bind no objeto: o lado direito do Hunter é x < 0 (ombro_e em +x)
// rampa da linha: u = luminância (filtro linear, borda presa), v no centro da linha (as linhas não se misturam)
vec4 hPaleta(float linha, float lum) { return texture2D(uPaleta, vec2(clamp(lum, 0.0, 1.0), (linha + 0.5) / 24.0)); }`;

const FRAG_COR = /* glsl */`
float hDesgaste = 0.0;
{
  float linha = vHSlot;
  vec4 d;
  vec3 cor;
  if (vHCamada.x < -0.5) {
    // corpo: R = luminância, G = variação, B = sub-slot em quartos (pele, lábios, olhos, roupa íntima, faixa)
    d = texture2D(uCorpo, vHUv);
    // máscara de sub-slot sem filtro: o bilinear entre pele (0) e faixa (1) criaria lábios/olhos na borda
    ivec2 tam = textureSize(uCorpo, 0);
    float sub = floor(texelFetch(uCorpo, clamp(ivec2(vHUv * vec2(tam)), ivec2(0), tam - 1), 0).b * 4.0 + 0.5);
    linha = sub < 0.5 ? 0.0 : sub < 1.5 ? 2.0 : sub < 2.5 ? (vHX < 0.0 ? 23.0 : 1.0) : sub < 3.5 ? 6.0 : (uFeminino > 0.5 ? 6.0 : 0.0);
    cor = hPaleta(linha, d.r).rgb;
  } else {
    // peça: atlas de materiais; estampa = máscara B da camada de estampa, que troca o canal pelo seguinte
    d = texture(uMateriais, vec3(vHUv * uEscalaUV[int(vHCamada.x)], vHCamada.x));
    vec4 p = hPaleta(linha, d.r);
    cor = p.rgb;
    if (vHCamada.y > -0.5) cor = mix(cor, hPaleta(linha + 1.0, d.r).rgb, texture(uMateriais, vec3(vHUv * uEscalaUV[int(vHCamada.y)], vHCamada.y)).b);
    hDesgaste = d.a * p.a; // propensão do atlas × desgaste da peça (alfa da linha)
  }
  cor *= mix(0.94, 1.06, d.g);
  cor = mix(cor, vec3(dot(cor, vec3(0.2126, 0.7152, 0.0722))) * 1.08, hDesgaste * 0.6);
  if (uDecalquesAtivos > 0.5 && vHCamada.x < -0.5) { vec4 dc = texture2D(uDecalques, vHUv); cor = mix(cor, dc.rgb, dc.a); }
  diffuseColor.rgb *= cor;
}`;

let padroes = null;
function texturasPadrao() {
  if (padroes) return padroes;
  const um = (Tipo, ...dims) => { const t = new Tipo(new Uint8Array([128, 128, 0, 255]), ...dims); t.needsUpdate = true; return t; };
  padroes = { corpo: um(DataTexture, 1, 1), materiais: um(DataArrayTexture, 1, 1, 1), decalques: um(DataTexture, 1, 1) };
  return padroes;
}

/** Textura de dados do corpo (corpo_dados_v01.png decodificado): linear, sem conversão de cor. */
export function texturaCorpo({ w, h, rgba }) {
  const t = new DataTexture(rgba, w, h, RGBAFormat, UnsignedByteType);
  t.magFilter = t.minFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}

/** DataArrayTexture das camadas do atlas (biblioteca.json), dados lineares; sem mip (35 camadas = 35 MiB). */
export function texturaMateriais(camadas, tamanho = 512) {
  const dados = new Uint8Array(tamanho * tamanho * 4 * camadas.length);
  camadas.forEach((c, i) => dados.set(c.rgba, i * tamanho * tamanho * 4));
  const t = new DataArrayTexture(dados, tamanho, tamanho, camadas.length);
  t.magFilter = t.minFilter = LinearFilter;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

/**
 * HunterMaterial. opcoes: { paleta (DataTexture 32×24), corpo, materiais, escalasUV (por camada: número ou [u, v]), decalques (CanvasTexture, flipY = false), feminino }.
 * Os uniforms ficam em material.userData.uniforms; troque decalques com definirDecalques.
 */
export function criarHunterMaterial({ paleta, corpo, materiais, escalasUV = [], decalques = null, feminino = false } = {}) {
  const p = texturasPadrao();
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0 });
  m.name = 'HunterMaterial';
  const u = {
    uPaleta: { value: paleta }, uCorpo: { value: corpo || p.corpo }, uMateriais: { value: materiais || p.materiais },
    uDecalques: { value: decalques || p.decalques }, uDecalquesAtivos: { value: decalques ? 1 : 0 }, uFeminino: { value: feminino ? 1 : 0 },
    uEscalaUV: { value: Array.from({ length: 64 }, (_, i) => { const e = escalasUV[i] ?? 1; return Array.isArray(e) ? new Vector2(...e) : new Vector2(e, e); }) },
  };
  m.userData.uniforms = u;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_DECL}`)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvHSlot = aSlot; vHCamada = aCamada; vHUv = uv; vHX = position.x;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_DECL}`)
      .replace('#include <map_fragment>', FRAG_COR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = min(1.0, roughnessFactor + hDesgaste * 0.25);');
  };
  m.customProgramCacheKey = () => 'HunterMaterial/1';
  return m;
}

/** Liga (CanvasTexture) ou desliga (null) os decalques do Hunter; só os 16 mais próximos devem ter. */
export function definirDecalques(material, textura) {
  const u = material.userData.uniforms;
  u.uDecalques.value = textura || texturasPadrao().decalques;
  u.uDecalquesAtivos.value = textura ? 1 : 0;
}
