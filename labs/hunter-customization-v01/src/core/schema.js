// Validador mínimo de JSON Schema (subconjunto usado pelos contratos do laboratório):
// type, enum, const, required, properties, additionalProperties (schema), items, minItems, maxItems,
// minimum, maximum, pattern e $ref local (#/$defs/...). Devolve a lista de erros (vazia se válido).

const tipoDe = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
const casaTipo = (v, t) => t === tipoDe(v) || (t === 'number' && typeof v === 'number' && Number.isFinite(v));

export function validarSchema(valor, schema, raiz = schema, caminho = '$') {
  const erros = [];
  const s = schema.$ref ? schema.$ref.slice(2).split('/').reduce((o, k) => o[k], raiz) : schema;
  if (s.type) {
    const tipos = [].concat(s.type);
    if (!tipos.some((t) => casaTipo(valor, t))) return [`${caminho}: tipo ${tipoDe(valor)}, esperado ${tipos.join('|')}`];
  }
  if ('const' in s && valor !== s.const) erros.push(`${caminho}: deve ser ${JSON.stringify(s.const)}`);
  if (s.enum && !s.enum.includes(valor)) erros.push(`${caminho}: ${JSON.stringify(valor)} fora de ${s.enum.join('|')}`);
  if (typeof valor === 'number') {
    if (s.minimum !== undefined && valor < s.minimum) erros.push(`${caminho}: ${valor} < ${s.minimum}`);
    if (s.maximum !== undefined && valor > s.maximum) erros.push(`${caminho}: ${valor} > ${s.maximum}`);
  }
  if (typeof valor === 'string' && s.pattern && !new RegExp(s.pattern).test(valor)) erros.push(`${caminho}: não casa ${s.pattern}`);
  if (Array.isArray(valor)) {
    if (s.minItems !== undefined && valor.length < s.minItems) erros.push(`${caminho}: menos de ${s.minItems} itens`);
    if (s.maxItems !== undefined && valor.length > s.maxItems) erros.push(`${caminho}: mais de ${s.maxItems} itens`);
    if (s.items) valor.forEach((v, i) => erros.push(...validarSchema(v, s.items, raiz, `${caminho}[${i}]`)));
  }
  if (tipoDe(valor) === 'object') {
    for (const k of s.required || []) if (!(k in valor)) erros.push(`${caminho}: falta ${k}`);
    for (const [k, v] of Object.entries(valor)) {
      if (s.properties && k in s.properties) erros.push(...validarSchema(v, s.properties[k], raiz, `${caminho}.${k}`));
      else if (s.additionalProperties && typeof s.additionalProperties === 'object') erros.push(...validarSchema(v, s.additionalProperties, raiz, `${caminho}.${k}`));
      else if (s.additionalProperties === false) erros.push(`${caminho}: propriedade extra ${k}`);
    }
  }
  return erros;
}
