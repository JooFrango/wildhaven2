// F11: baixa cada GLB do laboratório pela URL raw do GitHub no commit indicado e confere bytes e SHA-256
// com o arquivo local. Uso: node ferramentas/node/verificar_remoto.mjs <commit> <relatorio.json>
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const [commit, saida] = process.argv.slice(2);
if (!/^[0-9a-f]{40}$/.test(commit ?? '') || !saida) throw new Error('uso: verificar_remoto.mjs <commit de 40 hex> <relatorio.json>');
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const raiz = git('rev-parse', '--show-toplevel');
const repo = git('remote', 'get-url', 'origin').match(/github\.com[/:](.+?)(\.git)?$/)[1];
const arquivos = git('-C', raiz, 'ls-tree', '-r', '--name-only', commit, 'labs/hunter-customization-v01').split('\n').filter((p) => p.endsWith('.glb'));
const sha = (b) => createHash('sha256').update(b).digest('hex');

const itens = [];
for (let i = 0; i < arquivos.length; i += 8) {
  itens.push(...await Promise.all(arquivos.slice(i, i + 8).map(async (p) => {
    const url = `https://raw.githubusercontent.com/${repo}/${commit}/${p}`;
    const local = readFileSync(`${raiz}/${p}`);
    const r = await fetch(url);
    const remoto = Buffer.from(await r.arrayBuffer());
    const ok = r.status === 200 && remoto.equals(local);
    return { caminho: p, url, status: r.status, bytes: local.length, bytesRemoto: remoto.length, sha256: sha(local), sha256Remoto: sha(remoto), ok };
  })));
}
const falhas = itens.filter((x) => !x.ok);
writeFileSync(saida, JSON.stringify({ commit, repo, data: new Date().toISOString(), total: itens.length, ok: itens.length - falhas.length, falhas: falhas.map((f) => f.caminho), itens }, null, 1) + '\n');
console.log(`REMOTO ${itens.length - falhas.length}/${itens.length} ok`);
if (falhas.length) process.exitCode = 1;
