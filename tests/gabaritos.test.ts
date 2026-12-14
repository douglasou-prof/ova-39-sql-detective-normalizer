import { describe, expect, it, beforeAll } from 'vitest'
import initSqlJs, { type Database } from 'sql.js'
import { SCHEMA_SQL, SEED_SQL } from '../src/data/esquema'
import { CASOS } from '../src/data/casos'

let db: Database

beforeAll(async () => {
  const SQL = await initSqlJs()
  db = new SQL.Database()
  db.run(SCHEMA_SQL)
  db.run(SEED_SQL)
})

function rodar(sql: string) {
  const saida = db.exec(sql)
  if (!saida.length) return { colunas: [], linhas: [] as unknown[][] }
  return { colunas: saida[0].columns, linhas: saida[0].values as unknown[][] }
}

describe('gabaritos dos casos', () => {
  it('todos os casos retornam resultado não vazio', () => {
    for (const caso of CASOS) {
      const { linhas } = rodar(caso.gabarito)
      expect(linhas.length, `caso ${caso.numero} (${caso.id})`).toBeGreaterThan(0)
    }
  })

  it('o caso das 22h devolve exatamente as três alterações', () => {
    const caso = CASOS.find((c) => c.id === 'rastro-das-22h')!
    const { linhas } = rodar(caso.gabarito)
    expect(linhas).toHaveLength(3)
  })

  it('o plantão noturno devolve as três movimentações', () => {
    const caso = CASOS.find((c) => c.id === 'plantao-noturno')!
    expect(rodar(caso.gabarito).linhas).toHaveLength(3)
  })

  it('o top 5 devolve cinco produtos', () => {
    const caso = CASOS.find((c) => c.id === 'top-consumo')!
    expect(rodar(caso.gabarito).linhas).toHaveLength(5)
  })

  it('a conferência de estoque encontra produtos abaixo do mínimo', () => {
    const caso = CASOS.find((c) => c.id === 'conferencia-estoque')!
    const { linhas } = rodar(caso.gabarito)
    expect(linhas.length).toBeGreaterThan(0)
    expect(linhas.length).toBeLessThan(6)
  })

  it('o relatório final tem setores acima de R$ 500', () => {
    const caso = CASOS.find((c) => c.id === 'relatorio-auditoria')!
    const { linhas } = rodar(caso.gabarito)
    expect(linhas.length).toBeGreaterThan(1)
    expect(linhas.length).toBeLessThan(5)
  })
})
