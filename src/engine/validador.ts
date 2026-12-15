import type { Caso } from '../data/casos'
import type { Resultado } from './db'
import { limparSql } from './db'

export type Veredito = {
  ok: boolean
  /** Problemas de forma (cláusula faltando, asterisco) — impedem a validação. */
  problemas: string[]
  /** Diagnóstico quando o resultado não confere. */
  motivo?: string
  linhasEsperadas?: number
  linhasEncontradas?: number
}

export type ChaveOrdem = {
  /** Índice da coluna do gabarito usada no primeiro termo do ORDER BY. */
  indice: number
  descendente: boolean
}

/**
 * Lê o primeiro termo do ORDER BY do gabarito e descobre a que coluna do
 * resultado ele corresponde. Serve para aceitar ordens diferentes apenas
 * dentro de grupos empatados (o SQL não define a ordem dos empates).
 */
export function chaveDeOrdenacao(caso: Caso, ref: Resultado): ChaveOrdem | undefined {
  const clausula = caso.gabarito.match(/order\s+by\s+([\s\S]+?)(?:\blimit\b|;|$)/i)
  if (!clausula) return undefined
  const termo = clausula[1].split(',')[0].trim()
  const descendente = /\bdesc\b/i.test(termo)
  const expressao = termo.replace(/\b(asc|desc)\b/gi, '').trim()
  const nome = (expressao.split('.').pop() ?? expressao).replace(/["'`]/g, '')
  const indice = ref.colunas.findIndex((c) => c.toLowerCase() === nome.toLowerCase())
  return indice >= 0 ? { indice, descendente } : undefined
}

function normalizarValor(valor: unknown): string {
  if (valor === null || valor === undefined) return '∅'
  if (typeof valor === 'number') return Number(valor).toFixed(2)
  const texto = String(valor).trim()
  if (texto !== '' && !Number.isNaN(Number(texto))) return Number(texto).toFixed(2)
  return texto
}

function multiconjunto(valores: string[]): string {
  return [...valores].sort().join('§')
}

/** Encontra uma correspondência entre colunas do gabarito e da resposta (por conteúdo). */
function mapearColunas(ref: Resultado, resp: Resultado): number[] | null {
  if (ref.colunas.length !== resp.colunas.length) return null
  const n = ref.colunas.length
  const refCols = Array.from({ length: n }, (_, j) => ref.linhas.map((l) => normalizarValor(l[j])))
  const respCols = Array.from({ length: n }, (_, j) => resp.linhas.map((l) => normalizarValor(l[j])))
  const refSets = refCols.map(multiconjunto)

  const usadas = new Set<number>()
  const mapa: number[] = new Array(n).fill(-1)

  const buscar = (i: number): boolean => {
    if (i === n) return true
    for (let j = 0; j < n; j += 1) {
      if (usadas.has(j)) continue
      if (multiconjunto(respCols[j]) !== refSets[i]) continue
      usadas.add(j)
      mapa[i] = j
      if (buscar(i + 1)) return true
      usadas.delete(j)
      mapa[i] = -1
    }
    return false
  }

  return buscar(0) ? mapa : null
}

function linhasComoTexto(linhas: (string | number | null)[][], mapa: number[]): string[] {
  return linhas.map((linha) => mapa.map((j) => normalizarValor(linha[j])).join(' | '))
}

/** A sequência está na direção pedida? Empates são permitidos. */
function estaNaOrdem(valores: string[], descendente: boolean): boolean {
  for (let i = 1; i < valores.length; i += 1) {
    const anterior = valores[i - 1]
    const atual = valores[i]
    const numeroAnterior = Number(anterior)
    const numeroAtual = Number(atual)
    const comparacao =
      Number.isNaN(numeroAnterior) || Number.isNaN(numeroAtual)
        ? anterior < atual
          ? -1
          : anterior > atual
            ? 1
            : 0
        : numeroAnterior - numeroAtual
    if (descendente ? comparacao < 0 : comparacao > 0) return false
  }
  return true
}

export function compararResultados(
  ref: Resultado,
  resp: Resultado,
  ordenado: boolean,
  ordem?: ChaveOrdem,
): { ok: boolean; motivo?: string } {
  if (resp.colunas.length === 0) {
    return { ok: false, motivo: 'A consulta não retornou colunas. Verifique se ela é um SELECT.' }
  }
  if (resp.linhas.length === 0) {
    return {
      ok: false,
      motivo:
        'A consulta rodou, mas não encontrou nenhuma linha. Confira o filtro, o formato das datas e os valores comparados.',
    }
  }
  if (ref.linhas.length !== resp.linhas.length) {
    return {
      ok: false,
      motivo: `O caso espera ${ref.linhas.length} linha(s) e sua consulta trouxe ${resp.linhas.length}. Pode faltar um filtro ou uma junção está multiplicando registros.`,
    }
  }
  const mapa = mapearColunas(ref, resp)
  if (!mapa) {
    if (ref.colunas.length !== resp.colunas.length) {
      return {
        ok: false,
        motivo: `O caso espera ${ref.colunas.length} coluna(s) e sua consulta devolveu ${resp.colunas.length}. Revise o que vai no SELECT.`,
      }
    }
    return {
      ok: false,
      motivo:
        'As colunas existem, mas os valores não batem com o esperado. Confira os filtros e as junções.',
    }
  }

  const refLinhas = linhasComoTexto(ref.linhas, ref.colunas.map((_, i) => i))
  const respLinhas = linhasComoTexto(resp.linhas, mapa)

  if (ordenado) {
    const igual = refLinhas.length === respLinhas.length && refLinhas.every((l, i) => l === respLinhas[i])
    if (igual) return { ok: true }

    // Empates não têm ordem definida pelo SQL: se o conjunto é o mesmo e a
    // sequência da resposta respeita a coluna de ordenação, a resposta vale.
    if (ordem) {
      const conjuntoIgual =
        [...refLinhas].sort().join('§') === [...respLinhas].sort().join('§')
      const colunaResposta = mapa[ordem.indice]
      if (conjuntoIgual && colunaResposta !== undefined) {
        const sequencia = resp.linhas.map((linha) => normalizarValor(linha[colunaResposta]))
        if (estaNaOrdem(sequencia, ordem.descendente)) return { ok: true }
      }
    }

    return {
      ok: false,
      motivo: 'Os valores aparecem, mas a ordem não é a esperada. Revise o ORDER BY (coluna e direção).',
    }
  }

  const a = [...refLinhas].sort()
  const b = [...respLinhas].sort()
  if (!a.every((l, i) => l === b[i])) {
    return { ok: false, motivo: 'A quantidade de linhas está certa, mas alguns valores estão diferentes.' }
  }
  return { ok: true }
}

function listaSelect(sql: string): string {
  const limpo = limparSql(sql)
  const match = limpo.match(/select\s+(?:distinct\s+)?([\s\S]*?)\s+from\s/i)
  return match ? match[1] : limpo
}

export function checarRegras(sql: string, caso: Caso): string[] {
  const limpo = limparSql(sql).toLowerCase()
  const problemas: string[] = []

  const projecao = listaSelect(sql).replace(/\([^()]*\)/g, ' ')
  if (caso.regras.proibidoAsterisco && /(^|[\s,.])\*/.test(projecao)) {
    problemas.push(
      'O enunciado pede colunas específicas. Troque o asterisco pelas colunas necessárias — o relatório fica mais claro e mais rápido.',
    )
  }

  const joins = (limpo.match(/\bjoin\b/g) ?? []).length
  if (caso.regras.joinsMinimos && joins < caso.regras.joinsMinimos) {
    problemas.push(
      `Este caso atravessa ${caso.regras.joinsMinimos + 1} tabelas: faltam junções. Use JOIN ... ON para ligar as tabelas pelas chaves.`,
    )
  }

  if (caso.regras.exigirGroupBy && !/\bgroup\s+by\b/.test(limpo)) {
    problemas.push('Falta o GROUP BY: sem ele, as funções de agregação calculam um único total para todas as linhas.')
  }

  if (caso.regras.exigirHaving && !/\bhaving\b/.test(limpo)) {
    problemas.push('Falta o HAVING: o filtro de grupos acontece depois do GROUP BY.')
  }

  if (caso.regras.limite) {
    const limite = limpo.match(/\blimit\s+(\d+)/)
    if (!limite) {
      problemas.push(`O enunciado pede os ${caso.regras.limite} primeiros: feche a consulta com LIMIT ${caso.regras.limite}.`)
    } else if (Number(limite[1]) !== caso.regras.limite) {
      problemas.push(`O caso pede exatamente ${caso.regras.limite} linhas; você usou LIMIT ${limite[1]}.`)
    }
  }

  return problemas
}

export function avaliar(sql: string, caso: Caso, ref: Resultado, resp: Resultado): Veredito {
  const problemas = checarRegras(sql, caso)
  if (problemas.length) {
    return { ok: false, problemas }
  }
  const comparacao = compararResultados(ref, resp, caso.ordenado, chaveDeOrdenacao(caso, ref))
  return {
    ok: comparacao.ok,
    problemas: [],
    motivo: comparacao.motivo,
    linhasEsperadas: ref.linhas.length,
    linhasEncontradas: resp.linhas.length,
  }
}
