# Ferramenta do relatório HTML

`relatorio-mega-atualizacao-v01.html` é gerado a partir das tabelas e listas dos arquivos `.md` deste pacote. Assim, o relatório não diverge do texto.

Para regenerar a partir da raiz do repositório, depois de editar algum `.md`:

```
python3 docs/planejamento/mega-atualizacao-v01/ferramentas/gerar_relatorio.py \
  docs/planejamento/mega-atualizacao-v01 \
  docs/planejamento/mega-atualizacao-v01/ferramentas/relatorio.tpl.html
```

O script confere as contagens esperadas e para com erro se alguma tabela mudar de tamanho: 57 sistemas, 11 defeitos, 13 versões, 10 *gates*, 22 cenários, 8 *benchmarks* e 25 riscos. Ajuste `checks` no script só se a mudança for intencional.

Esta é uma ferramenta de documentação. Ela não faz parte do jogo.
