"""Teste completo do OVA 39: navegação, os oito casos, dicas, esqueleto, raio-X,
normalização (1FN/2FN/3FN, PK, FK, DDL), ranking, área do professor, mobile e PWA.

Requer o build de produção servido em http://127.0.0.1:4173 (npx vite preview --port 4173).
"""
import base64
import json
import os

from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:4173/'
SHOTS = os.path.join(os.path.dirname(__file__), '..', 'shots')
os.makedirs(SHOTS, exist_ok=True)

GABARITOS = {
    'prateleira-vazia': """SELECT nome, codigo, preco_unitario
FROM produtos
WHERE categoria = 'Periféricos' AND preco_unitario > 100
ORDER BY preco_unitario DESC""",
    'plantao-noturno': """SELECT id, produto_id, funcionario_id, data_hora
FROM movimentacoes
WHERE data_hora BETWEEN '2026-05-12T22:00:00' AND '2026-05-12T23:59:59'
ORDER BY data_hora""",
    'rastro-das-22h': """SELECT DISTINCT f.nome, m.id AS movimentacao, a.data_hora
FROM auditoria AS a
JOIN movimentacoes AS m ON m.id = a.movimentacao_id
JOIN funcionarios AS f ON f.login = a.usuario_bd
WHERE a.data_hora > '2026-05-12T22:00:00' AND a.acao = 'UPDATE'
ORDER BY a.data_hora""",
    'quem-tirou': """SELECT f.nome, COUNT(*) AS total
FROM movimentacoes AS m
JOIN funcionarios AS f ON f.id = m.funcionario_id
WHERE m.tipo = 'SAIDA'
GROUP BY f.id, f.nome
ORDER BY total DESC, f.nome""",
    'categorias-alerta': """SELECT p.categoria, COUNT(*) AS saidas
FROM movimentacoes AS m
JOIN produtos AS p ON p.id = m.produto_id
WHERE m.tipo = 'SAIDA'
GROUP BY p.categoria
HAVING COUNT(*) >= 3
ORDER BY saidas DESC""",
    'top-consumo': """SELECT p.nome, SUM(m.quantidade) AS total
FROM movimentacoes AS m
JOIN produtos AS p ON p.id = m.produto_id
WHERE m.tipo = 'SAIDA'
GROUP BY p.nome
ORDER BY total DESC
LIMIT 5""",
    'conferencia-estoque': """SELECT p.nome, p.estoque_minimo,
       SUM(CASE WHEN m.tipo = 'ENTRADA' THEN m.quantidade ELSE -m.quantidade END) AS saldo
FROM produtos AS p
JOIN movimentacoes AS m ON m.produto_id = p.id
GROUP BY p.id, p.nome, p.estoque_minimo
HAVING SUM(CASE WHEN m.tipo = 'ENTRADA' THEN m.quantidade ELSE -m.quantidade END) < p.estoque_minimo
ORDER BY saldo ASC""",
    'relatorio-auditoria': """SELECT s.nome AS setor, SUM(m.quantidade * p.preco_unitario) AS total
FROM movimentacoes AS m
JOIN funcionarios AS f ON f.id = m.funcionario_id
JOIN setores AS s ON s.id = f.setor_id
JOIN produtos AS p ON p.id = m.produto_id
WHERE m.tipo = 'SAIDA' AND m.data_hora >= '2026-05-01' AND m.data_hora < '2026-06-01'
GROUP BY s.nome
HAVING SUM(m.quantidade * p.preco_unitario) > 500
ORDER BY total DESC""",
}

LAYOUTS = {
    'almoxarifado': {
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
    },
    'matriculas': {
        'desempilhado': True,
        'naPlanilha': [],
        'tabelas': [
            {'id': 'b1', 'nome': 'turnos', 'colunas': ['turno', 'sala'], 'pk': ['turno'], 'fks': []},
            {'id': 'b2', 'nome': 'alunos', 'colunas': ['aluno', 'turno'], 'pk': ['aluno'],
             'fks': [{'coluna': 'turno', 'tabela': 'turnos', 'colunaRef': 'turno'}]},
            {'id': 'b3', 'nome': 'disciplinas', 'colunas': ['disciplina', 'professor'], 'pk': ['disciplina'], 'fks': []},
            {'id': 'b4', 'nome': 'matriculas', 'colunas': ['aluno', 'disciplina', 'nota'], 'pk': ['aluno', 'disciplina'],
             'fks': [{'coluna': 'aluno', 'tabela': 'alunos', 'colunaRef': 'aluno'},
                     {'coluna': 'disciplina', 'tabela': 'disciplinas', 'colunaRef': 'disciplina'}]},
        ],
    },
    'clinica': {
        'desempilhado': True,
        'naPlanilha': [],
        'tabelas': [
            {'id': 'c1', 'nome': 'medicos', 'colunas': ['medico', 'especialidade'], 'pk': ['medico'], 'fks': []},
            {'id': 'c2', 'nome': 'consultas', 'colunas': ['consulta', 'data', 'paciente', 'convenio', 'medico'],
             'pk': ['consulta'], 'fks': [{'coluna': 'medico', 'tabela': 'medicos', 'colunaRef': 'medico'}]},
            {'id': 'c3', 'nome': 'procedimentos', 'colunas': ['consulta', 'procedimento', 'valor'],
             'pk': ['consulta', 'procedimento'],
             'fks': [{'coluna': 'consulta', 'tabela': 'consultas', 'colunaRef': 'consulta'}]},
        ],
    },
}

resultados = []
erros_console = []


def checar(nome, condicao, detalhe=''):
    resultados.append((nome, bool(condicao), detalhe))
    print(('OK    ' if condicao else 'FALHA ') + nome + (f' — {detalhe}' if detalhe else ''))


def fnv1a(texto):
    valor = 0x811C9DC5
    for byte in texto.encode('utf-8'):
        valor ^= byte
        valor = (valor * 0x01000193) & 0xFFFFFFFF
    return format(valor, '08x')[-4:].upper()


def ficha(nome, turma, xp, casos, estrelas, medalhas=0, data='2026-12-14'):
    dados = {'v': 1, 'n': nome, 't': turma, 'x': xp, 'c': casos, 'e': estrelas, 'm': medalhas, 'd': data}
    corpo = base64.urlsafe_b64encode(json.dumps(dados, ensure_ascii=False, separators=(',', ':')).encode('utf-8'))
    corpo = corpo.decode('ascii').rstrip('=')
    return f'OVA39-{corpo}-{fnv1a(corpo)}'


def abrir_caso(pagina, slug):
    pagina.evaluate('h => { window.location.hash = h }', f'#caso/{slug}')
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
    contexto = navegador.new_context(viewport={'width': 1440, 'height': 1000}, service_workers='block')
    pagina = contexto.new_page()
    pagina.on('console', lambda m: erros_console.append(m.text) if m.type == 'error' else None)
    pagina.on('pageerror', lambda e: erros_console.append(str(e)))

    # ---------------------------------------------------------------- início
    pagina.goto(BASE, wait_until='networkidle')
    pagina.wait_for_selector('text=Os oito casos')
    corpo = pagina.locator('body').inner_text()
    titulos = ['A prateleira vazia', 'Plantão noturno', 'O rastro das 22h', 'Quem tirou o quê',
               'Categorias em alerta', 'Top 5 do consumo', 'Conferência de estoque', 'Relatório da auditoria']
    checar('página inicial lista os oito casos', all(t in corpo for t in titulos))
    checar('progresso começa em 0/8', '0/8' in corpo)
    checar('página tem um único h1', pagina.locator('h1').count() == 1)
    pagina.screenshot(path=os.path.join(SHOTS, '01-inicio.png'), full_page=True)

    # ---------------------------------------------------------------- perfil
    pagina.click('button[aria-label="Abrir perfil do jogador"]')
    pagina.fill('#perfil-nome', 'Ana Clara Souza')
    pagina.fill('#perfil-turma', '3º ano Informática')
    pagina.click('button:has-text("Salvar")')
    pagina.wait_for_timeout(300)
    checar('perfil salva o nome no cabeçalho', 'Ana Clara' in pagina.locator('body').inner_text())

    # ---------------------------------------------------------------- sobre
    pagina.click('button[aria-label="Sobre o OVA"]')
    pagina.wait_for_timeout(300)
    checar('modal Sobre abre com privacidade', 'Privacidade:' in pagina.locator('body').inner_text())
    pagina.keyboard.press('Escape')
    pagina.wait_for_timeout(300)
    checar('modal Sobre fecha com Esc', 'Privacidade:' not in pagina.locator('body').inner_text())

    # ---------------------------------------------------------------- caso 1: erros guiados
    abrir_caso(pagina, 'prateleira-vazia')
    checar('caso 1 mostra a pergunta com colunas', 'Mostre nome, código e preço' in pagina.locator('body').inner_text())

    digitar(pagina, 'SELECT * FROM produtos WHERE preco_unitario > 100')
    executar(pagina)
    checar('recusa SELECT * com explicação', 'Troque o asterisco' in pagina.locator('body').inner_text())

    pagina.click('button:has-text("Pedir dica 1")')
    pagina.wait_for_timeout(200)
    checar('dica 1 é liberada', 'Você só precisa de uma tabela' in pagina.locator('body').inner_text())
    checar('contador de dicas mostra 1/3', '1/3' in pagina.locator('body').inner_text())

    pagina.click('button:has-text("Esqueleto")')
    pagina.wait_for_timeout(200)
    checar('esqueleto escreve as tabelas do caso', 'Tabelas deste caso' in pagina.locator('.cm-content').inner_text())

    pagina.click('button:has-text("Limpar")')
    pagina.wait_for_timeout(200)
    checar('limpar reinicia o editor', 'A prateleira vazia' in pagina.locator('.cm-content').inner_text())

    digitar(pagina, GABARITOS['prateleira-vazia'])
    executar(pagina)
    pagina.wait_for_selector('text=Caso encerrado!', timeout=10000)
    corpo = pagina.locator('body').inner_text()
    checar('caso 1 é aceito', 'Caso encerrado!' in corpo)
    checar('pontuação desconta erro e dica (83 XP)', '83 XP' in corpo)
    checar('resultado mostra as duas linhas', 'Webcam Full HD' in corpo and 'Headset USB' in corpo)
    pagina.click('button:has-text("Raio-X da consulta")')
    pagina.wait_for_timeout(300)
    plano = pagina.locator('body').inner_text()
    checar('raio-X mostra o plano de execução', 'SCAN' in plano or 'SEARCH' in plano)
    pagina.screenshot(path=os.path.join(SHOTS, '02-investigacao.png'), full_page=True)

    # ---------------------------------------------------------------- casos 2 a 8
    for slug in ['plantao-noturno', 'rastro-das-22h', 'quem-tirou', 'categorias-alerta',
                 'top-consumo', 'conferencia-estoque', 'relatorio-auditoria']:
        abrir_caso(pagina, slug)
        digitar(pagina, GABARITOS[slug])
        executar(pagina)
        try:
            pagina.wait_for_selector('text=Caso encerrado!', timeout=10000)
            ok = True
        except Exception:  # noqa: BLE001
            ok = False
        checar(f'caso {slug} é aceito', ok, '' if ok else pagina.locator('body').inner_text()[:180].replace('\n', ' '))

    # ---------------------------------------------------------------- início com tudo feito
    pagina.evaluate("window.location.hash = '#casos'")
    pagina.wait_for_timeout(500)
    corpo = pagina.locator('body').inner_text()
    checar('início mostra 8/8 casos', '8/8' in corpo)
    checar('medalha de auditor aparece', 'Auditor' in corpo)
    checar('XP acumulado confere (783)', '783' in corpo)

    # ---------------------------------------------------------------- normalização: interação
    pagina.evaluate("window.location.hash = '#normalizacao'")
    pagina.wait_for_selector('text=Desempilhar colunas repetidas', timeout=10000)
    pagina.click('button:has-text("Desempilhar colunas repetidas")')
    pagina.wait_for_timeout(400)
    corpo = pagina.locator('body').inner_text()
    checar('desempilhar remove o grupo repetitivo', 'Grupo repetitivo' not in corpo)
    checar('planilha em 1FN tem 11 colunas', '11 coluna(s)' in corpo)

    pagina.click('button:has-text("Nova tabela")')
    pagina.wait_for_timeout(300)
    pagina.locator('thead button:text-is("setor")').click()
    pagina.locator('thead button:text-is("centro_custo")').click()
    pagina.select_option('select[aria-label="Destino das colunas selecionadas"]', label='tabela_1')
    pagina.click('button:has-text("Mover")')
    pagina.wait_for_timeout(300)
    pagina.fill('input[aria-label="Nome da tabela"]', 'setores')
    pagina.wait_for_timeout(200)
    checar('mover colunas cria a tabela', 'setores' in pagina.locator('body').inner_text())

    pagina.locator('button[title="Definir como chave primária"]').first.click()
    pagina.wait_for_timeout(200)
    checar('definir PK marca a coluna', pagina.locator('button[title="Remover chave primária"]').count() == 1)
    pagina.locator('button[title="Remover chave primária"]').click()
    pagina.wait_for_timeout(200)
    checar('remover PK desmarca a coluna', pagina.locator('button[title="Remover chave primária"]').count() == 0)

    pagina.click('button[aria-label="Remover tabela setores"]')
    pagina.wait_for_timeout(300)
    checar('remover tabela devolve colunas à planilha', '11 coluna(s)' in pagina.locator('body').inner_text())
    pagina.screenshot(path=os.path.join(SHOTS, '03-normalizacao.png'), full_page=True)

    # ---------------------------------------------------------------- normalização: gabaritos
    progresso = json.loads(pagina.evaluate("localStorage.getItem('ova39:progresso:v1')"))
    progresso['normalizacao'] = {
        dataset: {'tentativas': 0, 'dicas': 0, 'pontos': 0, 'layout': layout}
        for dataset, layout in LAYOUTS.items()
    }
    pagina.evaluate('dados => localStorage.setItem("ova39:progresso:v1", dados)', json.dumps(progresso))
    pagina.reload(wait_until='networkidle')
    pagina.evaluate("window.location.hash = '#normalizacao'")
    pagina.wait_for_timeout(800)

    for dataset, aba in [('almoxarifado', 'Controle do almoxarifado'), ('matriculas', 'Matrículas da escola'),
                         ('clinica', 'Consultas da clínica')]:
        if dataset != 'almoxarifado':
            pagina.click(f'button:has-text("{aba}")')
            pagina.wait_for_timeout(500)
        corpo = pagina.locator('body').inner_text()
        checar(f'{dataset}: validação chega a 100/100', '100/100' in corpo)
        botao = pagina.locator('button:has-text("Concluir planilha")')
        checar(f'{dataset}: concluir fica habilitado', botao.is_enabled())
        if dataset == 'almoxarifado':
            pagina.click('button:has-text("Ver DDL")')
            pagina.wait_for_timeout(200)
            checar('DDL é gerado', 'CREATE TABLE' in pagina.locator('body').inner_text())
        botao.click()
        pagina.wait_for_timeout(400)
        checar(f'{dataset}: planilha concluída', 'Planilha concluída com 100 XP' in pagina.locator('body').inner_text())

    # ---------------------------------------------------------------- ranking
    pagina.evaluate("window.location.hash = '#ranking'")
    pagina.wait_for_selector('#codigo-ficha', timeout=10000)
    codigo_proprio = pagina.input_value('#codigo-ficha')
    checar('ficha começa com OVA39-', codigo_proprio.startswith('OVA39-'))
    corpo = pagina.locator('body').inner_text()
    checar('ranking mostra 6/6 medalhas', '6/6' in corpo)

    pagina.click('button:has-text("Colocar minha ficha no ranking")')
    pagina.wait_for_timeout(300)
    pagina.fill('input[aria-label="Código de ficha de colega"]', ficha('Colega Teste', '2º ano', 500, 3, 7, 2))
    pagina.click('button:has-text("Adicionar")')
    pagina.wait_for_timeout(300)
    corpo = pagina.locator('body').inner_text()
    checar('ranking aceita ficha de colega', 'Colega Teste' in corpo)
    posicao_propria = corpo.find('Ana Clara Souza')
    posicao_colega = corpo.find('Colega Teste')
    checar('ficha com mais XP fica na frente', 0 <= posicao_propria < posicao_colega)

    pagina.fill('input[aria-label="Código de ficha de colega"]', 'OVA39-quebrada-0000')
    pagina.click('button:has-text("Adicionar")')
    pagina.wait_for_timeout(300)
    checar('ranking recusa código inválido', 'não parece uma ficha' in pagina.locator('body').inner_text() or 'integridade' in pagina.locator('body').inner_text())

    with pagina.expect_download() as download:
        pagina.click('button:has-text("Baixar CSV")')
    checar('ranking exporta CSV', download.value.suggested_filename == 'ranking-ova39.csv')
    pagina.click('button[aria-label="Remover ficha de Colega Teste"]')
    pagina.wait_for_timeout(300)
    checar('ranking remove ficha', 'Colega Teste' not in pagina.locator('body').inner_text())
    pagina.screenshot(path=os.path.join(SHOTS, '04-ranking.png'), full_page=True)

    # ---------------------------------------------------------------- professor
    pagina.evaluate("window.location.hash = '#professor'")
    pagina.wait_for_selector('#codigos')
    pagina.fill('#codigos', '\n'.join([codigo_proprio, ficha('Bruno Castro', '2º ano', 620, 5, 9, 3),
                                      'OVA39-invalido-XYZ', codigo_proprio]))
    pagina.click('button:has-text("Montar Top 10")')
    pagina.wait_for_timeout(500)
    corpo = pagina.locator('body').inner_text()
    checar('professor lista as duas fichas', 'Ana Clara Souza' in corpo and 'Bruno Castro' in corpo)
    checar('professor conta fichas válidas sem duplicar', '2 válida(s)' in corpo)
    checar('professor sinaliza código inválido', '1 código(s) com problema' in corpo)
    checar('professor calcula a média de XP', '852' in corpo, [l for l in corpo.split('\n') if 'média' in l][:2])

    with pagina.expect_download() as download:
        pagina.click('button:has-text("Baixar Top 10 em CSV")')
    checar('professor exporta Top 10 em CSV', download.value.suggested_filename == 'top10-ova39.csv')
    pagina.screenshot(path=os.path.join(SHOTS, '05-professor.png'), full_page=True)

    # ---------------------------------------------------------------- recarregar mantém progresso
    pagina.reload(wait_until='networkidle')
    pagina.wait_for_timeout(600)
    corpo = pagina.locator('body').inner_text()
    checar('progresso persiste após recarregar', '783' in corpo or '1083' in corpo)

    # ---------------------------------------------------------------- mobile
    celular = navegador.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                    service_workers='block')
    movel = celular.new_page()
    for rota, nome in [('', 'início'), ('#normalizacao', 'normalização'), ('#ranking', 'ranking'),
                       ('#professor', 'professor'), ('#caso/prateleira-vazia', 'caso')]:
        movel.goto(BASE + rota, wait_until='networkidle')
        movel.wait_for_timeout(700)
        largura = movel.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
        checar(f'mobile: {nome} sem rolagem horizontal', largura <= 1, f'excesso {largura}px')
        movel.screenshot(path=os.path.join(SHOTS, f'06-mobile-{nome}.png'), full_page=True)
    celular.close()

    # ---------------------------------------------------------------- PWA e offline
    contexto_pwa = navegador.new_context(viewport={'width': 1280, 'height': 900})
    pwa = contexto_pwa.new_page()
    pwa.goto(BASE, wait_until='networkidle')
    pwa.wait_for_timeout(1500)
    registro = pwa.evaluate("async () => { const r = await navigator.serviceWorker.getRegistration(); return Boolean(r) }")
    checar('service worker registrado', bool(registro))
    manifest = pwa.evaluate("() => document.querySelector('link[rel=manifest]')?.getAttribute('href')")
    checar('manifesto PWA declarado', manifest == '/manifest.webmanifest', str(manifest))
    resposta_wasm = pwa.request.get(BASE + 'sql-wasm.wasm')
    checar('wasm servido como application/wasm', resposta_wasm.headers.get('content-type') == 'application/wasm',
           resposta_wasm.headers.get('content-type', ''))
    pwa.wait_for_timeout(2500)
    contexto_pwa.set_offline(True)
    try:
        pwa.reload(wait_until='domcontentloaded', timeout=20000)
        pwa.wait_for_selector('text=Os oito casos', timeout=15000)
        offline_ok = True
    except Exception:  # noqa: BLE001
        offline_ok = False
    checar('funciona offline depois da primeira visita', offline_ok)

    # ---------------------------------------------------------------- bloqueio e atalho
    contexto_pwa.set_offline(False)
    abrir_caso(pwa, 'prateleira-vazia')
    digitar(pwa, 'DELETE FROM produtos')
    executar(pwa)
    checar('bloqueia comandos de escrita', 'apenas consultas de leitura' in pwa.locator('body').inner_text())
    digitar(pwa, 'SELECT nome FROM produtos')
    pwa.locator('.cm-content').click()
    pwa.keyboard.press('Control+Enter')
    pwa.wait_for_timeout(800)
    corpo = pwa.locator('body').inner_text()
    checar('Ctrl+Enter executa a consulta', 'Teclado ABNT2' in corpo and 'linha(s)' in corpo)
    contexto_pwa.close()
    navegador.close()

print('\nErros de console:', erros_console if erros_console else 'nenhum')
checar('nenhum erro no console', not erros_console, '; '.join(erros_console[:3]))

falhas = [r for r in resultados if not r[1]]
print(f'\n{len(resultados) - len(falhas)}/{len(resultados)} verificações passaram')
for nome, _, detalhe in falhas:
    print('  FALHOU:', nome, detalhe)
raise SystemExit(1 if falhas else 0)
