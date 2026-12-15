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
    const alternativa = `SELECT DISTINCT f.nome, m.id, a.data_hora
FROM auditoria a
JOIN movimentacoes m ON m.id = a.movimentacao_id
JOIN funcionarios f ON f.login = a.usuario_bd
WHERE a.acao = 'UPDATE'
  AND a.movimentacao_id IN (SELECT id FROM movimentacoes WHERE data_hora > '2026-05-12T22:00:00')
ORDER BY a.data_hora`
    const ref = consultar(c.gabarito)
    expect(avaliar(alternativa, c, ref, consultar(alternativa)).ok).toBe(true)
  })

  it('o caso das 22h aponta quem alterou pelo login da auditoria', () => {
    const c = caso('rastro-das-22h')
    const { linhas } = consultar(c.gabarito)
    expect(linhas.map((l) => l[0])).toEqual(['Rafael Nunes', 'Rafael Nunes', 'Bianca Reis'])
    expect(linhas.map((l) => l[1])).toEqual([40, 41, 42])
  })

  it('distingue quem alterou (login) de quem registrou a movimentação', () => {
    const base = `SELECT DISTINCT f.nome, m.id, a.data_hora
FROM auditoria a
JOIN movimentacoes m ON m.id = a.movimentacao_id
JOIN funcionarios f ON %JOIN%
WHERE a.data_hora > '2026-05-12T00:00:00'
ORDER BY a.data_hora`
    const porLogin = consultar(base.replace('%JOIN%', 'f.login = a.usuario_bd'))
    const porDono = consultar(base.replace('%JOIN%', 'f.id = m.funcionario_id'))
    // Nas linhas 7 e 9 o autor da alteração não é o dono da movimentação.
    expect(compararResultados(porLogin, porDono, true).ok).toBe(false)
    expect(porLogin.linhas.map((l) => l[0])).toContain('Carlos Mota')
    expect(porDono.linhas.map((l) => l[0])).toContain('Eduardo Pires')
  })

  it('aceita outra ordem apenas dentro de empates', () => {
    const c = caso('quem-tirou')
    const ref = consultar(c.gabarito)
    const semDesempate = `SELECT f.nome, COUNT(*) AS total
FROM movimentacoes m JOIN funcionarios f ON f.id = m.funcionario_id
WHERE m.tipo = 'SAIDA'
GROUP BY f.id, f.nome
ORDER BY total DESC`
    expect(avaliar(semDesempate, c, ref, consultar(semDesempate)).ok).toBe(true)

    const desempateInvertido = `${semDesempate}, f.nome DESC`
    expect(avaliar(desempateInvertido, c, ref, consultar(desempateInvertido)).ok).toBe(true)
  })

  it('recusa a ordem invertida', () => {
    const c = caso('quem-tirou')
    const ref = consultar(c.gabarito)
    const crescente = `SELECT f.nome, COUNT(*) AS total
FROM movimentacoes m JOIN funcionarios f ON f.id = m.funcionario_id
WHERE m.tipo = 'SAIDA'
GROUP BY f.id, f.nome
ORDER BY total ASC`
    const veredito = avaliar(crescente, c, ref, consultar(crescente))
    expect(veredito.ok).toBe(false)
    expect(veredito.motivo).toContain('ordem')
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
