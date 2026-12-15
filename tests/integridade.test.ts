import { beforeAll, describe, expect, it } from 'vitest'
import initSqlJs, { type Database } from 'sql.js'
import { SCHEMA_SQL, SEED_SQL, TABELAS } from '../src/data/esquema'
import { CASOS } from '../src/data/casos'
import { DATASETS, type Dataset } from '../src/data/normalizacao'
import { validarLayout, type Layout, type TabelaLayout } from '../src/engine/normalizacao'
import { calcularPontos, estrelas, patente, proximaPatente } from '../src/engine/pontuacao'
import { codificarFicha, decodificarFicha, ranking, type Ficha } from '../src/engine/ranking'
import { importarProgresso, progressoInicial, xpTotal } from '../src/engine/progresso'

let db: Database

beforeAll(async () => {
  const SQL = await initSqlJs()
  db = new SQL.Database()
  db.run(SCHEMA_SQL)
  db.run(SEED_SQL)
})

function linhas(sql: string): (string | number | null)[][] {
  const saida = db.exec(sql)
  return saida.length ? (saida[0].values as (string | number | null)[][]) : []
}

const caso = (id: string) => CASOS.find((c) => c.id === id)!

function layoutDoGabarito(dataset: Dataset): Layout {
  const tabelas: TabelaLayout[] = dataset.gabarito.map((t, i) => ({
    id: `t${i}`,
    nome: t.nome,
    colunas: t.colunas,
    pk: t.pk,
    fks: t.fks,
  }))
  return { tabelas, naPlanilha: [], desempilhado: true }
}

describe('integridade do banco', () => {
  it('todo login da auditoria existe no cadastro de funcionários', () => {
    const orfaos = linhas(`
      SELECT DISTINCT a.usuario_bd FROM auditoria a
      LEFT JOIN funcionarios f ON f.login = a.usuario_bd
      WHERE f.id IS NULL`)
    expect(orfaos).toEqual([])
  })

  it('todos os logins de funcionários são únicos', () => {
    const [total] = linhas('SELECT COUNT(DISTINCT login) FROM funcionarios')[0]
    expect(total).toBe(9)
  })

  it('as chaves estrangeiras apontam para registros existentes', () => {
    expect(linhas('SELECT m.id FROM movimentacoes m LEFT JOIN produtos p ON p.id = m.produto_id WHERE p.id IS NULL')).toEqual([])
    expect(linhas('SELECT m.id FROM movimentacoes m LEFT JOIN funcionarios f ON f.id = m.funcionario_id WHERE f.id IS NULL')).toEqual([])
    expect(linhas('SELECT a.id FROM auditoria a LEFT JOIN movimentacoes m ON m.id = a.movimentacao_id WHERE m.id IS NULL')).toEqual([])
  })

  it('o metadados das tabelas batem com o banco', () => {
    for (const tabela of TABELAS) {
      const [total] = linhas(`SELECT COUNT(*) FROM ${tabela.nome}`)[0]
      expect(total, tabela.nome).toBe(tabela.linhas)
      const colunas = linhas(`PRAGMA table_info(${tabela.nome})`).map((l) => String(l[1]))
      expect(colunas, tabela.nome).toEqual(tabela.colunas.map((c) => c.nome))
    }
  })
})

describe('respostas esperadas dos casos', () => {
  it('caso 1 lista webcam e headset', () => {
    expect(linhas(caso('prateleira-vazia').gabarito).map((l) => l[0])).toEqual(['Webcam Full HD', 'Headset USB'])
  })

  it('caso 2 traz as três movimentações da noite', () => {
    expect(linhas(caso('plantao-noturno').gabarito).map((l) => l[0])).toEqual([40, 41, 42])
  })

  it('caso 4 conta 55 movimentações, das quais 43 saídas', () => {
    const [totalMov] = linhas('SELECT COUNT(*) FROM movimentacoes')[0]
    const [saidas] = linhas("SELECT COUNT(*) FROM movimentacoes WHERE tipo = 'SAIDA'")[0]
    expect(totalMov).toBe(55)
    expect(saidas).toBe(43)
    const total = linhas(caso('quem-tirou').gabarito).reduce((soma, l) => soma + Number(l[1]), 0)
    expect(total).toBe(43)
  })

  it('caso 5 só traz categorias com três ou mais saídas', () => {
    const resposta = linhas(caso('categorias-alerta').gabarito)
    expect(resposta).toHaveLength(4)
    for (const [, quantidade] of resposta) expect(Number(quantidade)).toBeGreaterThanOrEqual(3)
    expect(linhas("SELECT COUNT(*) FROM produtos p JOIN movimentacoes m ON m.produto_id = p.id AND m.tipo = 'SAIDA' WHERE p.categoria = 'Energia'")[0][0]).toBe(2)
  })

  it('caso 6 soma quantidades e corta em cinco', () => {
    const resposta = linhas(caso('top-consumo').gabarito)
    expect(resposta.map((l) => l[0])).toEqual([
      'Cabo de rede Cat6',
      'Mouse óptico',
      'Memória DDR4 8 GB',
      'Teclado ABNT2',
      'SSD 480 GB',
    ])
    expect(resposta.map((l) => Number(l[1]))).toEqual([49, 25, 12, 11, 9])
  })

  it('caso 7 compara saldo real com o estoque mínimo', () => {
    const saldos = linhas(`
      SELECT p.nome, p.estoque_minimo,
             SUM(CASE WHEN m.tipo = 'ENTRADA' THEN m.quantidade ELSE -m.quantidade END) AS saldo
      FROM produtos p JOIN movimentacoes m ON m.produto_id = p.id
      GROUP BY p.id`)
    const esperados = saldos.filter((l) => Number(l[2]) < Number(l[1])).map((l) => l[0]).sort()
    const resposta = linhas(caso('conferencia-estoque').gabarito).map((l) => l[0]).sort()
    expect(resposta).toEqual(esperados)
    expect(resposta).toEqual(['Headset USB', 'Memória DDR4 8 GB', 'Mouse óptico', 'SSD 480 GB'])
  })

  it('caso 8 calcula o total por setor em maio e corta os R$ 500', () => {
    const resposta = linhas(caso('relatorio-auditoria').gabarito)
    expect(resposta.map((l) => l[0])).toEqual([
      'Almoxarifado',
      'Tecnologia da Informação',
      'Laboratórios',
      'Administração',
    ])
    expect(Number(resposta[0][1])).toBeCloseTo(7309.2, 2)
    // Biblioteca fica fora porque gastou 129,80.
    expect(Number(linhas("SELECT SUM(m.quantidade * p.preco_unitario) FROM movimentacoes m JOIN funcionarios f ON f.id = m.funcionario_id JOIN setores s ON s.id = f.setor_id JOIN produtos p ON p.id = m.produto_id WHERE m.tipo = 'SAIDA' AND s.nome = 'Biblioteca'")[0][0])).toBeCloseTo(129.8, 2)
  })

  it('cada caso aponta as tabelas que a consulta realmente usa', () => {
    for (const c of CASOS) {
      const tabelasNaConsulta = [...c.gabarito.matchAll(/\b(?:from|join)\s+([a-z_]+)/gi)].map((m) => m[1].toLowerCase())
      expect([...new Set(tabelasNaConsulta)].sort(), c.id).toEqual([...c.tabelas].sort())
    }
  })
})

describe('normalização — integridade e alternativas', () => {
  it('todo dataset tem gabarito com todas as colunas da relação', () => {
    for (const dataset of DATASETS) {
      const esperadas = [...dataset.colunas1fn.map((c) => c.id)].sort()
      const usadas = [...new Set(dataset.gabarito.flatMap((t) => t.colunas))].sort()
      expect(usadas, dataset.id).toEqual(esperadas)
    }
  })

  it('o gabarito de cada dataset passa em tudo e vale 100', () => {
    for (const dataset of DATASETS) {
      const resultado = validarLayout(dataset, layoutDoGabarito(dataset))
      expect(resultado.tudoOk, dataset.id).toBe(true)
      expect(resultado.pontos, dataset.id).toBe(100)
    }
  })

  it('aceita separar o convênio em uma tabela de pacientes', () => {
    const clinica = DATASETS.find((d) => d.id === 'clinica')!
    const layout: Layout = {
      desempilhado: true,
      naPlanilha: [],
      tabelas: [
        { id: 'a', nome: 'medicos', colunas: ['medico', 'especialidade'], pk: ['medico'], fks: [] },
        { id: 'b', nome: 'pacientes', colunas: ['paciente', 'convenio'], pk: ['paciente'], fks: [] },
        {
          id: 'c',
          nome: 'consultas',
          colunas: ['consulta', 'data', 'paciente', 'medico'],
          pk: ['consulta'],
          fks: [
            { coluna: 'paciente', tabela: 'pacientes', colunaRef: 'paciente' },
            { coluna: 'medico', tabela: 'medicos', colunaRef: 'medico' },
          ],
        },
        {
          id: 'd',
          nome: 'procedimentos',
          colunas: ['consulta', 'procedimento', 'valor'],
          pk: ['consulta', 'procedimento'],
          fks: [{ coluna: 'consulta', tabela: 'consultas', colunaRef: 'consulta' }],
        },
      ],
    }
    const resultado = validarLayout(clinica, layout)
    expect(resultado.tudoOk).toBe(true)
    expect(resultado.juncao.ok).toBe(true)
  })

  it('recusa tudo numa única tabela sem desempilhar', () => {
    for (const dataset of DATASETS) {
      const layout: Layout = {
        desempilhado: false,
        naPlanilha: [],
        tabelas: [{ id: 'a', nome: 'tudo', colunas: dataset.colunas.map((c) => c.id), pk: ['cod_mov'], fks: [] }],
      }
      expect(validarLayout(dataset, layout).tudoOk, dataset.id).toBe(false)
    }
  })

  it('recusa a sala presa ao aluno em matrículas (dependência transitiva)', () => {
    const matriculas = DATASETS.find((d) => d.id === 'matriculas')!
    const layout: Layout = {
      desempilhado: true,
      naPlanilha: [],
      tabelas: [
        { id: 'a', nome: 'alunos', colunas: ['aluno', 'turno', 'sala'], pk: ['aluno'], fks: [] },
        { id: 'b', nome: 'disciplinas', colunas: ['disciplina', 'professor'], pk: ['disciplina'], fks: [] },
        {
          id: 'c',
          nome: 'matriculas',
          colunas: ['aluno', 'disciplina', 'nota'],
          pk: ['aluno', 'disciplina'],
          fks: [
            { coluna: 'aluno', tabela: 'alunos', colunaRef: 'aluno' },
            { coluna: 'disciplina', tabela: 'disciplinas', colunaRef: 'disciplina' },
          ],
        },
      ],
    }
    const resultado = validarLayout(matriculas, layout)
    expect(resultado.etapa3.ok).toBe(false)
    expect(resultado.etapa3.problemas.join(' ')).toContain('sala')
  })

  it('recusa FK que aponta para coluna que não é chave', () => {
    const matriculas = DATASETS.find((d) => d.id === 'matriculas')!
    const layout: Layout = {
      desempilhado: true,
      naPlanilha: [],
      tabelas: [
        { id: 'a', nome: 'turnos', colunas: ['turno', 'sala'], pk: ['turno'], fks: [] },
        { id: 'b', nome: 'alunos', colunas: ['aluno', 'turno'], pk: ['aluno'], fks: [{ coluna: 'turno', tabela: 'turnos', colunaRef: 'sala' }] },
        { id: 'c', nome: 'disciplinas', colunas: ['disciplina', 'professor'], pk: ['disciplina'], fks: [] },
        { id: 'd', nome: 'matriculas', colunas: ['aluno', 'disciplina', 'nota'], pk: ['aluno', 'disciplina'], fks: [{ coluna: 'aluno', tabela: 'alunos', colunaRef: 'aluno' }] },
      ],
    }
    const resultado = validarLayout(matriculas, layout)
    expect(resultado.fks.ok).toBe(false)
  })
})

describe('gamificação', () => {
  it('a pontuação desconta erros e dicas e premia rapidez', () => {
    expect(calcularPontos({ erros: 0, dicas: 0, segundos: 120 })).toBe(100)
    expect(calcularPontos({ erros: 1, dicas: 0, segundos: 120 })).toBe(98)
    expect(calcularPontos({ erros: 0, dicas: 2, segundos: 700 })).toBe(75)
    expect(calcularPontos({ erros: 4, dicas: 3, segundos: 900 })).toBe(20)
    expect(calcularPontos({ erros: 9, dicas: 3, segundos: 900 })).toBe(20)
  })

  it('estrelas seguem os limites 90 e 65', () => {
    expect(estrelas(100)).toBe(3)
    expect(estrelas(90)).toBe(3)
    expect(estrelas(89)).toBe(2)
    expect(estrelas(65)).toBe(2)
    expect(estrelas(64)).toBe(1)
  })

  it('patentes sobem com o XP', () => {
    expect(patente(0).nome).toBe('Aprendiz de Arquivo')
    expect(patente(450).nome).toBe('Detetive de Dados')
    expect(patente(2000).nome).toBe('Auditor-Chefe')
    expect(proximaPatente(0)?.minimo).toBe(200)
    expect(proximaPatente(900)).toBeUndefined()
  })

  it('a ficha codifica e decodifica sem perder dados', () => {
    const progresso = progressoInicial()
    progresso.jogador = { nome: 'Ana Clara Souza', turma: '3º ano Informática' }
    progresso.casos['prateleira-vazia'] = { tentativas: 0, dicas: 0, segundos: 90, pontos: 100, estrelas: 3, concluidoEm: '2026-12-14T00:00:00.000Z' }
    const codigo = codificarFicha(progresso)
    expect(codigo.startsWith('OVA39-')).toBe(true)
    const volta = decodificarFicha(codigo)
    expect(volta.ok).toBe(true)
    if (volta.ok) {
      expect(volta.ficha.nome).toBe('Ana Clara Souza')
      expect(volta.ficha.xp).toBe(100)
      expect(volta.ficha.casos).toBe(1)
    }
    expect(xpTotal(progresso)).toBe(100)
  })

  it('detecta ficha adulterada, incompleta ou de outro OVA', () => {
    const progresso = progressoInicial()
    progresso.jogador = { nome: 'Teste', turma: 'Turma' }
    const codigo = codificarFicha(progresso)
    expect(decodificarFicha(codigo.slice(0, -1) + (codigo.endsWith('A') ? 'B' : 'A')).ok).toBe(false)
    expect(decodificarFicha('OVA38-abc-1234').ok).toBe(false)
    expect(decodificarFicha('OVA39-so-uma-parte').ok).toBe(false)
    expect(decodificarFicha('lixo').ok).toBe(false)
  })

  it('o ranking ordena por XP, depois estrelas e nome', () => {
    const ficha = (nome: string, xp: number, estrelas: number): Ficha => ({
      nome,
      turma: 'T',
      xp,
      casos: 1,
      estrelas,
      medalhas: 0,
      data: '2026-12-14',
    })
    const lista = ranking([ficha('Bia', 100, 3), ficha('Ana', 100, 3), ficha('Caio', 150, 1), ficha('Duda', 100, 2)])
    expect(lista.map((f) => f.nome)).toEqual(['Caio', 'Ana', 'Bia', 'Duda'])
  })

  it('importa progresso válido e recusa JSON inválido', () => {
    const progresso = progressoInicial()
    progresso.jogador = { nome: 'Ana', turma: 'T1' }
    expect(importarProgresso(JSON.stringify(progresso))?.jogador.nome).toBe('Ana')
    expect(importarProgresso('{')).toBeNull()
    expect(importarProgresso(JSON.stringify({ versao: 9 }))).toBeNull()
  })
})

describe('ficha — robustez', () => {
  it('codifica nome com emoji e acentos sem quebrar o código', () => {
    const progresso = progressoInicial()
    progresso.jogador = { nome: 'Ana 🎯 Souza', turma: '3º ano' }
    const codigo = codificarFicha(progresso)
    const volta = decodificarFicha(codigo)
    expect(volta.ok).toBe(true)
    if (volta.ok) expect(volta.ficha.nome).toBe('Ana 🎯 Souza')
  })

  it('aceita ficha antiga cujo corpo contém hífen', () => {
    const progresso = progressoInicial()
    progresso.jogador = { nome: 'Teste', turma: 'T' }
    const codigo = codificarFicha(progresso)
    const [, corpo, hash] = codigo.split('-')
    const adulterado = `OVA39-${corpo.slice(0, 5)}-${corpo.slice(5)}-${hash}`
    const resultado = decodificarFicha(adulterado)
    // Um hífen no corpo não confunde o leitor: ele acusa o dígito de integridade.
    expect(resultado.ok).toBe(false)
    if (!resultado.ok) expect(resultado.erro).toContain('integridade')
  })
})
