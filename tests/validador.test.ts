import { beforeAll, describe, expect, it } from 'vitest'
import initSqlJs, { type Database } from 'sql.js'
import { SCHEMA_SQL, SEED_SQL } from '../src/data/esquema'
import { CASOS } from '../src/data/casos'
import { avaliar, compararResultados, checarRegras } from '../src/engine/validador'
import type { Resultado } from '../src/engine/db'

let db: Database

beforeAll(async () => {
  const SQL = await initSqlJs()
  db = new SQL.Database()
  db.run(SCHEMA_SQL)
  db.run(SEED_SQL)
})

function consultar(sql: string): Resultado {
  const saida = db.exec(sql)[0]
  return { colunas: saida.columns, linhas: saida.values as (string | number | null)[][], milissegundos: 1 }
}

const caso = (id: string) => CASOS.find((c) => c.id === id)!

describe('validação dos casos', () => {
  it('todos os gabaritos são aceitos', () => {
    for (const c of CASOS) {
      const ref = consultar(c.gabarito)
      const veredito = avaliar(c.gabarito, c, ref, consultar(c.gabarito))
      expect(veredito.ok, `caso ${c.numero}`).toBe(true)
    }
  })

  it('aceita subconsulta equivalente no caso das 22h', () => {
    const c = caso('rastro-das-22h')
    const alternativa = `SELECT f.nome, a.usuario_bd, a.data_hora
FROM auditoria a
JOIN movimentacoes m ON m.id = a.movimentacao_id
JOIN funcionarios f ON f.id = m.funcionario_id
WHERE a.acao = 'UPDATE'
  AND a.movimentacao_id IN (SELECT id FROM movimentacoes WHERE data_hora > '2026-05-12T22:00:00')
ORDER BY a.data_hora`
    const ref = consultar(c.gabarito)
    expect(avaliar(alternativa, c, ref, consultar(alternativa)).ok).toBe(true)
  })

  it('aceita colunas em outra ordem', () => {
    const c = caso('prateleira-vazia')
    const alternativa = `SELECT preco_unitario, codigo, nome FROM produtos
WHERE categoria = 'Periféricos' AND preco_unitario > 100
ORDER BY preco_unitario DESC`
    const ref = consultar(c.gabarito)
    expect(avaliar(alternativa, c, ref, consultar(alternativa)).ok).toBe(true)
  })

  it('recusa SELECT * quando o caso pede colunas', () => {
    const c = caso('prateleira-vazia')
    const problemas = checarRegras('SELECT * FROM produtos WHERE preco_unitario > 100', c)
    expect(problemas.length).toBeGreaterThan(0)
  })

  it('recusa resultado com filtro errado', () => {
    const c = caso('prateleira-vazia')
    const errada = `SELECT nome, codigo, preco_unitario FROM produtos
WHERE categoria = 'Periféricos' ORDER BY preco_unitario DESC`
    const ref = consultar(c.gabarito)
    expect(avaliar(errada, c, ref, consultar(errada)).ok).toBe(false)
  })

  it('recusa consulta sem LIMIT no top 5', () => {
    const c = caso('top-consumo')
    const semLimite = c.gabarito.replace('LIMIT 5', '')
    const problemas = checarRegras(semLimite, c)
    expect(problemas.join(' ')).toContain('LIMIT')
  })

  it('recusa consulta com HAVING trocado por WHERE', () => {
    const c = caso('categorias-alerta')
    const errada = `SELECT p.categoria, COUNT(*) AS saidas
FROM movimentacoes m JOIN produtos p ON p.id = m.produto_id
WHERE m.tipo = 'SAIDA' AND COUNT(*) >= 3
GROUP BY p.categoria`
    expect(checarRegras(errada, c).join(' ')).toContain('HAVING')
  })
})

describe('comparação de resultados', () => {
  it('ignora a ordem quando o caso não exige ordenação', () => {
    const ref: Resultado = { colunas: ['a'], linhas: [['x'], ['y']], milissegundos: 1 }
    const resp: Resultado = { colunas: ['a'], linhas: [['y'], ['x']], milissegundos: 1 }
    expect(compararResultados(ref, resp, false).ok).toBe(true)
    expect(compararResultados(ref, resp, true).ok).toBe(false)
  })

  it('explica quando o número de linhas está errado', () => {
    const ref: Resultado = { colunas: ['a'], linhas: [['x']], milissegundos: 1 }
    const resp: Resultado = { colunas: ['a'], linhas: [['x'], ['y']], milissegundos: 1 }
    const r = compararResultados(ref, resp, false)
    expect(r.ok).toBe(false)
    expect(r.motivo).toContain('2')
  })
})
