# PDF Notas

Web app instalável (PWA) para Android: abra PDFs e faça anotações por cima — caneta, marca-texto, neon temporário, riscar, texto com 6 fontes, fórmulas no estilo LaTeX, formas geométricas, etiquetas/notas, imagens redimensionáveis, borracha, desfazer/refazer. Calculadora com copiar, resolvedor passo a passo (equações, sistemas, derivadas, integrais, limites, equações diferenciais) e gráficos de funções que podem ser inseridos no PDF. PDF em branco (pautado, quadriculado, pontilhado). Salva tudo no aparelho e exporta um PDF novo anotado. Funciona offline.

Publicado via GitHub Pages: abra o link no Chrome do Android → menu ⋮ → **Instalar app**.

- `py/` — motor matemático (Pyodide + SymPy), baixado só na primeira vez que o resolvedor é aberto.
- `src/` — código-fonte (montagem: `python3 build.py`).
