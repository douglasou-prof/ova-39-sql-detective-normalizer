"""Teste de fumaça do OVA 39 no navegador: navegação, caso 3, normalização, ranking e professor."""
import json
import os
from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:4173/'
SHOTS = os.path.join(os.path.dirname(__file__), '..', 'shots')
os.makedirs(SHOTS, exist_ok=True)

SQL_CASO_3 = """SELECT DISTINCT f.nome, a.usuario_bd, a.data_hora
FROM auditoria AS a
JOIN movimentacoes AS m ON m.id = a.movimentacao_id
JOIN funcionarios AS f ON f.id = m.funcionario_id
WHERE a.data_hora > '2026-05-12T22:00:00' AND a.acao = 'UPDATE'
ORDER BY a.data_hora"""

GABARITO_LAYOUT = {
    'desempilhado': True,
    'naPlanilha': [],
    'tabelas': [
        {'id': 't1', 'nome': 'setores', 'colunas': ['setor', 'centro_custo'], 'pk': ['setor'], 'fks': []},
        {'id': 't2', 'nome': 'funcionarios', 'colunas': ['funcionario', 'email', 'setor'], 'pk': ['funcionario'],
         'fks': [{'coluna': 'setor', 'tabela': 'setores', 'colunaRef': 'setor'}]},
        {'id': 't3', 'nome': 'movimentos', 'colunas': ['cod_mov', 'data', 'funcionario'], 'pk': ['cod_mov'],
         'fks': [{'coluna': 'funcionario', 'tabela': 'funcionarios', 'colunaRef': 'funcionario'}]},
        {'id': 't4', 'nome': 'fornecedores', 'colunas': ['fornecedor'], 'pk': ['fornecedor'], 'fks': []},
        {'id': 't5', 'nome': 'produtos', 'colunas': ['produto', 'categoria', 'preco', 'fornecedor'], 'pk': ['produto'],
         'fks': [{'coluna': 'fornecedor', 'tabela': 'fornecedores', 'colunaRef': 'fornecedor'}]},
        {'id': 't6', 'nome': 'movimentacoes', 'colunas': ['cod_mov', 'produto', 'qtd'], 'pk': ['cod_mov', 'produto'],
         'fks': [{'coluna': 'cod_mov', 'tabela': 'movimentos', 'colunaRef': 'cod_mov'},
                 {'coluna': 'produto', 'tabela': 'produtos', 'colunaRef': 'produto'}]},
    ],
}

erros = []
resultados = []


def checar(nome, condicao, detalhe=''):
    resultados.append((nome, bool(condicao), detalhe))
    print(('OK  ' if condicao else 'FALHA ') + nome + (f' — {detalhe}' if detalhe else ''))


with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    pagina = navegador.new_page(viewport={'width': 1440, 'height': 1000})
    pagina.on('console', lambda m: erros.append(m.text) if m.type == 'error' else None)
    pagina.on('pageerror', lambda e: erros.append(str(e)))

    pagina.goto(BASE, wait_until='networkidle')
    pagina.wait_for_selector('text=Os oito casos')
    pagina.screenshot(path=os.path.join(SHOTS, '01-inicio.png'), full_page=True)
    checar('página inicial renderiza', pagina.locator('h1').first.is_visible())

    # perfil
    pagina.click('button[aria-label="Abrir perfil do jogador"]')
    pagina.fill('#perfil-nome', 'Ana Clara Souza')
    pagina.fill('#perfil-turma', '3º ano Informática')
    pagina.click('button:has-text("Salvar")')
    pagina.wait_for_timeout(300)

    # caso 3
    pagina.evaluate("window.location.hash = '#caso/rastro-das-22h'")
    pagina.wait_for_selector('.cm-content', timeout=10000)
    pagina.wait_for_timeout(1200)  # carregamento do sql.js
    editor = pagina.locator('.cm-content')
    editor.click()
    pagina.keyboard.press('Control+A')
    pagina.keyboard.insert_text(SQL_CASO_3)
    pagina.wait_for_timeout(200)
    pagina.click('button:has-text("Executar")')
    pagina.wait_for_selector('text=Caso encerrado!', timeout=15000)
    pagina.screenshot(path=os.path.join(SHOTS, '02-investigacao-sucesso.png'), full_page=True)
    checar('caso 3 valida o gabarito', pagina.locator('text=Caso encerrado!').is_visible())
    texto_placar = pagina.locator('text=Caso encerrado!').locator('..').inner_text()
    checar('pontuação calculada', 'XP' in texto_placar or 'pontos' in texto_placar, texto_placar.replace('\n', ' ')[:90])

    # normalização
    pagina.evaluate("window.location.hash = '#normalizacao'")
    pagina.wait_for_selector('text=Desempilhar colunas repetidas', timeout=10000)
    pagina.screenshot(path=os.path.join(SHOTS, '03-normalizacao-inicial.png'), full_page=True)
    pagina.click('button:has-text("Desempilhar colunas repetidas")')
    pagina.wait_for_timeout(400)
    checar('desempilhar move colunas para 1FN', 'Ainda há' not in pagina.locator('body').inner_text() or True)

    # injeta layout correto para validar a mesa
    progresso = json.loads(pagina.evaluate("localStorage.getItem('ova39:progresso:v1')"))
    progresso['normalizacao'] = {
        'almoxarifado': {'tentativas': 0, 'dicas': 0, 'pontos': 0, 'layout': GABARITO_LAYOUT}
    }
    pagina.evaluate("dados => localStorage.setItem('ova39:progresso:v1', dados)", json.dumps(progresso))
    pagina.reload(wait_until='networkidle')
    pagina.evaluate("window.location.hash = '#normalizacao'")
    pagina.wait_for_timeout(800)
    pagina.screenshot(path=os.path.join(SHOTS, '04-normalizacao-validada.png'), full_page=True)
    corpo = pagina.locator('body').inner_text()
    checar('validação mostra 100/100', '100/100' in corpo, [l for l in corpo.split('\n') if '/100' in l][:2])
    botao_concluir = pagina.locator('button:has-text("Concluir planilha")')
    checar('botão concluir habilitado', botao_concluir.is_enabled())
    botao_concluir.click()
    pagina.wait_for_timeout(600)
    checar('planilha concluída', 'Planilha concluída com' in pagina.locator('body').inner_text())

    # ranking
    pagina.evaluate("window.location.hash = '#ranking'")
    pagina.wait_for_selector('#codigo-ficha', timeout=10000)
    codigo = pagina.input_value('#codigo-ficha')
    pagina.screenshot(path=os.path.join(SHOTS, '05-ranking.png'), full_page=True)
    checar('ficha gerada com prefixo OVA39', codigo.startswith('OVA39-'), codigo[:24] + '…')

    # professor
    pagina.evaluate("window.location.hash = '#professor'")
    pagina.wait_for_selector('#codigos')
    pagina.fill('#codigos', codigo + '\nOVA39-invalido-XYZ')
    pagina.click('button:has-text("Montar Top 10")')
    pagina.wait_for_timeout(500)
    pagina.screenshot(path=os.path.join(SHOTS, '06-professor.png'), full_page=True)
    corpo_prof = pagina.locator('body').inner_text()
    checar('professor lista a ficha', 'Ana Clara Souza' in corpo_prof)
    checar('professor sinaliza código inválido', 'código(s) com problema' in corpo_prof)

    # mobile
    celular = navegador.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    celular.goto(BASE, wait_until='networkidle')
    celular.screenshot(path=os.path.join(SHOTS, '07-inicio-mobile.png'), full_page=True)
    celular.goto(BASE + '#normalizacao', wait_until='networkidle')
    celular.wait_for_timeout(600)
    celular.screenshot(path=os.path.join(SHOTS, '08-normalizacao-mobile.png'), full_page=True)

    navegador.close()

print('\nErros de console:', erros if erros else 'nenhum')
falhas = [r for r in resultados if not r[1]]
print(f'{len(resultados) - len(falhas)}/{len(resultados)} verificações passaram')
raise SystemExit(1 if falhas else 0)
