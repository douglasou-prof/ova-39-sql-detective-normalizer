import { useState } from 'react'
import { ChevronDown, KeyRound, Link2 } from 'lucide-react'
import { TABELAS } from '../data/esquema'

export function PainelEsquema({ destacadas = [] }: { destacadas?: string[] }) {
  const [abertas, setAbertas] = useState<string[]>(destacadas.length ? destacadas : [TABELAS[0].nome])

  const alternar = (nome: string) =>
    setAbertas((atual) => (atual.includes(nome) ? atual.filter((n) => n !== nome) : [...atual, nome]))

  return (
    <div className="divide-y divide-edge/70">
      {TABELAS.map((tabela) => {
        const aberta = abertas.includes(tabela.nome)
        const emDestaque = destacadas.includes(tabela.nome)
        return (
          <div key={tabela.nome}>
            <button
              type="button"
              onClick={() => alternar(tabela.nome)}
              aria-expanded={aberta}
              className={`flex w-full items-center gap-2 px-3 py-2 text-left transition hover:bg-ink-600/40 ${
                emDestaque ? 'bg-brass-400/5' : ''
              }`}
            >
              <ChevronDown
                size={13}
                aria-hidden="true"
                className={`shrink-0 text-slate-500 transition ${aberta ? '' : '-rotate-90'}`}
              />
              <span className={`font-mono text-xs font-bold ${emDestaque ? 'text-brass-200' : 'text-slate-200'}`}>
                {tabela.nome}
              </span>
              <span className="ml-auto rounded bg-ink-600 px-1.5 py-0.5 text-[10px] font-bold text-slate-400">
                {tabela.linhas}
              </span>
            </button>
            {aberta ? (
              <div className="px-3 pb-2">
                <p className="mb-1.5 text-[11px] leading-snug text-slate-500">{tabela.descricao}</p>
                <ul className="space-y-0.5">
                  {tabela.colunas.map((coluna) => (
                    <li key={coluna.nome} className="flex items-center gap-1.5 font-mono text-[11px]">
                      <span className="text-slate-300">{coluna.nome}</span>
                      <span className="text-slate-600">{coluna.tipo.toLowerCase()}</span>
                      {coluna.chave === 'PK' ? (
                        <KeyRound size={10} className="text-brass-400" aria-label="chave primária" />
                      ) : null}
                      {coluna.chave === 'FK' ? (
                        <Link2 size={10} className="text-sky-400" aria-label="chave estrangeira" />
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
