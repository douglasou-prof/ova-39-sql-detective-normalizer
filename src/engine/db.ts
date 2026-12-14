import initSqlJs, { type Database } from 'sql.js'
import { SCHEMA_SQL, SEED_SQL } from '../data/esquema'

export type Resultado = {
  colunas: string[]
  linhas: (string | number | null)[][]
  milissegundos: number
}

export type Execucao =
  | { ok: true; resultado: Resultado }
  | { ok: false; erro: string }

let promessaBanco: Promise<Database> | null = null

/** Carrega o SQLite (WASM) uma única vez e monta o banco do almoxarifado. */
export function carregarBanco(): Promise<Database> {
  if (!promessaBanco) {
    promessaBanco = initSqlJs({ locateFile: () => '/sql-wasm.wasm' }).then((SQL) => {
      const db = new SQL.Database()
      db.run(SCHEMA_SQL)
      db.run(SEED_SQL)
      return db
    })
  }
  return promessaBanco
}

/** Remove comentários e literais de texto para inspecionar palavras-chave com segurança. */
export function limparSql(sql: string): string {
  return sql
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/'(?:''|[^'])*'/g, "''")
    .replace(/"(?:""|[^"])*"/g, '""')
}

const COMANDOS_PROIBIDOS = [
  'insert',
  'update',
  'delete',
  'drop',
  'create',
  'alter',
  'attach',
  'detach',
  'pragma',
  'vacuum',
  'replace',
  'reindex',
]

export function validarComando(sql: string): string | null {
  const limpo = limparSql(sql).toLowerCase().trim()
  if (!limpo) return 'Escreva uma consulta antes de executar.'
  if (!limpo.startsWith('select') && !limpo.startsWith('with')) {
    return 'Este ambiente executa apenas consultas de leitura (SELECT).'
  }
  const semPontoFinal = limpo.replace(/[\s;]+$/, '')
  if (semPontoFinal.includes(';')) {
    return 'Execute um comando por vez: remova o ponto e vírgula do meio da consulta.'
  }
  for (const palavra of COMANDOS_PROIBIDOS) {
    if (new RegExp(`\\b${palavra}\\b`).test(semPontoFinal)) {
      return `O comando ${palavra.toUpperCase()} não é permitido neste ambiente de investigação.`
    }
  }
  return null
}

export function executarConsulta(db: Database, sql: string): Execucao {
  const bloqueio = validarComando(sql)
  if (bloqueio) return { ok: false, erro: bloqueio }

  const inicio = performance.now()
  try {
    const saida = db.exec(sql)
    const milissegundos = Math.max(1, Math.round(performance.now() - inicio))
    if (saida.length === 0) {
      return { ok: true, resultado: { colunas: [], linhas: [], milissegundos } }
    }
    const primeira = saida[0]
    return {
      ok: true,
      resultado: {
        colunas: primeira.columns,
        linhas: primeira.values as (string | number | null)[][],
        milissegundos,
      },
    }
  } catch (erro) {
    return { ok: false, erro: erro instanceof Error ? erro.message : String(erro) }
  }
}

/** Plano de execução resumido, para o "Raio-X da consulta". */
export function planoDaConsulta(db: Database, sql: string): string[] {
  try {
    const saida = db.exec(`EXPLAIN QUERY PLAN ${sql}`)
    if (!saida.length) return []
    return saida[0].values.map((linha) => String(linha[linha.length - 1]))
  } catch {
    return []
  }
}
