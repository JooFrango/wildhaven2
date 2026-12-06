#!/usr/bin/env python3
"""Gera relatorio-mega-atualizacao-v01.html a partir dos .md do pacote."""
import html, json, re, sys, pathlib

D = pathlib.Path(sys.argv[1])
TPL = pathlib.Path(sys.argv[2]).read_text(encoding="utf-8")
OUT = D / "relatorio-mega-atualizacao-v01.html"


def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r"`([^`]+)`", r"<code>\1</code>", t)
    t = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", t)
    t = re.sub(r"(?<![\w*])\*([^*\s][^*]*?)\*(?![\w*])", r"<i>\1</i>", t)
    t = re.sub(r"\[(FATO-[VLD](?: / FATO-[VLD])?|PROPOSTA|HIPÓTESE|DESCONHECIDO|DECISÃO-DIRETOR)\]",
               r'<span class="tag">\1</span>', t)
    return t


def lines(name):
    return (D / name).read_text(encoding="utf-8").splitlines()


def table(name, marker, nth=0):
    L = lines(name)
    idx = [i for i, l in enumerate(L) if l.startswith(marker)]
    assert idx, (name, marker)
    i = idx[nth]
    while not L[i].startswith("|"):
        i += 1
    rows = []
    while i < len(L) and L[i].startswith("|"):
        cells = [c.strip() for c in L[i].strip().strip("|").split("|")]
        if not all(re.fullmatch(r":?-+:?", c) for c in cells):
            rows.append([inline(c) for c in cells])
        i += 1
    return {"head": rows[0], "rows": rows[1:]}


def block(name, start, stop_re, pat):
    L = lines(name)
    i = next(k for k, l in enumerate(L) if l.startswith(start)) + 1
    out = []
    while i < len(L) and not re.match(stop_re, L[i]):
        m = re.match(pat, L[i])
        if m:
            out.append(inline(m.group(1)))
        elif out and L[i].startswith("   ") and L[i].strip():
            out[-1] += " " + inline(L[i].strip())
        i += 1
    return out


data = {
    "sys": table("02_AUDITORIA_TECNICA.md", "## 3. Tabela-mestra"),
    "testes": table("02_AUDITORIA_TECNICA.md", "### 1.1 Resultados"),
    "bugs": table("02_AUDITORIA_TECNICA.md", "## 5. Defeitos"),
    "dono": table("03_ARQUITETURA_PROPOSTA.md", "## 3. Propriedade"),
    "niveis": table("03_ARQUITETURA_PROPOSTA.md", "### 5.1 Definição"),
    "resol": table("03_ARQUITETURA_PROPOSTA.md", "### 6.2 Três resoluções"),
    "versoes": table("05_PLANO_MESTRE.md", "## 2. As treze versões"),
    "pdec": table("05_PLANO_MESTRE.md", "## 1. Decisões estruturais"),
    "gates": table("05_PLANO_MESTRE.md", "## 5. *Gates*"),
    "decisoes": table("05_PLANO_MESTRE.md", "## 6. Decisões do responsável"),
    "cen": table("07_TESTES_E_BENCHMARKS.md", "## 2. Cenários"),
    "bench": table("07_TESTES_E_BENCHMARKS.md", "## 4. Benchmarks"),
    "riscos": table("08_RISCOS_E_ROLLBACK.md", "## 2. Registro de riscos"),
    "contra": table("12_REVISAO_FINAL.md", "### 3.2 Contradições"),
    "externas": table("12_REVISAO_FINAL.md", "### 4.2 Dependências externas"),
    "conclusoes": block("00_LEIA_PRIMEIRO.md", "## 6.", r"^## ", r"^\d+\.\s+(.*)"),
    "invariantes": block("03_ARQUITETURA_PROPOSTA.md", "### 5.2", r"^#", r"^\d+\.\s+(.*)"),
    "fatos": block("12_REVISAO_FINAL.md", "### 13.1", r"^#", r"^- (.*)") ,
    "fatosd": block("12_REVISAO_FINAL.md", "### 13.2", r"^#", r"^- (.*)"),
    "propostas": block("12_REVISAO_FINAL.md", "### 13.3", r"^#", r"^- (.*)"),
    "hipoteses": block("12_REVISAO_FINAL.md", "### 13.4", r"^#", r"^- (.*)"),
    "desconhecidos": block("12_REVISAO_FINAL.md", "### 13.5", r"^#", r"^- (.*)"),
}

checks = {"sys": 57, "bugs": 11, "versoes": 13, "gates": 10, "cen": 22, "bench": 8, "riscos": 25}
for k, n in checks.items():
    assert len(data[k]["rows"]) == n, (k, len(data[k]["rows"]))
assert len(data["conclusoes"]) == 10 and len(data["invariantes"]) == 7, (len(data["conclusoes"]), len(data["invariantes"]))

js = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
OUT.write_text(TPL.replace("/*__DATA__*/null", js), encoding="utf-8")
print(OUT, OUT.stat().st_size, "bytes")
