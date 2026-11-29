# PDF Notas — resolvedor passo a passo (roda no aparelho via Pyodide + SymPy)
from sympy import *
import json, re, dataclasses  # depois do sympy: o sympy exporta uma função chamada re
from sympy.parsing.sympy_parser import (parse_expr, standard_transformations,
                                        implicit_multiplication_application, convert_xor)
from sympy.integrals.manualintegrate import integral_steps
import sympy.integrals.manualintegrate as MI
from sympy.solvers.ode import classify_ode
from sympy.solvers.inequalities import solve_univariate_inequality
from sympy.core.relational import Relational
from sympy.parsing.sympy_parser import rationalize

x, y, t, r = symbols('x y t r')
TR = standard_transformations + (implicit_multiplication_application, convert_xor, rationalize)
yf = Function('y')(x)
LD = {'e': E, 'E': E, 'pi': pi, 'ln': log, 'LOG10': lambda a: log(a, 10), 'sen': sin, 'tg': tan,
      'cotg': cot, 'cossec': csc, 'arcsen': asin, 'arcsin': asin, 'arccos': acos, 'arctg': atan,
      'arctan': atan, 'inf': oo, 'infinito': oo, 'oo': oo, 'raiz': sqrt, 'senh': sinh, 'cosh': cosh,
      'tgh': tanh, 'abs': Abs, 'mod': Abs,
      'Y0': yf, 'Y1': yf.diff(x), 'Y2': yf.diff(x, 2), 'Y3': yf.diff(x, 3), 'Y4': yf.diff(x, 4)}


class Falha(Exception):
    pass


def prep(s):
    s = str(s).strip()
    for a, b in {'²': '^2', '³': '^3', 'π': 'pi', '·': '*', '×': '*', '÷': '/', '−': '-', '–': '-',
                 '∞': 'oo', '≤': '<=', '≥': '>=', '≠': '!=', '′': "'", '→': '->', '∫': ''}.items():
        s = s.replace(a, b)
    s = re.sub(r'√\s*([0-9.]+|[a-zA-Z])', r'sqrt(\1)', s)
    s = s.replace('√', 'sqrt')
    s = re.sub(r'(\d),(\d)', r'\1.\2', s)
    s = re.sub(r'\blog\s*\(', 'LOG10(', s)  # log = base 10, ln = natural (notação brasileira)
    s = re.sub(r'\|([^|]+)\|', r'Abs(\1)', s)
    return s


def P(s, evaluate=True):
    if isinstance(s, Basic):
        return s
    s = prep(s)
    if not s:
        raise Falha('Expressão vazia.')
    try:
        return parse_expr(s, local_dict=LD, transformations=TR, evaluate=evaluate)
    except Exception:
        raise Falha('Não entendi a expressão "%s". Confira parênteses e operadores.' % s)


def L(e):
    try:
        return latex(e, ln_notation=True, decimal_separator='comma')
    except Exception:
        return latex(e)


def txt(e):
    s = sstr(e).replace('**', '^')
    s = re.sub(r'\blog\(', 'ln(', s)
    s = re.sub(r'\bE\b', 'e', s)
    s = s.replace('Abs(', 'abs(')
    return re.sub(r'(\d)\.(\d)', r'\1,\2', s)


def pstr(e):
    try:
        e = sympify(e)
        if isinstance(e, Symbol):
            return None
        fs = e.free_symbols
        if len(fs) > 1 or e.has(Integral, Derivative, Function('y')):
            return None
        if len(fs) == 1:
            e = e.subs(list(fs)[0], x)
        s = sstr(e).replace('**', '^')
        s = re.sub(r'\blog\(', 'ln(', s)
        s = re.sub(r'\bE\b', 'e', s)
        return s.replace('Abs(', 'abs(')
    except Exception:
        return None


class Out:
    def __init__(self):
        self.steps = []

    def add(self, text, m=None, lvl=0):
        self.steps.append({'t': text, 'm': m, 'l': lvl})


def pick_var(e, pref=None):
    fs = sorted(getattr(e, 'free_symbols', set()), key=lambda s: s.name)
    if pref:
        return Symbol(pref)
    for c in ('x', 't', 'y', 'z'):
        for s in fs:
            if s.name == c:
                return s
    return fs[0] if fs else x


def fmt_set(sols, var):
    if not sols:
        return r'S = \varnothing'
    return r'S = \left\{' + ',\\ '.join(L(s) for s in sols) + r'\right\}'


def approx(v):
    try:
        n = N(v, 8)
        if n.is_number and not n.is_Integer and n != v and n.is_finite:
            return L(Float(n, 6))
    except Exception:
        pass
    return None


# ---------------------------------------------------------------- Equações
def solve_equation(text, var=None, out=None):
    out = out or Out()
    if isinstance(text, Basic):
        lhs, rhs = text.lhs, text.rhs
        show = L(lhs) + ' = ' + L(rhs)
    else:
        if text.count('=') != 1:
            raise Falha('Uma equação precisa de um sinal de igual (=).')
        ls, rs = text.split('=')
        lhs, rhs = P(ls), P(rs)
        show = L(P(ls, False)) + ' = ' + L(P(rs, False))
    v = pick_var(lhs - rhs, var)
    out.add('Equação a resolver (incógnita %s):' % v, show)
    e = lhs - rhs
    num, den = fraction(together(e))
    restr = []
    if den.has(v):
        restr = [s for s in solve(den, v)]
        out.add('Há %s no denominador. Multiplicamos os dois lados pelo denominador, com a condição de que ele não seja zero:' % v,
                L(den) + r' \neq 0')
        out.add('A equação fica:', L(expand(num)) + ' = 0')
        e = num
    ex = expand(e)
    sols = None
    if ex.is_polynomial(v):
        p = Poly(ex, v)
        d = p.degree()
        if d <= 0:
            if simplify(ex) == 0:
                out.add('Os dois lados são sempre iguais: a igualdade vale para qualquer valor de %s.' % v)
                return out, r'S = \mathbb{R}', 'qualquer número real', [(pstr(lhs), 'lado esquerdo'), (pstr(rhs), 'lado direito')]
            out.add('Sobrou uma igualdade falsa, então não há solução.', L(ex) + r' = 0')
            return out, r'S = \varnothing', 'sem solução', [(pstr(lhs), 'lado esquerdo'), (pstr(rhs), 'lado direito')]
        if rhs != 0 or e != lhs:
            out.add('Passando todos os termos para o lado esquerdo e simplificando:', L(ex) + ' = 0')
        if d == 1:
            a, b = p.all_coeffs()
            out.add('É uma equação do 1º grau. Isolamos o termo com %s:' % v, L(a * v) + ' = ' + L(-b))
            sol = simplify(-b / a)
            if a != 1:
                out.add('Dividimos os dois lados por %s:' % L(a), L(v) + ' = ' + L(-b) + r' \div ' + L(a) if a.is_number else L(v) + r' = \frac{' + L(-b) + '}{' + L(a) + '}')
            out.add('Resultado:', L(v) + ' = ' + L(sol))
            sols = [sol]
        elif d == 2:
            a, b, c = p.all_coeffs()
            out.add('É uma equação do 2º grau (ax² + bx + c = 0). Coeficientes:', 'a = %s,\\quad b = %s,\\quad c = %s' % (L(a), L(b), L(c)))
            D = simplify(b ** 2 - 4 * a * c)
            out.add('Calculamos o discriminante:', r'\Delta = b^2 - 4ac = (%s)^2 - 4 \cdot (%s) \cdot (%s) = %s' % (L(b), L(a), L(c), L(D)))
            if D.is_number and D < 0:
                out.add('Como Δ < 0, não há raízes reais. As raízes são complexas:')
            elif D.is_number and D == 0:
                out.add('Como Δ = 0, há uma raiz real (dupla).')
            elif D.is_number:
                out.add('Como Δ > 0, há duas raízes reais diferentes.')
            out.add('Fórmula de Bhaskara:', r'%s = \frac{-b \pm \sqrt{\Delta}}{2a} = \frac{%s \pm \sqrt{%s}}{%s}' % (L(v), L(-b), L(D), L(2 * a)))
            r1 = simplify((-b + sqrt(D)) / (2 * a))
            r2 = simplify((-b - sqrt(D)) / (2 * a))
            if r1 == r2:
                out.add('Raiz:', '%s = %s' % (L(v), L(r1)))
                sols = [r1]
            else:
                out.add('Raízes:', r'%s_1 = %s,\qquad %s_2 = %s' % (L(v), L(r1), L(v), L(r2)))
                sols = [r2, r1] if (r1.is_real and r2.is_real and bool(r2 < r1)) else [r1, r2]
        else:
            f = factor(ex)
            if f != ex:
                out.add('Fatorando o polinômio:', L(f) + ' = 0')
                out.add('Um produto é zero quando algum fator é zero. Resolvemos cada fator:')
                sols = []
                for fac in Mul.make_args(f):
                    base = fac.base if fac.is_Pow else fac
                    if not base.has(v):
                        continue
                    ss = solve(base, v)
                    out.add('', L(base) + r' = 0 \;\Rightarrow\; ' + ',\\ '.join(L(v) + ' = ' + L(s) for s in ss), 1)
                    sols += [s for s in ss if s not in sols]
            else:
                ss = solve(ex, v)
                if ss:
                    out.add('Polinômio de grau %d. Raízes encontradas:' % d)
                    sols = ss
                else:
                    sols = [s for s in Poly(ex, v).nroots(n=8)]
                    out.add('Não há fórmula simples para as raízes; valores aproximados (método numérico):')
    else:
        try:
            ss = solveset(Eq(e, 0), v, S.Reals)
        except Exception:
            ss = None
        if isinstance(ss, FiniteSet):
            sols = list(ss)
            out.add('Resolvendo a equação (isolando %s com as funções inversas):' % v)
        elif ss is not None and not isinstance(ss, ConditionSet):
            out.add('Resolvendo nos números reais:', L(v) + r' \in ' + L(ss))
            return out, L(v) + r' \in ' + L(ss), txt(ss), [(pstr(lhs), 'lado esquerdo'), (pstr(rhs), 'lado direito')]
        else:
            fn = lambdify(v, e, 'mpmath')
            found = []
            for x0 in [-10, -5, -2, -1, -0.5, 0, 0.5, 1, 2, 5, 10]:
                try:
                    s = nsolve(e, v, x0)
                    s = Float(s, 8)
                    if s.is_real and all(abs(s - q) > 1e-6 for q in found):
                        found.append(s)
                except Exception:
                    pass
            if not found:
                raise Falha('Não consegui resolver esta equação.')
            out.add('Não há solução algébrica simples; encontramos as soluções numericamente (Newton):')
            sols = sorted(found)
    if restr:
        bad = [s for s in sols if any(simplify(s - q) == 0 for q in restr)]
        if bad:
            out.add('Descartamos as soluções que zeram o denominador:', ',\\ '.join(L(b) for b in bad))
        sols = [s for s in sols if s not in bad]
    try:
        if all(q.is_real for q in sols):
            sols = sorted(sols, key=lambda q: float(N(q)))
    except Exception:
        pass
    for s in sols:
        a = approx(s)
        if a and len(sols) <= 4:
            out.add('Valor aproximado:', L(v) + r' \approx ' + a, 1)
    return out, fmt_set(sols, v), '; '.join(txt(s) for s in sols) if sols else 'sem solução', [(pstr(lhs), 'lado esquerdo'), (pstr(rhs), 'lado direito')]


def solve_inequality(text, var=None):
    out = Out()
    rel = text if isinstance(text, Basic) else P(text)
    if not isinstance(rel, Relational):
        raise Falha('Não reconheci a inequação.')
    v = pick_var(rel.lhs - rel.rhs, var)
    out.add('Inequação:', L(rel))
    f = simplify(rel.lhs - rel.rhs)
    op = rel.rel_op
    out.add('Passando tudo para um lado:', L(f) + ' ' + {'<': '<', '>': '>', '<=': r'\leq', '>=': r'\geq'}.get(op, op) + ' 0')
    try:
        rts = solve(f, v)
        if rts:
            out.add('Raízes de %s (onde o sinal pode mudar):' % L(f), ',\\ '.join(L(v) + ' = ' + L(s) for s in rts))
    except Exception:
        pass
    sol = solve_univariate_inequality(rel, v, relational=False)
    out.add('Estudando o sinal, o conjunto solução é:', L(v) + r' \in ' + L(sol))
    return out, L(v) + r' \in ' + L(sol), txt(sol), [(pstr(f), 'f(x)')]


def solve_system(text):
    out = Out()
    lines = [l.strip() for l in re.split(r'[\n;]+', text) if l.strip()]
    eqs = []
    for l in lines:
        if l.count('=') != 1:
            raise Falha('Cada linha do sistema precisa de um sinal de igual: "%s"' % l)
        a, b = l.split('=')
        eqs.append(Eq(P(a), P(b)))
    vs = sorted(set().union(*[e.free_symbols for e in eqs]), key=lambda s: s.name)
    out.add('Sistema com %d equações e incógnitas %s:' % (len(eqs), ', '.join(str(v) for v in vs)),
            r'\begin{cases}' + r'\\ '.join(L(e.lhs) + ' = ' + L(e.rhs) for e in eqs) + r'\end{cases}')
    plots = []
    if [v.name for v in vs] == ['x', 'y']:
        for n, e in enumerate(eqs, 1):
            try:
                for k, br in enumerate(solve(e, y)):
                    plots.append((pstr(br), 'equação %d' % n + (' (ramo %d)' % (k + 1) if k else '')))
            except Exception:
                pass
    try:
        A, bvec = linear_eq_to_matrix([e.lhs - e.rhs for e in eqs], vs)
        linear = True
    except Exception:
        linear = False
    if linear:
        M = A.row_join(bvec)
        out.add('É um sistema linear. Montamos a matriz aumentada [A | b]:', L(M))
        R, piv = M.rref()
        out.add('Escalonando (eliminação de Gauss-Jordan) até a forma reduzida:', L(R))
        sol = linsolve((A, bvec), vs)
        if sol == S.EmptySet:
            out.add('Aparece uma linha 0 = (número diferente de zero): o sistema é impossível.')
            return out, r'S = \varnothing', 'sistema impossível', plots
        s = list(sol)[0]
        free = [v for v, val in zip(vs, s) if val == v or (val.free_symbols & set(vs))]
        if free:
            out.add('Há infinitas soluções (sistema possível e indeterminado):')
        res = r',\quad '.join(L(v) + ' = ' + L(val) for v, val in zip(vs, s))
        out.add('Lendo a solução:', res)
        return out, res, '; '.join('%s = %s' % (v, txt(val)) for v, val in zip(vs, s)), plots
    sols = solve(eqs, vs, dict=True)
    if not sols:
        raise Falha('Não encontrei solução para este sistema.')
    out.add('Sistema não linear: isolamos uma incógnita e substituímos nas outras. Soluções encontradas:')
    parts = []
    for d in sols:
        parts.append(r'\left(' + ',\\ '.join(L(d.get(v, v)) for v in vs) + r'\right)')
    res = '(' + ', '.join(str(v) for v in vs) + r') \in \left\{' + ',\\ '.join(parts) + r'\right\}'
    out.add('', res)
    return out, res, '; '.join(str(d) for d in sols), plots


# ---------------------------------------------------------------- Simplificar
def simplify_expr(text, mode='auto'):
    out = Out()
    e0 = P(text, False)
    e = P(text)
    out.add('Expressão:', L(e0))
    if e.has(Sum, Product):
        ed = e.doit()
        out.add('Calculando a soma/produto:', L(e0) + ' = ' + L(ed))
        e = simplify(ed)
    if not e.free_symbols:
        ex = nsimplify(simplify(e)) if not e.has(Float) else simplify(e)
        out.add('Calculando o valor exato:', L(e0) + ' = ' + L(ex))
        a = approx(ex)
        if a:
            out.add('Valor aproximado:', r'\approx ' + a)
        return out, L(ex), txt(ex), []
    res = e
    if mode in ('auto', 'expand'):
        ee = expand(e)
        if ee != e0 and ee != e:
            out.add('Expandindo (aplicando a distributiva):', L(ee))
        res = ee
    if mode in ('auto', 'factor'):
        ff = factor(e)
        if ff != res:
            out.add('Fatorando:', L(ff))
        if mode == 'factor':
            res = ff
    if mode in ('auto', 'simplify'):
        ss = simplify(e)
        if mode == 'simplify' or len(str(ss)) < len(str(res)):
            if ss != res:
                out.add('Simplificando:', L(ss))
            res = ss
    out.add('Resultado:', L(res))
    return out, L(res), txt(res), [(pstr(e), 'expressão'), (pstr(res), 'resultado') if res != e else (None, '')]


# ---------------------------------------------------------------- Derivadas
def Dx(f, v):
    return r'\frac{d}{d%s}\left[%s\right]' % (L(v), L(f))


FUN_NAMES = {sin: 'seno', cos: 'cosseno', tan: 'tangente', exp: 'exponencial', log: 'logaritmo natural',
             asin: 'arco seno', acos: 'arco cosseno', atan: 'arco tangente', sinh: 'seno hiperbólico',
             cosh: 'cosseno hiperbólico', tanh: 'tangente hiperbólica', sec: 'secante', csc: 'cossecante', cot: 'cotangente'}


def dsteps(f, v, out, lvl):
    if lvl > 12:
        return diff(f, v)
    if not f.has(v):
        out.add('Derivada de constante é zero:', Dx(f, v) + ' = 0', lvl)
        return S.Zero
    if f == v:
        out.add('Derivada de %s em relação a %s é 1:' % (v, v), Dx(f, v) + ' = 1', lvl)
        return S.One
    if f.is_Add:
        out.add('Regra da soma: derivamos cada termo separadamente.', Dx(f, v) + ' = ' + ' + '.join(Dx(a, v) for a in f.args), lvl)
        parts = [dsteps(a, v, out, lvl + 1) for a in f.args]
        res = Add(*parts)
        out.add('Juntando as derivadas dos termos:', Dx(f, v) + ' = ' + L(res), lvl)
        return res
    if f.is_Mul:
        c, rest = f.as_independent(v, as_Add=False)
        if c != 1:
            out.add('A constante %s sai da derivada:' % ('' if len(L(c)) > 12 else L(c)), Dx(f, v) + ' = ' + L(c) + r' \cdot ' + Dx(rest, v), lvl)
            d = dsteps(rest, v, out, lvl + 1)
            res = c * d
            out.add('Multiplicando pela constante:', Dx(f, v) + ' = ' + L(res), lvl)
            return res
        dens = [a for a in f.args if a.is_Pow and a.exp.is_number and a.exp.is_negative]
        if dens:
            den = Mul(*[a.base ** (-a.exp) for a in dens])
            num = Mul(*[a for a in f.args if a not in dens])
            if num.has(v):
                out.add('Regra do quociente:', r'\left(\frac{u}{w}\right)^\prime = \frac{u^\prime w - u\, w^\prime}{w^2},\quad u = %s,\ w = %s' % (L(num), L(den)), lvl)
                du = dsteps(num, v, out, lvl + 1)
                dw = dsteps(den, v, out, lvl + 1)
                res = (du * den - num * dw) / den ** 2
                out.add('Substituindo na fórmula do quociente:', r'\frac{(%s)(%s) - (%s)(%s)}{(%s)^2}' % (L(du), L(den), L(num), L(dw), L(den)), lvl)
                return res
        u = f.args[0]
        w = Mul(*f.args[1:])
        out.add('Regra do produto:', r'(u\,w)^\prime = u^\prime w + u\, w^\prime,\quad u = %s,\ w = %s' % (L(u), L(w)), lvl)
        du = dsteps(u, v, out, lvl + 1)
        dw = dsteps(w, v, out, lvl + 1)
        res = du * w + u * dw
        out.add('Substituindo na regra do produto:', Dx(f, v) + ' = ' + L(res), lvl)
        return res
    if f.is_Pow:
        b, e = f.base, f.exp
        if not e.has(v):
            if b == v:
                res = e * v ** (e - 1)
                out.add('Regra da potência:', r'\frac{d}{d%s} %s^n = n\,%s^{n-1} \;\Rightarrow\; ' % (L(v), L(v), L(v)) + Dx(f, v) + ' = ' + L(res), lvl)
                return res
            out.add('Regra da cadeia com a potência: derive a potência e multiplique pela derivada de dentro.',
                    Dx(f, v) + ' = ' + L(e) + r'\left(' + L(b) + r'\right)^{' + L(e - 1) + r'} \cdot ' + Dx(b, v), lvl)
            db = dsteps(b, v, out, lvl + 1)
            res = e * b ** (e - 1) * db
            out.add('Resultado da regra da cadeia:', Dx(f, v) + ' = ' + L(res), lvl)
            return res
        if not b.has(v):
            out.add('Exponencial de base %s:' % L(b), r'\frac{d}{d%s} a^{g} = a^{g} \ln(a)\, g^\prime' % L(v), lvl)
            dg = dsteps(e, v, out, lvl + 1) if e != v else S.One
            res = f * log(b) * dg
            out.add('Logo:', Dx(f, v) + ' = ' + L(res), lvl)
            return res
        res = diff(f, v)
        out.add('Base e expoente variáveis: usamos derivação logarítmica (ln y = g·ln f).', Dx(f, v) + ' = ' + L(res), lvl)
        return res
    if isinstance(f, Function) and len(f.args) == 1 and f.func in FUN_NAMES:
        a = f.args[0]
        U = Dummy('u')
        outer = diff(f.func(U), U)
        name = FUN_NAMES[f.func]
        if a == v:
            res = outer.subs(U, v)
            out.add('Derivada da função %s (tabela):' % name, Dx(f, v) + ' = ' + L(res), lvl)
            return res
        out.add('Regra da cadeia: derivada da %s calculada em %s, vezes a derivada de dentro.' % (name, L(a)),
                Dx(f, v) + ' = ' + L(outer.subs(U, a)) + r' \cdot ' + Dx(a, v), lvl)
        da = dsteps(a, v, out, lvl + 1)
        res = outer.subs(U, a) * da
        out.add('Resultado da regra da cadeia:', Dx(f, v) + ' = ' + L(res), lvl)
        return res
    res = diff(f, v)
    out.add('Derivando:', Dx(f, v) + ' = ' + L(res), lvl)
    return res


def solve_derivative(text, var=None, order=1):
    out = Out()
    f0 = P(text, False)
    f = P(text)
    v = pick_var(f, var)
    order = max(1, min(int(order or 1), 6))
    out.add('Função:', 'f(%s) = %s' % (L(v), L(f0)))
    d = dsteps(f, v, out, 0)
    ds = simplify(d)
    if ds != d and len(str(ds)) <= len(str(d)) + 4:
        out.add('Simplificando:', "f'(%s) = %s" % (L(v), L(ds)))
        d = ds
    else:
        out.add('Derivada:', "f'(%s) = %s" % (L(v), L(d)))
    cur = d
    for k in range(2, order + 1):
        cur = simplify(diff(cur, v))
        out.add('Derivando de novo (derivada de ordem %d):' % k, 'f^{(%d)}(%s) = %s' % (k, L(v), L(cur)))
    lab = "f'" if order == 1 else ("f''" if order == 2 else 'f^{(%d)}' % order)
    return out, '%s(%s) = %s' % (lab, L(v), L(cur)), txt(cur), [(pstr(f), 'f(x)'), (pstr(cur), 'derivada' if order == 1 else 'derivada de ordem %d' % order)]


# ---------------------------------------------------------------- Integrais
RULE_TXT = {
    'ConstantRule': 'Integral de uma constante: ∫c dx = c·x.',
    'PowerRule': 'Regra da potência: ∫xⁿ dx = xⁿ⁺¹/(n+1).',
    'ReciprocalRule': 'Integral de 1/u: ∫(1/u) du = ln|u|.',
    'ExpRule': 'Integral da exponencial (tabela).',
    'SinRule': 'Integral do seno: ∫sen(x) dx = −cos(x).',
    'CosRule': 'Integral do cosseno: ∫cos(x) dx = sen(x).',
    'SecTanRule': 'Integral imediata: ∫sec(x)tg(x) dx = sec(x).',
    'CscCotRule': 'Integral imediata: ∫cossec(x)cotg(x) dx = −cossec(x).',
    'Sec2Rule': 'Integral imediata: ∫sec²(x) dx = tg(x).',
    'Csc2Rule': 'Integral imediata: ∫cossec²(x) dx = −cotg(x).',
    'ArctanRule': 'Forma do arco tangente: ∫dx/(a + bx²) (tabela).',
    'ArcsinRule': 'Forma do arco seno: ∫dx/√(1 − x²) = arcsen(x).',
    'ArcsinhRule': 'Forma do arco seno hiperbólico (tabela).',
    'ArccoshRule': 'Forma do arco cosseno hiperbólico (tabela).',
    'ReciprocalSqrtQuadraticRule': 'Forma tabelada com raiz de um polinômio do 2º grau.',
    'SqrtQuadraticRule': 'Forma tabelada com raiz de um polinômio do 2º grau.',
    'ErfRule': 'Integral que resulta na função erro (erf).',
    'HeavisideRule': 'Integral com função degrau.',
    'PiecewiseRule': 'Integral definida por partes (função por trechos).',
}


def irule(rule, out, lvl):
    name = type(rule).__name__
    if name == 'DontKnowRule':
        raise Falha('sem passos')
    if name == 'AlternativeRule':
        return irule(rule.alternatives[0], out, lvl)
    f, v = rule.integrand, rule.variable
    res = rule.eval()
    I = r'\int %s\, d%s' % (L(f), L(v)) if f is not None else ''
    if name == 'AddRule':
        out.add('A integral da soma é a soma das integrais:', I + ' = ' + ' + '.join(r'\int %s\, d%s' % (L(s.integrand), L(v)) for s in rule.substeps), lvl)
        for s in rule.substeps:
            irule(s, out, lvl + 1)
        out.add('Somando os resultados:', I + ' = ' + L(res), lvl)
    elif name == 'ConstantTimesRule':
        out.add('A constante %s sai da integral:' % L(rule.constant), I + ' = ' + L(rule.constant) + r'\int ' + L(rule.other) + r'\, d' + L(v), lvl)
        irule(rule.substep, out, lvl + 1)
        out.add('Multiplicando pela constante:', I + ' = ' + L(res), lvl)
    elif name == 'URule':
        u = Symbol('u')
        g = rule.u_func
        sub_f = rule.substep.integrand.subs(rule.u_var, u)
        out.add('Substituição: escolhemos u e calculamos du.', r'u = %s,\qquad du = %s\, d%s' % (L(g), L(diff(g, v)), L(v)), lvl)
        out.add('A integral em u fica:', r'\int %s\, du' % L(sub_f), lvl)
        irule(rule.substep, out, lvl + 1)
        out.add('Voltando para %s (u = %s):' % (v, L(g)), I + ' = ' + L(res), lvl)
    elif name == 'PartsRule':
        u, dv = rule.u, rule.dv
        vv = rule.v_step.eval()
        out.add('Integração por partes:', r'\int u\, dv = u\,v - \int v\, du', lvl)
        out.add('Escolhemos:', r'u = %s \Rightarrow du = %s\, d%s,\qquad dv = %s\, d%s \Rightarrow v = %s' % (L(u), L(diff(u, v)), L(v), L(dv), L(v), L(vv)), lvl)
        if rule.second_step is not None:
            out.add('Aplicando a fórmula, falta calcular:', r'\int %s\, d%s' % (L(rule.second_step.integrand), L(v)), lvl)
            irule(rule.second_step, out, lvl + 1)
        out.add('Resultado por partes:', I + ' = ' + L(res), lvl)
    elif name == 'CyclicPartsRule':
        out.add('Integração por partes duas vezes: a integral original reaparece, então isolamos ela como numa equação.', lvl=lvl)
        for pr in rule.parts_rules:
            out.add('Partes:', r'u = %s,\quad dv = %s\, d%s' % (L(pr.u), L(pr.dv), L(v)), lvl + 1)
        out.add('Isolando a integral:', I + ' = ' + L(res), lvl)
    elif name == 'RewriteRule':
        out.add('Reescrevendo o integrando de um jeito mais fácil de integrar:', L(f) + ' = ' + L(rule.rewritten), lvl)
        irule(rule.substep, out, lvl + 1)
    elif name == 'TrigSubstitutionRule':
        out.add('Substituição trigonométrica:', L(v) + ' = ' + L(rule.func), lvl)
        irule(rule.substep, out, lvl + 1)
        out.add('Voltando para %s:' % v, I + ' = ' + L(res), lvl)
    else:
        kids = []
        for fld in dataclasses.fields(rule):
            val = getattr(rule, fld.name)
            if isinstance(val, MI.Rule):
                kids.append(val)
            elif isinstance(val, (list, tuple)):
                kids += [q for q in val if isinstance(q, MI.Rule)]
        tx = RULE_TXT.get(name, 'Aplicando a regra de integração adequada:')
        out.add(tx, I + ' = ' + L(res), lvl)
        for k in kids:
            irule(k, out, lvl + 1)
    return res


def solve_integral(text, var=None, a=None, b=None):
    out = Out()
    s = text if isinstance(text, Basic) else text.strip()
    m = None if isinstance(s, Basic) else re.search(r'\s*d([a-z])\s*$', s)
    if m and not var:
        var = m.group(1)
        s = s[:m.start()]
    elif m:
        s = s[:m.start()]
    f0 = P(s, False)
    f = P(s)
    v = pick_var(f, var)
    definite = a not in (None, '') and b not in (None, '')
    if definite:
        A = a if isinstance(a, Basic) else P(str(a))
        B = b if isinstance(b, Basic) else P(str(b))
        out.add('Integral definida:', r'\int_{%s}^{%s} %s\, d%s' % (L(A), L(B), L(f0), L(v)))
        out.add('Primeiro achamos uma primitiva F(%s):' % v)
    else:
        out.add('Integral indefinida:', r'\int %s\, d%s' % (L(f0), L(v)))
    F = None
    try:
        rule = integral_steps(f, v)
        sub = Out()
        F = irule(rule, sub, 1 if definite else 0)
        out.steps += sub.steps
    except Exception:
        F = integrate(f, v)
        if isinstance(F, Integral) or F.has(Integral):
            if not definite:
                raise Falha('Esta integral não tem primitiva em termos de funções elementares.')
            F = None
            out.add('Esta integral não tem primitiva elementar; calculamos o valor diretamente.')
        else:
            out.add('Calculando a primitiva pelo motor simbólico (sem passos detalhados para este tipo):', r'\int %s\, d%s = %s' % (L(f), L(v), L(F)))
    if F is not None:
        Fs = simplify(F)
        if Fs != F and len(str(Fs)) < len(str(F)):
            out.add('Simplificando a primitiva:', 'F(%s) = %s' % (L(v), L(Fs)))
            F = Fs
    if not definite:
        out.add('Somando a constante de integração C:', r'\int %s\, d%s = %s + C' % (L(f0), L(v), L(F)))
        return out, L(F) + ' + C', txt(F) + ' + C', [(pstr(f), 'f(x)'), (pstr(F), 'primitiva F(x)')]
    if F is not None and A.is_finite and B.is_finite:
        FA, FB = simplify(F.subs(v, A)), simplify(F.subs(v, B))
        val = simplify(FB - FA)
        out.add('Teorema Fundamental do Cálculo: F(b) − F(a).',
                r'\left[%s\right]_{%s}^{%s} = (%s) - (%s) = %s' % (L(F), L(A), L(B), L(FB), L(FA), L(val)))
    else:
        val = simplify(integrate(f, (v, A, B)))
        if F is not None:
            out.add('Limite de integração infinito (integral imprópria): calculamos o limite de F nos extremos.', r'= %s' % L(val))
        else:
            out.add('Valor:', L(val))
    ap = approx(val)
    if ap:
        out.add('Valor aproximado:', r'\approx ' + ap)
    return out, L(val), txt(val), [(pstr(f), 'f(x)')]


# ---------------------------------------------------------------- Limites
def parse_point(p):
    if isinstance(p, Basic):
        return p, ('-' if p == oo else '+' if p == -oo else '+-')
    p = str(p).strip().replace(' ', '')
    d = '+-'
    if p.endswith('+') and len(p) > 1:
        d, p = '+', p[:-1]
    elif p.endswith('-') and len(p) > 1 and p not in ('-',):
        d, p = '-', p[:-1]
    if p in ('inf', '+inf', 'oo', '+oo', '∞', '+∞', 'infinito'):
        return oo, '-'
    if p in ('-inf', '-oo', '-∞', '-infinito'):
        return -oo, '+'
    return P(p), d


def solve_limit(text, var=None, point='0'):
    out = Out()
    f0 = P(text, False)
    f = P(text)
    v = pick_var(f, var)
    a, d = parse_point(point)
    arrow = L(a) + ('^{+}' if d == '+' and a.is_finite else '^{-}' if d == '-' and a.is_finite else '')
    LIM = r'\lim_{%s \to %s}' % (L(v), arrow)
    out.add('Limite:', LIM + ' ' + L(f0))
    ref = limit(f, v, a, d) if d != '+-' else limit(f, v, a, '+-')
    cur = f
    done = False
    for it in range(5):
        num, den = fraction(together(cur))
        if a.is_finite:
            nv, dv = simplify(num.subs(v, a)), simplify(den.subs(v, a))
        else:
            nv, dv = limit(num, v, a), limit(den, v, a)
        if a.is_finite and dv != 0 and dv.is_finite and nv.is_finite and it == 0:
            out.add('Substituição direta: trocamos %s por %s.' % (v, L(a)), LIM + ' ' + L(cur) + ' = ' + L(simplify(nv / dv)))
            done = True
            break
        zero_zero = (nv == 0 and dv == 0)
        inf_inf = (not nv.is_finite and not dv.is_finite and nv != nan and dv != nan)
        if it > 0 and dv != 0 and dv.is_finite and nv.is_finite:
            out.add('Agora a substituição funciona:', LIM + ' ' + L(cur) + ' = ' + L(simplify(nv / dv)))
            done = True
            break
        if zero_zero or inf_inf:
            out.add('Substituindo, aparece a indeterminação %s.' % ('0/0' if zero_zero else '∞/∞'),
                    r'\frac{%s}{%s}' % ('0' if zero_zero else r'\infty', '0' if zero_zero else r'\infty'))
            if zero_zero and it == 0:
                c = cancel(cur)
                cn, cd = fraction(c)
                if c != cur and cd.subs(v, a) != 0 and cd.subs(v, a).is_finite:
                    out.add('Fatorando e cancelando o fator comum:', L(factor(num)) + r' \big/ ' + L(factor(den)) + ' = ' + L(c))
                    cur = c
                    continue
            dn, dd = diff(num, v), diff(den, v)
            out.add("Regra de L'Hôpital: derivamos numerador e denominador separadamente.",
                    LIM + r' \frac{%s}{%s} = ' % (L(num), L(den)) + LIM + r' \frac{%s}{%s}' % (L(dn), L(dd)))
            cur = simplify(dn / dd)
            continue
        if a.is_finite and dv == 0 and nv != 0:
            out.add('O denominador vai a zero e o numerador não: o limite vai para infinito. Verificamos os limites laterais.')
            lm, lp = limit(f, v, a, '-'), limit(f, v, a, '+')
            out.add('Laterais:', r'\lim_{%s \to %s^-} = %s,\qquad \lim_{%s \to %s^+} = %s' % (L(v), L(a), L(lm), L(v), L(a), L(lp)))
            if d == '+-' and lm != lp:
                out.add('Os limites laterais são diferentes, então o limite não existe.')
                return out, r'\nexists', 'não existe', [(pstr(f), 'f(x)')]
            done = True
            break
        break
    if not done:
        out.add('Calculando o limite (formas notáveis / comportamento assintótico):', LIM + ' ' + L(f) + ' = ' + L(ref))
    if ref in (zoo, nan) or isinstance(ref, AccumBounds):
        out.add('O limite não existe (a função não se aproxima de um único valor).')
        return out, r'\nexists', 'não existe', [(pstr(f), 'f(x)')]
    out.add('Resultado:', LIM + ' ' + L(f0) + ' = ' + L(ref))
    return out, L(ref), txt(ref), [(pstr(f), 'f(x)')]


# ---------------------------------------------------------------- EDOs
HINT_PT = {
    'separable': 'equação separável', '1st_linear': 'equação linear de 1ª ordem', 'Bernoulli': 'equação de Bernoulli',
    '1st_exact': 'equação exata', 'nth_linear_constant_coeff_homogeneous': 'linear homogênea com coeficientes constantes',
    'nth_linear_constant_coeff_undetermined_coefficients': 'linear com coeficientes constantes (não homogênea)',
    'nth_linear_constant_coeff_variation_of_parameters': 'linear com coeficientes constantes (variação de parâmetros)',
    '1st_homogeneous_coeff_best': 'equação homogênea de 1ª ordem', 'nth_linear_euler_eq_homogeneous': 'equação de Euler-Cauchy',
    'Riccati_special_minus2': 'equação de Riccati', 'factorable': 'equação fatorável', 'nth_algebraic': 'equação algébrica',
    'Liouville': 'equação de Liouville', 'almost_linear': 'quase linear', 'lie_group': 'resolvida por simetrias de Lie',
    '2nd_power_series_ordinary': 'série de potências',
}


def Lode(e):
    rep = {yf.diff(x, k): Symbol('y' + "'" * k) for k in range(4, 0, -1)}
    return L(e.subs(rep).subs(yf, Symbol('y')))


PRIO = ['nth_linear_constant_coeff_homogeneous', 'nth_linear_constant_coeff_undetermined_coefficients',
        'nth_linear_constant_coeff_variation_of_parameters', 'separable', '1st_linear', 'Bernoulli', '1st_exact',
        'nth_linear_euler_eq_homogeneous', '1st_homogeneous_coeff_best']


def ode_prep(s):
    s = prep(s)
    s = s.replace("d2y/dx2", 'Y2').replace('dy/dx', 'Y1')
    s = s.replace("y''''", 'Y4').replace("y'''", 'Y3').replace("y''", 'Y2').replace("y'", 'Y1')
    s = re.sub(r'\by\s*\(\s*x\s*\)', 'Y0', s)
    KNOWN = set(LD) | {'sin', 'cos', 'tan', 'exp', 'log', 'sqrt', 'sinh', 'cosh', 'tanh', 'pi', 'oo', 'Abs', 'LOG10', 'asin', 'acos', 'atan'}

    def fix(m):
        w = m.group(0)
        if 'y' not in w or w in KNOWN or (m.end() < len(s) and s[m.end()] == '('):
            return w
        return '*'.join('Y0' if c == 'y' else c for c in w)
    return re.sub(r'(?<![A-Za-z_])[a-z]+', fix, s)


def solve_ode(text, ics_text=''):
    out = Out()
    parts = [p.strip() for p in re.split(r';', text) if p.strip()]
    main = parts[0]
    extra_ics = ';'.join(p for p in parts[1:])
    ics_all = ';'.join(q for q in [extra_ics, ics_text or ''] if q)
    ms = ode_prep(main)
    if '=' in ms:
        a, b = ms.split('=', 1)
        eq = Eq(parse_expr(a, local_dict=LD, transformations=TR), parse_expr(b, local_dict=LD, transformations=TR))
    else:
        eq = Eq(parse_expr(ms, local_dict=LD, transformations=TR), 0)
    order = ode_order(eq, yf)
    if order < 1:
        raise Falha("Não encontrei derivadas de y. Escreva com y', y'' (ex.: y'' + y = 0).")
    out.add('Equação diferencial de ordem %d:' % order, Lode(eq.lhs) + ' = ' + Lode(eq.rhs))
    hints = classify_ode(eq, yf)
    main_hint = next((h for h in PRIO if h in hints), None) or next((h for h in hints if not h.endswith('_Integral')), hints[0] if hints else '')
    out.add('Classificação: ' + HINT_PT.get(main_hint, main_hint.replace('_', ' ')) + '.')
    expr = expand(eq.lhs - eq.rhs)
    Y = Symbol('Y')
    if 'nth_linear_constant_coeff_homogeneous' in hints or 'nth_linear_constant_coeff_undetermined_coefficients' in hints or 'nth_linear_constant_coeff_variation_of_parameters' in hints:
        coeffs = []
        rest = expr
        for k in range(order, -1, -1):
            term = yf.diff(x, k) if k else yf
            ck = expr.coeff(term)
            coeffs.append((k, ck))
            rest = rest - ck * term
        rest = simplify(rest)
        char = sum(ck * r ** k for k, ck in coeffs)
        out.add('Equação característica (troque cada derivada y⁽ᵏ⁾ por rᵏ):', L(char) + ' = 0')
        rts = roots(Poly(char, r))
        out.add('Raízes:', ',\\ '.join('r = ' + L(q) + (r'\ \text{(multiplicidade %d)}' % m if m > 1 else '') for q, m in rts.items()))
        if all(q.is_real for q in rts):
            if all(m == 1 for m in rts.values()):
                out.add('Raízes reais distintas: cada raiz r gera um termo C·e^{rx}.')
            else:
                out.add('Raiz repetida: os termos ganham um fator x (C₁ + C₂x)e^{rx}.')
        else:
            out.add('Raízes complexas α ± βi: geram e^{αx}(C₁ cos βx + C₂ sen βx).')
        if rest != 0:
            out.add('Como o lado direito não é zero, somamos uma solução particular (método dos coeficientes a determinar):', r'y = y_h + y_p')
    elif order == 1 and 'separable' in hints:
        try:
            rhs = solve(eq, yf.diff(x))[0].subs(yf, Y)
            sep = separatevars(rhs, symbols=[x, Y], dict=True)
            if sep:
                fx = sep['coeff'] * sep[x]
                gy = sep[Y]
                out.add('Escrevemos como dy/dx = f(x)·g(y) e separamos as variáveis:', r'\frac{dy}{%s} = %s\, dx' % (L(gy.subs(Y, Symbol('y'))), L(fx)))
                Iy = integrate(1 / gy, Y).subs(Y, Symbol('y'))
                Ix = integrate(fx, x)
                out.add('Integrando os dois lados:', r'\int \frac{dy}{%s} = \int %s\, dx \;\Rightarrow\; %s = %s + C' % (L(gy.subs(Y, Symbol('y'))), L(fx), L(Iy), L(Ix)))
        except Exception:
            pass
    elif order == 1 and '1st_linear' in hints:
        try:
            rhs = expand(solve(eq, yf.diff(x))[0])
            Pp = -rhs.coeff(yf)
            Q = simplify(rhs + Pp * yf)
            out.add('Forma padrão y′ + P(x)·y = Q(x):', r'P(x) = %s,\qquad Q(x) = %s' % (L(Pp), L(Q)))
            mu = simplify(exp(integrate(Pp, x)))
            out.add('Fator integrante:', r'\mu(x) = e^{\int P(x)\,dx} = %s' % L(mu))
            out.add('Multiplicando tudo por μ, o lado esquerdo vira a derivada de μ·y:', r'\left(%s\, y\right)^\prime = %s' % (L(mu), L(simplify(mu * Q))))
            out.add('Integrando e isolando y:', r'y = \frac{1}{%s}\left(\int %s\, dx + C\right)' % (L(mu), L(simplify(mu * Q))))
        except Exception:
            pass
    ics = {}
    ics_parts = []
    for m in re.finditer(r"(y'*)\s*\(\s*([^)]+)\)\s*=\s*([^,;]+)", prep(ics_all)):
        k = len(m.group(1)) - 1
        pt, val = P(m.group(2)), P(m.group(3))
        ics[(yf.diff(x, k) if k else yf).subs(x, pt)] = val
        ics_parts.append("y%s(%s) = %s" % ("'" * k, L(pt), L(val)))
    ics_tex = r',\quad '.join(ics_parts)
    sol = dsolve(eq, yf)
    sols = sol if isinstance(sol, list) else [sol]
    out.add('Solução geral:', r',\quad '.join('y = ' + L(s_.rhs) for s_ in sols))
    plots = []
    if ics:
        out.add('Aplicando as condições iniciais:', ics_tex)
        sol = dsolve(eq, yf, ics=ics)
        sols = sol if isinstance(sol, list) else [sol]
        out.add('Solução particular:', r',\quad '.join('y = ' + L(s_.rhs) for s_ in sols))
        plots = [(pstr(s_.rhs), 'solução particular') for s_ in sols]
    if not ics:
        for s_ in sols:
            cs = {c: 1 for c in s_.rhs.free_symbols if c.name.startswith('C')}
            plots.append((pstr(s_.rhs.subs(cs)), 'solução com constantes = 1'))
    res = r',\quad '.join('y = ' + L(s_.rhs) for s_ in sols)
    return out, res, '; '.join('y = ' + txt(s_.rhs) for s_ in sols), plots


# ---------------------------------------------------------------- Automático
def auto(text):
    t = text.strip()
    low = t.lower()
    if re.search(r"y'|y′|dy/dx", t):
        return 'ode', solve_ode(t)
    m = re.match(r"lim\s*_?\s*\{?\s*\(?\s*([a-z])\s*(?:->|→|to|tende a)\s*([^\s})]+)\s*\)?\s*\}?\s*(.+)$", t, re.I)
    if m:
        return 'limit', solve_limit(m.group(3), m.group(1), m.group(2))
    m = re.match(r"(?:d/d([a-z])|derivada\s*(?:de)?)\s*(.+)$", t, re.I)
    if m:
        return 'derivative', solve_derivative(m.group(2), m.group(1))
    m = re.match(r"(?:∫|integral\s*(?:de)?|int\s)\s*(?:_\{?([^}\^\s]+)\}?\s*\^\{?([^}\s]+)\}?)?\s*(.+)$", t, re.I)
    if m:
        body, a, b = m.group(3), m.group(1), m.group(2)
        mm = re.search(r'\s+(?:de|from)\s+(\S+)\s+(?:a|até|ate|to)\s+(\S+)\s*$', body)
        if mm:
            a, b, body = mm.group(1), mm.group(2), body[:mm.start()]
        return 'integral', solve_integral(body, None, a, b)
    if ('\n' in t or ';' in t) and t.count('=') >= 2:
        return 'system', solve_system(t)
    if re.search(r'<|>|≤|≥', t):
        return 'inequality', solve_inequality(t)
    if '=' in t:
        return 'equation', solve_equation(t)
    return 'simplify', simplify_expr(t)


def from_latex(tex):
    try:
        from sympy.parsing.latex import parse_latex
    except Exception:
        raise Falha('Leitor de LaTeX indisponível.')
    t = re.sub(r'\\log(?!_)', r'\\log_{10}', tex)
    t = t.replace('\\dfrac', '\\frac').replace('\\tfrac', '\\frac').replace('\\,', ' ').replace('\\;', ' ').replace('\\!', '')
    t = re.sub(r'\\(sen|tg)\b', lambda m: '\\sin' if m.group(1) == 'sen' else '\\tan', t)
    if '\\pm' in t:
        raise Falha('A fórmula tem ± (duas expressões); escreva só uma delas para calcular.')
    try:
        e = parse_latex(t)
    except Exception:
        raise Falha('Não consegui interpretar esta fórmula para calcular.')
    return e.subs({Symbol('e'): E, Symbol('pi'): pi})


def formula_function(e):
    out = Out()
    y_, rhs = e.lhs, e.rhs
    fs = list(rhs.free_symbols)
    out.add('Fórmula:', L(y_) + ' = ' + L(rhs))
    r2 = simplify(rhs)
    if not fs:
        val = r2
        out.add('Calculando o valor:', L(y_) + ' = ' + L(val))
        ap = approx(val)
        if ap:
            out.add('Valor aproximado:', L(y_) + r' \approx ' + ap)
        return out, L(y_) + ' = ' + L(val), '%s = %s' % (y_, txt(val)), []
    v = fs[0]
    out.add('A fórmula define %s em função de %s:' % (y_, v), L(y_) + '(' + L(v) + ') = ' + L(r2))
    if r2 != rhs:
        out.add('Simplificando:', L(y_) + ' = ' + L(r2))
    try:
        d = simplify(diff(r2, v))
        out.add('Taxa de variação (derivada) de %s em relação a %s:' % (y_, v), r'\frac{d%s}{d%s} = %s' % (L(y_), L(v), L(d)))
    except Exception:
        pass
    try:
        z = [q for q in solve(r2, v) if q.is_real]
        if z and len(z) <= 6:
            out.add('Onde %s = 0:' % y_, r',\ '.join(L(v) + ' = ' + L(q) for q in z))
    except Exception:
        pass
    return out, L(y_) + ' = ' + L(r2), '%s = %s' % (y_, txt(r2)), [(pstr(r2), '%s(%s)' % (y_, v))]


def solve_latex(tex):
    e = from_latex(tex)
    if isinstance(e, Integral):
        lim = e.limits[0]
        if len(lim) == 3:
            return 'integral', solve_integral(e.function, str(lim[0]), lim[1], lim[2])
        return 'integral', solve_integral(e.function, str(lim[0]))
    if isinstance(e, Limit):
        f, v, a, d = e.args
        d = str(d)
        return 'limit', solve_limit(f, str(v), a if d == '+-' else str(a) + d)
    if isinstance(e, Derivative):
        v, n = e.variable_count[0]
        return 'derivative', solve_derivative(e.expr, str(v), int(n))
    if isinstance(e, Equality) and isinstance(e.lhs, Symbol) and e.lhs not in e.rhs.free_symbols and len(e.rhs.free_symbols) <= 1:
        return 'function', formula_function(e)
    if isinstance(e, Equality):
        return 'equation', solve_equation(e)
    if isinstance(e, Relational):
        return 'inequality', solve_inequality(e)
    return 'simplify', simplify_expr(e)


def plot_list(plots):
    out, seen = [], set()
    for p in plots:
        src, lab = (p, '') if isinstance(p, str) or p is None else p
        if src and src != '0' and src not in seen:
            seen.add(src)
            out.append({'src': src, 'label': lab})
    return out


def run(req_json):
    req = json.loads(req_json)
    k = req.get('kind', 'auto')
    tx = req.get('text', '')
    try:
        if k == 'auto':
            k, res = auto(tx)
        elif k == 'latex':
            k, res = solve_latex(req.get('latex', ''))
        elif k == 'equation':
            res = solve_inequality(tx, req.get('var') or None) if re.search(r'<|>|≤|≥', tx) else solve_equation(tx, req.get('var') or None)
        elif k == 'system':
            res = solve_system(tx)
        elif k in ('simplify', 'expand', 'factor'):
            res = simplify_expr(tx, 'auto' if k == 'simplify' else k)
        elif k == 'derivative':
            res = solve_derivative(tx, req.get('var') or None, req.get('order') or 1)
        elif k == 'integral':
            res = solve_integral(tx, req.get('var') or None, req.get('a'), req.get('b'))
        elif k == 'limit':
            res = solve_limit(tx, req.get('var') or None, req.get('point') or '0')
        elif k == 'ode':
            res = solve_ode(tx, req.get('ics') or '')
        else:
            raise Falha('Tipo desconhecido.')
        out, ans_tex, ans_txt, plots = res
        return json.dumps({'ok': True, 'kind': k, 'steps': out.steps, 'answer': ans_tex, 'text': ans_txt,
                           'plots': plot_list(plots)})
    except Falha as e:
        return json.dumps({'ok': False, 'error': str(e)})
    except Exception as e:
        return json.dumps({'ok': False, 'error': 'Não consegui resolver: ' + (str(e)[:200] or type(e).__name__)})
