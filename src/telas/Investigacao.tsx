import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Eye,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  XCircle,
} from 'lucide-react'
import type { Database } from 'sql.js'
import { CASOS, type Caso } from '../data/casos'
import { carregarBanco, executarConsulta, planoDaConsulta, type Resultado } from '../engine/db'
import { traduzirErro } from '../engine/erros'
import { avaliar, type Veredito } from '../engine/validador'
import { calcularPontos, CUSTO_DICA, estrelas } from '../engine/pontuacao'
import type { Progresso } from '../engine/progresso'
import { GradeResultado } from '../components/GradeResultado'
import { PainelEsquema } from '../components/PainelEsquema'
import { SqlEditor } from '../components/SqlEditor'
import { Card, CardHeader, Difficulty, Stars } from '../components/ui'

function formatarTempo(segundos: number): string {
  const minutos = Math.floor(segundos / 60)
  const resto = segundos % 60
  return `${String(minutos).padStart(2, '0')}:${String(resto).padStart(2, '0')}`
}

export function Investigacao({
  caso,
  progresso,
  atualizar,
  navegar,
}: {
  caso: Caso
  progresso: Progresso
  atualizar: (fn: (p: Progresso) => Progresso) => void
  navegar: (r: string) => void
}) {
  const [db, setDb] = useState<Database | null>(null)
  const [erroBanco, setErroBanco] = useState<string | null>(null)
  const [sql, setSql] = useState(`-- ${caso.titulo}\n\n`)
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [veredito, setVeredito] = useState<Veredito | null>(null)
  const [plano, setPlano] = useState<string[]>([])
  const [aba, setAba] = useState<'resultado' | 'plano'>('resultado')
  const [tentativas, setTentativas] = useState(0)
  const [dicas, setDicas] = useState(0)
  const [segundos, setSegundos] = useState(0)
  const [tempoFinal, setTempoFinal] = useState<number | null>(null)
  const [mostrarSolucao, setMostrarSolucao] = useState(false)
  const [pontuacaoFinal, setPontuacaoFinal] = useState<{ pontos: number; estrelas: 1 | 2 | 3 } | null>(null)
  const [rodando, setRodando] = useState(false)

  const referencia = useRef<Resultado | null>(null)
  const registro = progresso.casos[caso.id]

  useEffect(() => {
    let ativo = true
    carregarBanco()
      .then((banco) => {
        if (!ativo) return
        const ref = executarConsulta(banco, caso.gabarito)
        if (!ref.ok) {
          setErroBanco('Não foi possível preparar o gabarito deste caso. Recarregue a página.')
          return
        }
        referencia.current = ref.resultado
        setDb(banco)
      })
      .catch(() => {
        if (ativo) setErroBanco('O banco não carregou. Verifique se o arquivo sql-wasm.wasm está disponível e recarregue a página.')
      })
    return () => {
      ativo = false
    }
  }, [caso.gabarito])

  useEffect(() => {
    if (tempoFinal !== null) return
    const inicio = Date.now() - segundos * 1000
    const timer = window.setInterval(() => setSegundos(Math.floor((Date.now() - inicio) / 1000)), 1000)
    return () => window.clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tempoFinal])

  const tempoContado = tempoFinal ?? segundos
  const pontosPotenciais = calcularPontos({ erros: tentativas, dicas, segundos: tempoContado })

  const executar = () => {
    if (!db || !referencia.current) return
    setRodando(true)
    setErro(null)
    setVeredito(null)

    const saida = executarConsulta(db, sql)
    if (!saida.ok) {
      setResultado(null)
      setPlano([])
      setErro(traduzirErro(saida.erro))
      setTentativas((t) => t + 1)
      setRodando(false)
      return
    }

    setResultado(saida.resultado)
    setPlano(planoDaConsulta(db, sql))
    setAba('resultado')

    const vereditoAtual = avaliar(sql, caso, referencia.current, saida.resultado)
    if (vereditoAtual.ok) {
      const tempo = tempoFinal ?? segundos
      const pontos = calcularPontos({ erros: tentativas, dicas, segundos: tempo })
      const estrelasGanhas = estrelas(pontos)
      setTempoFinal(tempo)
      setPontuacaoFinal({ pontos, estrelas: estrelasGanhas })
      atualizar((p) => {
        const anterior = p.casos[caso.id]
        if (anterior && anterior.pontos >= pontos) return p
        return {
          ...p,
          casos: {
            ...p.casos,
            [caso.id]: {
              tentativas,
              dicas,
              segundos: tempo,
              pontos,
              estrelas: estrelasGanhas,
              concluidoEm: new Date().toISOString(),
            },
          },
        }
      })
    } else {
      setVeredito(vereditoAtual)
      setTentativas((t) => t + 1)
    }
    setRodando(false)
  }

  const pedirDica = () => {
    if (dicas >= 3) return
    setDicas((d) => d + 1)
  }

  const usarEsqueleto = () => {
    const tabelas = caso.tabelas.map((t) => `--   ${t}`).join('\n')
    setSql(`-- Tabelas deste caso:\n${tabelas}\n\nSELECT \nFROM \nWHERE \n`)
  }

  const limpar = () => {
    setSql(`-- ${caso.titulo}\n\n`)
    setResultado(null)
    setErro(null)
    setVeredito(null)
    setPlano([])
  }

  const proximo = CASOS.find((c) => c.numero === caso.numero + 1)
  const resolvidoAgora = pontuacaoFinal !== null

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => navegar('casos')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-400 transition hover:text-brass-200"
        >
          <ChevronLeft size={14} aria-hidden="true" /> Todos os casos
        </button>
        <span className="text-slate-600">/</span>
        <span className="text-xs font-bold text-slate-300">Caso {String(caso.numero).padStart(2, '0')}</span>
        <span className="ml-auto flex items-center gap-3">
          <Difficulty nivel={caso.dificuldade} />
          {registro ? (
            <span className="chip bg-mint-400/10 text-mint-400">
              <CheckCircle2 size={12} aria-hidden="true" /> {registro.pontos} XP
            </span>
          ) : null}
        </span>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.85fr)]">
        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-brass-300">
              Dossiê · {caso.conceitos.join(' · ')}
            </p>
            <h1 className="mt-1 text-2xl font-black leading-tight text-slate-50">
              Caso {String(caso.numero).padStart(2, '0')} — {caso.titulo}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{caso.narrativa}</p>
            <div className="mt-3 rounded-xl border-l-2 border-brass-400 bg-brass-400/5 px-3 py-2">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-brass-300">A pergunta</p>
              <p className="mt-0.5 text-[14px] font-semibold leading-snug text-slate-100">{caso.pergunta}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {caso.tabelas.map((tabela) => (
                <span key={tabela} className="rounded bg-ink-600 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                  {tabela}
                </span>
              ))}
              {caso.regras.proibidoAsterisco ? (
                <span className="rounded bg-coral-400/10 px-2 py-0.5 text-[11px] font-bold text-coral-400">
                  sem SELECT *
                </span>
              ) : null}
              {caso.regras.joinsMinimos ? (
                <span className="rounded bg-sky-400/10 px-2 py-0.5 text-[11px] font-bold text-sky-400">
                  {caso.regras.joinsMinimos} JOIN(s)
                </span>
              ) : null}
              {caso.regras.exigirHaving ? (
                <span className="rounded bg-lilac-400/10 px-2 py-0.5 text-[11px] font-bold text-lilac-400">
                  GROUP BY + HAVING
                </span>
              ) : null}
              {caso.regras.limite ? (
                <span className="rounded bg-mint-400/10 px-2 py-0.5 text-[11px] font-bold text-mint-400">
                  LIMIT {caso.regras.limite}
                </span>
              ) : null}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              right={
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
                  <Clock size={11} aria-hidden="true" /> {formatarTempo(tempoContado)}
                </span>
              }
            >
              <Terminal size={13} className="text-brass-400" aria-hidden="true" /> Editor SQL
            </CardHeader>

            <div className="h-[260px] border-b border-edge bg-ink-950/40">
              <SqlEditor valor={sql} onChange={setSql} onExecutar={executar} desabilitado={!db} />
            </div>

            <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
              <button type="button" className="btn-primary !py-2 !text-[13px]" onClick={executar} disabled={!db || rodando}>
                <Play size={14} aria-hidden="true" /> Executar
                <kbd className="rounded bg-ink-950/30 px-1 text-[10px] font-bold">Ctrl ↵</kbd>
              </button>
              <button type="button" className="btn-ghost !py-2 !text-[13px]" onClick={usarEsqueleto}>
                Esqueleto
              </button>
              <button type="button" className="btn-ghost !py-2 !text-[13px]" onClick={limpar}>
                <RotateCcw size={13} aria-hidden="true" /> Limpar
              </button>
              <span className="ml-auto text-[11px] text-slate-500">
                {db ? 'SQLite em WebAssembly · somente leitura' : erroBanco ? 'banco indisponível' : 'carregando banco…'}
              </span>
            </div>
          </Card>

          {erroBanco ? (
            <div className="rounded-xl border border-coral-400/40 bg-coral-400/10 px-4 py-3 text-sm text-coral-400">
              {erroBanco}
            </div>
          ) : null}

          {erro ? (
            <div role="alert" className="animate-shake rounded-xl border border-coral-400/40 bg-coral-400/10 px-4 py-3 text-sm text-coral-400">
              <p className="flex items-center gap-2 font-bold">
                <XCircle size={15} aria-hidden="true" /> O SQLite recusou a consulta
              </p>
              <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-coral-400/90">{erro}</p>
            </div>
          ) : null}

          {veredito && !veredito.ok ? (
            <div role="status" className="rounded-xl border border-brass-400/40 bg-brass-400/10 px-4 py-3 text-sm">
              <p className="flex items-center gap-2 font-bold text-brass-200">
                <AlertTriangle size={15} aria-hidden="true" /> Ainda não é este resultado
              </p>
              {veredito.problemas.length > 0 ? (
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] text-brass-100/90">
                  {veredito.problemas.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              ) : null}
              {veredito.motivo ? <p className="mt-1.5 text-[13px] leading-relaxed text-brass-100/90">{veredito.motivo}</p> : null}
              <p className="mt-1 text-[11px] text-slate-500">
                Tentativa registrada: você está com {tentativas} erro(s) neste caso.
              </p>
            </div>
          ) : null}

          {resolvidoAgora && pontuacaoFinal ? (
            <div className="animate-pop rounded-2xl border border-mint-400/50 bg-mint-400/10 p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-mint-400/20">
                  <Sparkles size={20} className="text-mint-400" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-lg font-black text-mint-400">Caso encerrado!</p>
                  <p className="text-[13px] text-slate-300">
                    {pontuacaoFinal.pontos} pontos · {tentativas === 0 ? 'sem nenhum erro' : `${tentativas} erro(s)`} ·{' '}
                    {dicas === 0 ? 'sem dica' : `${dicas} dica(s)`} · {formatarTempo(tempoContado)}
                  </p>
                </div>
                <Stars valor={pontuacaoFinal.estrelas} size={18} />
                <div className="ml-auto flex flex-wrap gap-2">
                  {proximo ? (
                    <button type="button" className="btn-primary !py-2 !text-[13px]" onClick={() => navegar(`caso/${proximo.id}`)}>
                      Próximo caso <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  ) : (
                    <button type="button" className="btn-primary !py-2 !text-[13px]" onClick={() => navegar('normalizacao')}>
                      Ir ao laboratório <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  )}
                  <button type="button" className="btn-ghost !py-2 !text-[13px]" onClick={() => navegar('casos')}>
                    Voltar aos casos
                  </button>
                </div>
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-slate-400">
                {caso.explicacao} {registro && registro.pontos > pontuacaoFinal.pontos ? `Seu melhor resultado anterior (${registro.pontos} XP) foi mantido.` : ''}
              </p>
            </div>
          ) : null}

          <Card className="overflow-hidden">
            <div className="flex items-center gap-1 border-b border-edge px-2 pt-2">
              {[
                { id: 'resultado' as const, rotulo: 'Resultado' },
                { id: 'plano' as const, rotulo: 'Raio-X da consulta' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAba(item.id)}
                  aria-pressed={aba === item.id}
                  className={`rounded-t-lg px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition ${
                    aba === item.id ? 'bg-ink-600 text-brass-200' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {item.rotulo}
                </button>
              ))}
            </div>
            {aba === 'resultado' ? (
              <GradeResultado resultado={resultado} />
            ) : (
              <div className="p-3">
                {plano.length === 0 ? (
                  <p className="text-xs text-slate-500">Execute uma consulta para ver como o SQLite planeja acessar as tabelas.</p>
                ) : (
                  <ul className="space-y-1 font-mono text-[11.5px] text-slate-300">
                    {plano.map((linha, i) => (
                      <li key={i} className="rounded bg-ink-800/70 px-2 py-1">
                        {linha}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                  "SCAN" percorre a tabela inteira; "SEARCH ... USING INDEX" usa um índice. É o primeiro passo para
                  conversar sobre desempenho.
                </p>
              </div>
            )}
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader>Seu dossiê neste caso</CardHeader>
            <div className="space-y-3 p-4">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-edge bg-ink-800/70 py-2">
                  <p className="text-lg font-black text-slate-100">{tentativas}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">erros</p>
                </div>
                <div className="rounded-lg border border-edge bg-ink-800/70 py-2">
                  <p className="text-lg font-black text-slate-100">{dicas}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">dicas</p>
                </div>
                <div className="rounded-lg border border-edge bg-ink-800/70 py-2">
                  <p className="text-lg font-black text-slate-100">{formatarTempo(tempoContado)}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">tempo</p>
                </div>
              </div>
              <div className="rounded-xl bg-ink-950/60 p-3">
                <p className="flex items-center justify-between text-[11px] font-bold text-slate-400">
                  <span>Se acertar agora</span>
                  <span className="text-xl font-black text-brass-300">{pontosPotenciais} XP</span>
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Base 100 − erros − dicas + bônus de tempo. Mínimo de 20.
                </p>
              </div>
              {registro ? (
                <p className="rounded-lg border border-mint-400/30 bg-mint-400/5 px-2.5 py-1.5 text-[11px] text-mint-400">
                  Melhor resultado salvo: {registro.pontos} XP · {registro.estrelas} estrela(s).
                </p>
              ) : null}
            </div>
          </Card>

          <Card>
            <CardHeader right={<span className="text-[10px] text-slate-500">{dicas}/3</span>}>
              <Lightbulb size={13} className="text-brass-400" aria-hidden="true" /> Dicas
            </CardHeader>
            <div className="space-y-2 p-3">
              {caso.dicas.map((dica, indice) => {
                const liberada = indice < dicas
                return (
                  <div
                    key={indice}
                    className={`rounded-lg border px-2.5 py-2 text-[12px] leading-snug ${
                      liberada ? 'border-brass-400/30 bg-brass-400/5 text-brass-100/90' : 'border-edge bg-ink-800/60 text-slate-500'
                    }`}
                  >
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      Dica {indice + 1} · custa {CUSTO_DICA[indice + 1]} XP
                    </p>
                    <p className="mt-0.5">{liberada ? dica : 'Libere quando quiser — cada dica reduz a pontuação do caso.'}</p>
                  </div>
                )
              })}
              <button
                type="button"
                onClick={pedirDica}
                disabled={dicas >= 3}
                className="btn-ghost w-full !py-2 !text-[12px]"
              >
                <Lightbulb size={13} aria-hidden="true" />
                {dicas >= 3 ? 'Todas as dicas liberadas' : `Pedir dica ${dicas + 1} (−${CUSTO_DICA[dicas + 1]} XP)`}
              </button>
              <button
                type="button"
                onClick={() => setMostrarSolucao((v) => !v)}
                className="w-full rounded-lg px-2 py-1.5 text-[11px] font-bold text-slate-500 transition hover:text-slate-300"
              >
                <Eye size={12} className="mr-1 inline" aria-hidden="true" />
                {mostrarSolucao ? 'Ocultar solução comentada' : 'Ver solução comentada'}
              </button>
              {mostrarSolucao ? (
                <div className="rounded-lg border border-edge bg-ink-950/70 p-2.5">
                  <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-mint-400">
                    {caso.solucaoComentada}
                  </pre>
                  <p className="mt-2 text-[11.5px] leading-relaxed text-slate-400">{caso.explicacao}</p>
                </div>
              ) : null}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader>Mapa do banco</CardHeader>
            <PainelEsquema destacadas={caso.tabelas} />
          </Card>
        </aside>
      </div>
    </div>
  )
}
