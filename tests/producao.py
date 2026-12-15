"""Teste de fumaça na versão publicada (Vercel).

Roda os 8 casos com os gabaritos oficiais, confere o service worker, o wasm,
o console e o layout mobile. Uso: python3 tests/producao.py [url]
"""
import ast
import os
import sys

from playwright.sync_api import sync_playwright

AQUI = os.path.dirname(os.path.abspath(__file__))
BASE = (sys.argv[1] if len(sys.argv) > 1 else 'https://ova-39-sql-detective-normalizer.vercel.app/').rstrip('/') + '/'
SHOTS = os.path.join(AQUI, '..', 'shots')
os.makedirs(SHOTS, exist_ok=True)

# Gabaritos lidos do e2e.py sem executá-lo (o módulo roda os testes ao ser importado).
with open(os.path.join(AQUI, 'e2e.py'), encoding='utf-8') as arquivo:
    arvore = ast.parse(arquivo.read())
GABARITOS = next(ast.literal_eval(no.value) for no in arvore.body
                 if isinstance(no, ast.Assign) and any(getattr(t, 'id', None) == 'GABARITOS' for t in no.targets))

resultados = []
erros_console = []


def checar(nome, condicao, detalhe=''):
    resultados.append((nome, bool(condicao), detalhe))
    print(('OK    ' if condicao else 'FALHA ') + nome + (f' — {detalhe}' if detalhe else ''))


def abrir_caso(pagina, slug):
    pagina.evaluate(f"window.location.hash = '#caso/{slug}'")
    pagina.wait_for_selector('.cm-content', timeout=15000)
    pagina.wait_for_function(
        "() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Executar'));"
        ' return Boolean(b) && !b.disabled }',
        timeout=20000,
    )
    pagina.wait_for_timeout(150)


def digitar(pagina, sql):
    editor = pagina.locator('.cm-content')
    editor.click()
    pagina.keyboard.press('Control+A')
    pagina.keyboard.insert_text(sql)
    pagina.wait_for_timeout(150)


def executar(pagina):
    pagina.click('button:has-text("Executar")')
    pagina.wait_for_timeout(700)


with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    contexto = navegador.new_context(viewport={'width': 1440, 'height': 1000})
    pagina = contexto.new_page()
    pagina.on('console', lambda m: erros_console.append(m.text) if m.type == 'error' else None)
    pagina.on('pageerror', lambda e: erros_console.append(str(e)))

    pagina.goto(BASE, wait_until='networkidle')
    pagina.wait_for_selector('text=Os oito casos', timeout=20000)
    corpo = pagina.locator('body').inner_text()
    checar('produção: página inicial carrega', 'Os oito casos' in corpo)

    wasm = pagina.request.get(BASE + 'sql-wasm.wasm')
    checar('produção: wasm com application/wasm', wasm.headers.get('content-type') == 'application/wasm',
           f'{wasm.status} {wasm.headers.get("content-type", "")}')
    sw = pagina.request.get(BASE + 'sw.js')
    checar('produção: service worker v2', 'ova39-v2' in sw.text(), str(sw.status))

    for slug, sql in GABARITOS.items():
        abrir_caso(pagina, slug)
        digitar(pagina, sql)
        executar(pagina)
        try:
            pagina.wait_for_selector('text=Caso encerrado!', timeout=12000)
            ok = True
        except Exception:  # noqa: BLE001
            ok = False
        checar(f'produção: caso {slug} aceita o gabarito', ok,
               '' if ok else pagina.locator('body').inner_text()[:160].replace('\n', ' '))

    abrir_caso(pagina, 'rastro-das-22h')
    corpo = pagina.locator('body').inner_text()
    checar('produção: caso 3 explica a ligação pelo login', 'login' in corpo.lower())
    pagina.screenshot(path=os.path.join(SHOTS, 'producao-caso3.png'), full_page=True)

    celular = navegador.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    movel = celular.new_page()
    for rota, nome in [('', 'início'), ('#normalizacao', 'normalização'), ('#ranking', 'ranking'),
                       ('#professor', 'professor'), ('#caso/prateleira-vazia', 'caso')]:
        movel.goto(BASE + rota, wait_until='networkidle')
        movel.wait_for_timeout(800)
        excesso = movel.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
        checar(f'produção mobile: {nome} sem rolagem horizontal', excesso <= 1, f'excesso {excesso}px')
    celular.close()

    checar('produção: console sem erros', not erros_console, ' | '.join(erros_console[:3]))
    navegador.close()

falhas = [r for r in resultados if not r[1]]
print(f'\n{len(resultados) - len(falhas)}/{len(resultados)} verificações OK')
sys.exit(1 if falhas else 0)
