import { Download, TableProperties } from 'lucide-react'
import type { Resultado } from '../engine/db'

const LIMITE_EXIBICAO = 60

function celula(valor: string | number | null): string {
  if (valor === null) return 'NULL'
  return String(valor)
}

export function GradeResultado({ resultado }: { resultado: Resultado | null }) {
  if (!resultado) {
    return (
      <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 px-4 py-8 text-center text-xs text-slate-500">
        <TableProperties size={22} className="text-slate-600" aria-hidden="true" />
        <p>O resultado da consulta aparece aqui.</p>
        <p className="text-[11px] text-slate-600">Pressione Ctrl+Enter (ou ⌘+Enter) para executar.</p>
      </div>
    )
  }

  if (resultado.colunas.length === 0) {
    return (
      <p className="px-4 py-6 text-xs text-slate-400">
        A consulta foi executada, mas não retornou colunas. Verifique se ela é um SELECT.
      </p>
    )
  }

  const linhas = resultado.linhas.slice(0, LIMITE_EXIBICAO)

  const baixarCsv = () => {
    const escapar = (valor: string | number | null) => {
      const texto = valor === null ? '' : String(valor)
      return /[",;\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto
    }
    const csv = [
      resultado.colunas.map(escapar).join(';'),
      ...resultado.linhas.map((linha) => linha.map(escapar).join(';')),
    ].join('\n')
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'resultado-consulta.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-edge px-3 py-1.5 text-[11px] text-slate-400">
        <span className="font-bold text-slate-200">
          {resultado.linhas.length} linha{resultado.linhas.length === 1 ? '' : 's'}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {resultado.colunas.length} coluna{resultado.colunas.length === 1 ? '' : 's'}
        </span>
        <span aria-hidden="true">·</span>
        <span>{resultado.milissegundos} ms</span>
        {resultado.linhas.length > LIMITE_EXIBICAO ? (
          <span className="text-brass-300">
            (mostrando as {LIMITE_EXIBICAO} primeiras)
          </span>
        ) : null}
        <button
          type="button"
          onClick={baixarCsv}
          className="ml-auto inline-flex items-center gap-1 rounded-md border border-edge-soft px-2 py-1 font-bold text-slate-300 transition hover:border-brass-400/50 hover:text-brass-200"
        >
          <Download size={12} aria-hidden="true" /> CSV
        </button>
      </div>
      <div className="max-h-[340px] overflow-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 bg-ink-800">
            <tr>
              {resultado.colunas.map((coluna) => (
                <th
                  key={coluna}
                  scope="col"
                  className="whitespace-nowrap border-b border-edge px-3 py-2 font-mono text-[11px] font-bold text-brass-200"
                >
                  {coluna}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha, i) => (
              <tr key={i} className="odd:bg-ink-800/40">
                {linha.map((valor, j) => (
                  <td
                    key={j}
                    className={`whitespace-nowrap border-b border-edge/60 px-3 py-1.5 ${
                      valor === null ? 'italic text-slate-500' : 'text-slate-200'
                    } ${typeof valor === 'number' ? 'font-mono text-sky-400' : ''}`}
                  >
                    {celula(valor)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {resultado.linhas.length === 0 ? (
          <p className="px-4 py-6 text-xs text-slate-400">Nenhuma linha encontrada.</p>
        ) : null}
      </div>
    </div>
  )
}
