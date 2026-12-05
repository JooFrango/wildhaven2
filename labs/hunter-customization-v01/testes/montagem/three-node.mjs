// Resolve o especificador 'three' para o three@0.170.0 local (ferramentas/node/node_modules), sem instalar nada.
// Importe este módulo antes de importar (dinamicamente) código que faz `import ... from 'three'`.
import { registerHooks } from 'node:module';

const THREE = new URL('../../ferramentas/node/node_modules/three/build/three.module.js', import.meta.url).href;
registerHooks({
  resolve: (especificador, contexto, proximo) => (especificador === 'three' ? { url: THREE, shortCircuit: true } : proximo(especificador, contexto)),
});
