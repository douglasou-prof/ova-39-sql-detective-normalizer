import { useMemo, useState } from 'react'
import { ClipboardCopy, Download, Medal, Plus, Trophy, Trash2, UserRound } from 'lucide-react'
import { MEDALHAS } from '../engine/pontuacao'
import { casosConcluidos, estrelasTotais, xpTotal, type Progresso } from '../engine/progresso'
import { codificarFicha, decodificarFicha, ranking, type Ficha } from '../engine/ranking'
import { Card, CardHeader, Stars } from '../components/ui'

const CHAVE_FICHAS = 'ova39:fichas:v1'

function carregarFichas(): Ficha[] {
  try {
    const bruto = localStorage.getItem(CHAVE_FICHAS)
    const dados = bruto ? (JSON.parse(bruto) as Ficha[]) : []
    return Array.isArray(dados) ? dados : []
  } catch {
    return []
  }
}

function salvarFichas(fichas: Ficha[]) {
  try {
    localStorage.setItem(CHAVE_FICHAS, JSON.stringify(fichas))
  } catch {
    // sem persistência: a lista continua em memória
  }
}

export function Ranking({
  progresso,
  navegar,
}: {
  progresso: Progresso
  navegar: (r: string) => void
}) {
  const [fichas, setFichas] = useState<Ficha[]>(carregarFichas)
  const [codigo, setCodigo] = useState('')
  const [mensagem, setMensagem] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)
  const [copiado, setCopiado] = useState(false)

  const fichaPropria = useMemo(() => {
    const bruta = decodificarFicha(codificarFicha(progresso))
    return bruta.ok ? bruta.ficha : null
  }, [progresso])

  const codigoProprio = useMemo(() => codificarFicha(progresso), [progresso])

  const lista = useMemo(() => ranking(fichas), [fichas])

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(codigoProprio)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 1800)
    } catch {
      setMensagem({ tipo: 'erro', texto: 'O navegador bloqueou a cópia. Selecione o código e copie manualmente.' })
    }
  }

  const adicionar = () => {
    const resultado = decodificarFicha(codigo)
    if (!resultado.ok) {
      setMensagem({ tipo: 'erro', texto: resultado.erro })
      return
    }
    const nova = resultado.ficha
    if (fichas.some((f) => f.nome === nova.nome && f.xp === nova.xp && f.data === nova.data)) {
      setMensagem({ tipo: 'erro', texto: 'Essa ficha já está na lista.' })
      return
    }
    const atualizadas = [...fichas, nova]
    setFichas(atualizadas)
    salvarFichas(atualizadas)
    setCodigo('')
    setMensagem({ tipo: 'ok', texto: `Ficha de ${nova.nome} adicionada.` })
  }

  const adicionarPropria = () => {
    if (!fichaPropria) return
    if (fichas.some((f) => f.nome === fichaPropria.nome && f.xp === fichaPropria.xp && f.data === fichaPropria.data)) {
      setMensagem({ tipo: 'erro', texto: 'Sua ficha atual já está na lista.' })
      return
    }
    const atualizadas = [...fichas, fichaPropria]
    setFichas(atualizadas)
    salvarFichas(atualizadas)
    setMensagem({ tipo: 'ok', texto: 'Sua ficha entrou no ranking.' })
  }

  const remover = (indice: number) => {
    const atualizadas = fichas.filter((_, i) => i !== indice)
    setFichas(atualizadas)
    salvarFichas(atualizadas)
  }

  const baixarCsv = () => {
    const linhas = [
      'posicao;nome;turma;xp;casos;estrelas;medalhas;data',
      ...lista.map((f, i) => `${i + 1};${f.nome};${f.turma};${f.xp};${f.casos};${f.estrelas};${f.medalhas};${f.data}`),
    ]
    const url = URL.createObjectURL(new Blob([`\uFEFF${linhas.join('\n')}`], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'ranking-ova39.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const nome = progresso.jogador.nome.trim()
  const medalhas = new Set(progresso.medalhas)

  return (
    <div className="space-y-4">
      <Card className="p-4 sm:p-5">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-brass-300">Encerramento</p>
        <h1 className="mt-1 text-2xl font-black leading-tight text-slate-50">Sua ficha de investigação</h1>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-400">
          A ficha é um código curto que resume seu desempenho. Ela fica só no seu navegador até você entregá-la ao
          professor — no chat da turma, no AVA ou na tela de ranking do professor.
        </p>
      </Card>

      <div className="grid gap-4 [&>*]:min-w-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Card>
          <CardHeader right={<span className="text-[10px] text-slate-500">ficha OVA39</span>}>
            <UserRound size={13} className="text-brass-400" aria-hidden="true" /> Seu resultado
          </CardHeader>
          <div className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brass-300 to-brass-500 text-base font-black text-ink-950">
                {(nome || '??').slice(0, 2).toUpperCase()}
              </span>
              <div>
                <p className="text-lg font-black text-slate-50">{nome || 'Sem nome'}</p>
                <p className="text-[12px] text-slate-400">{progresso.jogador.turma || 'Sem turma'}</p>
              </div>
              <div className="ml-auto text-right">
                <p className="text-3xl font-black text-brass-300">{xpTotal(progresso)}</p>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">XP total</p>
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-edge bg-ink-800/70 py-2">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">casos</dt>
                <dd className="text-lg font-black text-slate-100">{casosConcluidos(progresso)}/8</dd>
              </div>
              <div className="rounded-lg border border-edge bg-ink-800/70 py-2">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">estrelas</dt>
                <dd className="text-lg font-black text-slate-100">{estrelasTotais(progresso)}/24</dd>
              </div>
              <div className="rounded-lg border border-edge bg-ink-800/70 py-2">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">medalhas</dt>
                <dd className="text-lg font-black text-slate-100">{progresso.medalhas.length}/6</dd>
              </div>
            </dl>

            <label className="label mt-4 block" htmlFor="codigo-ficha">
              Código da ficha
            </label>
            <div className="mt-1 flex items-stretch gap-2">
              <input
                id="codigo-ficha"
                readOnly
                value={codigoProprio}
                onFocus={(e) => e.currentTarget.select()}
                className="field flex-1 !font-mono !text-[11px]"
              />
              <button type="button" className="btn-primary !px-3" onClick={copiar} aria-label="Copiar código da ficha">
                <ClipboardCopy size={15} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              {copiado ? 'Código copiado para a área de transferência.' : 'O código contém nome, turma, XP, casos, estrelas e medalhas.'}
            </p>

            {!nome ? (
              <p className="mt-2 rounded-lg border border-brass-400/30 bg-brass-400/5 px-2.5 py-1.5 text-[11.5px] text-brass-200">
                Você ainda não informou o nome. Use o botão de perfil no topo para que a ficha seja identificável.
              </p>
            ) : null}

            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-ghost !py-2 !text-[12.5px]" onClick={adicionarPropria}>
                <Plus size={13} aria-hidden="true" /> Colocar minha ficha no ranking
              </button>
              <button type="button" className="btn-ghost !py-2 !text-[12.5px]" onClick={() => navegar('professor')}>
                Área do professor
              </button>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader right={<span className="text-[10px] text-slate-500">{fichas.length} ficha(s)</span>}>
            <Trophy size={13} className="text-brass-400" aria-hidden="true" /> Ranking desta turma
          </CardHeader>
          <div className="p-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                className="field flex-1 !font-mono !text-[11px]"
                placeholder="Cole o código OVA39-… de um colega"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                aria-label="Código de ficha de colega"
              />
              <button type="button" className="btn-primary !py-2 !text-[12.5px]" onClick={adicionar}>
                Adicionar
              </button>
            </div>
            {mensagem ? (
              <p className={`mt-2 text-[11.5px] ${mensagem.tipo === 'ok' ? 'text-mint-400' : 'text-coral-400'}`}>{mensagem.texto}</p>
            ) : null}

            {lista.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-edge px-3 py-6 text-center text-[12px] text-slate-500">
                Nenhuma ficha ainda. Adicione a sua e as dos colegas para montar o Top 10 local.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-[12px]">
                  <thead>
                    <tr className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      <th className="px-2 py-1.5">#</th>
                      <th className="px-2 py-1.5">Nome</th>
                      <th className="px-2 py-1.5">Turma</th>
                      <th className="px-2 py-1.5 text-right">XP</th>
                      <th className="px-2 py-1.5">Estrelas</th>
                      <th className="px-2 py-1.5" />
                    </tr>
                  </thead>
                  <tbody>
                    {lista.slice(0, 10).map((f, i) => (
                      <tr key={`${f.nome}-${f.data}-${i}`} className={`border-t border-edge/70 ${i < 3 ? 'bg-brass-400/5' : ''}`}>
                        <td className="px-2 py-1.5 font-black text-brass-300">{i + 1}</td>
                        <td className="px-2 py-1.5 font-bold text-slate-100">{f.nome}</td>
                        <td className="px-2 py-1.5 text-slate-400">{f.turma}</td>
                        <td className="px-2 py-1.5 text-right font-mono font-bold text-slate-100">{f.xp}</td>
                        <td className="px-2 py-1.5">
                          <Stars valor={f.casos > 0 ? Math.round(f.estrelas / f.casos) : 0} size={11} />
                        </td>
                        <td className="px-2 py-1.5 text-right">
                          <button
                            type="button"
                            onClick={() => remover(fichas.indexOf(f))}
                            className="text-slate-600 transition hover:text-coral-400"
                            aria-label={`Remover ficha de ${f.nome}`}
                          >
                            <Trash2 size={12} aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-ghost !py-1.5 !text-[12px]" onClick={baixarCsv} disabled={lista.length === 0}>
                <Download size={13} aria-hidden="true" /> Baixar CSV
              </button>
              <p className="self-center text-[11px] text-slate-500">
                O ranking é local: cada pessoa monta o seu com os códigos recebidos.
              </p>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader>Medalhas</CardHeader>
        <div className="grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-3">
          {MEDALHAS.map((medalha) => {
            const ganha = medalhas.has(medalha.id)
            return (
              <div
                key={medalha.id}
                className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 ${
                  ganha ? 'border-brass-400/40 bg-brass-400/5' : 'border-edge bg-ink-800/50'
                }`}
              >
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${ganha ? 'bg-brass-400/20' : 'bg-ink-600'}`}>
                  <Medal size={15} className={ganha ? 'text-brass-300' : 'text-slate-600'} aria-hidden="true" />
                </span>
                <div>
                  <p className={`text-[12.5px] font-extrabold ${ganha ? 'text-brass-200' : 'text-slate-400'}`}>{medalha.nome}</p>
                  <p className="text-[11px] leading-snug text-slate-500">{medalha.descricao}</p>
                </div>
                <span className={`ml-auto text-[10px] font-extrabold uppercase ${ganha ? 'text-mint-400' : 'text-slate-600'}`}>
                  {ganha ? 'ok' : '—'}
                </span>
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
