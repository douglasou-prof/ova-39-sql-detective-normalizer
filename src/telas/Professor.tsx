import { useState } from 'react'
import { CheckCircle2, ClipboardList, Download, GraduationCap, ShieldCheck, XCircle } from 'lucide-react'
import { decodificarFicha, ranking, type Ficha } from '../engine/ranking'
import { Card, CardHeader, Stars } from '../components/ui'

type Processamento = {
  validas: Ficha[]
  invalidas: { codigo: string; erro: string }[]
}

const ROTEIRO = [
  { tempo: '0–10 min', atividade: 'Abertura do caso', detalhe: 'Contextualizar o almoxarifado do campus e apresentar o banco (mapa do esquema).' },
  { tempo: '10–25 min', atividade: 'Casos 1 e 2', detalhe: 'Projeção, filtro e ordenação com o grupo inteiro; discutir por que SELECT * não serve aqui.' },
  { tempo: '25–50 min', atividade: 'Casos 3 a 5', detalhe: 'Junções e agregações em duplas. Circular pelos grupos e usar as dicas como andaime.' },
  { tempo: '50–75 min', atividade: 'Laboratório de normalização', detalhe: 'Desempilhar a planilha do almoxarifado, justificar PKs e FKs e validar a junção sem perda.' },
  { tempo: '75–95 min', atividade: 'Casos 6 a 8', detalhe: 'Relatórios com HAVING e subconsultas; cada dupla apresenta uma decisão.' },
  { tempo: '95–100 min', atividade: 'Fechamento', detalhe: 'Síntese, geração da ficha OVA39 e entrega do código.' },
]

const RUBRICA = [
  { criterio: 'Consulta correta', peso: '40%', criterioDesc: 'O resultado bate com o gabarito, inclusive a ordem quando pedida.' },
  { criterio: 'Uso das cláusulas', peso: '20%', criterioDesc: 'JOIN pelas chaves certas, GROUP BY/HAVING e LIMIT no lugar.' },
  { criterio: 'Modelagem', peso: '25%', criterioDesc: '1FN, 2FN e 3FN alcançadas com PKs e FKs coerentes e junção sem perda.' },
  { criterio: 'Autonomia', peso: '15%', criterioDesc: 'Poucas tentativas e poucas dicas; explicar a solução em voz alta.' },
]

export function Professor({ navegar }: { navegar: (r: string) => void }) {
  const [texto, setTexto] = useState('')
  const [processamento, setProcessamento] = useState<Processamento | null>(null)
  const [copiado, setCopiado] = useState(false)

  const processar = () => {
    const tokens = texto
      .split(/[\s,;]+/)
      .map((t) => t.trim())
      .filter(Boolean)
    const validas: Ficha[] = []
    const invalidas: { codigo: string; erro: string }[] = []
    const vistos = new Set<string>()

    for (const token of tokens) {
      const resultado = decodificarFicha(token)
      if (!resultado.ok) {
        invalidas.push({ codigo: token, erro: resultado.erro })
        continue
      }
      const chave = `${resultado.ficha.nome}|${resultado.ficha.data}|${resultado.ficha.xp}`
      if (vistos.has(chave)) continue
      vistos.add(chave)
      validas.push(resultado.ficha)
    }
    setProcessamento({ validas, invalidas })
  }

  const lista = processamento ? ranking(processamento.validas) : []
  const media = lista.length ? Math.round(lista.reduce((s, f) => s + f.xp, 0) / lista.length) : 0
  const turmas = new Set(lista.map((f) => f.turma)).size
  const casos = lista.length ? (lista.reduce((s, f) => s + f.casos, 0) / lista.length).toFixed(1) : '0'

  const baixarCsv = () => {
    const linhas = [
      'posicao;nome;turma;xp;casos;estrelas;medalhas;data',
      ...lista.map((f, i) => `${i + 1};${f.nome};${f.turma};${f.xp};${f.casos};${f.estrelas};${f.medalhas};${f.data}`),
    ]
    const url = URL.createObjectURL(new Blob([`\uFEFF${linhas.join('\n')}`], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'top10-ova39.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const copiarModelo = async () => {
    try {
      await navigator.clipboard.writeText(
        'Nome da ficha | Turma | OVA39-...\n\nCole os códigos recebidos no painel da área do professor.',
      )
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 1600)
    } catch {
      setCopiado(false)
    }
  }

  return (
    <div className="space-y-4">
      <Card className="p-4 sm:p-5">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-sky-400">Docente</p>
        <h1 className="mt-1 text-2xl font-black leading-tight text-slate-50">Área do professor</h1>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-400">
          Cole os códigos das fichas recebidas (um por linha ou separados por espaço) para montar o Top 10 da turma.
          Tudo acontece no seu navegador: nenhum dado sai do dispositivo.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-ghost !py-2 !text-[12.5px]" onClick={copiarModelo}>
            <ClipboardList size={14} aria-hidden="true" /> {copiado ? 'Modelo copiado!' : 'Copiar modelo de entrega'}
          </button>
          <button type="button" className="btn-ghost !py-2 !text-[12.5px]" onClick={() => navegar('casos')}>
            Ver os casos
          </button>
        </div>
      </Card>

      <div className="grid gap-4 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Card>
          <CardHeader>
            <GraduationCap size={13} className="text-brass-400" aria-hidden="true" /> Códigos da turma
          </CardHeader>
          <div className="p-3">
            <label className="label" htmlFor="codigos">
              Fichas OVA39
            </label>
            <textarea
              id="codigos"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              rows={10}
              spellCheck={false}
              placeholder={'OVA39-eyJ2Ijox...-A1B2\nOVA39-eyJ2Ijox...-C3D4'}
              className="field mt-1 !font-mono !text-[11px] leading-relaxed"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" className="btn-primary !py-2 !text-[12.5px]" onClick={processar} disabled={!texto.trim()}>
                Montar Top 10
              </button>
              <button
                type="button"
                className="btn-ghost !py-2 !text-[12.5px]"
                onClick={() => {
                  setTexto('')
                  setProcessamento(null)
                }}
              >
                Limpar
              </button>
              <span className="ml-auto text-[11px] text-slate-500">{texto.trim() ? `${texto.trim().split(/\s+/).length} item(ns)` : 'aguardando códigos'}</span>
            </div>

            <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-edge bg-ink-800/60 px-2.5 py-2 text-[11px] leading-snug text-slate-500">
              <ShieldCheck size={13} className="mt-0.5 shrink-0 text-mint-400" aria-hidden="true" />
              O código tem um dígito de integridade que detecta cópia incompleta, mas não é uma assinatura
              criptográfica. Para nota formal, confira o nome do estudante.
            </p>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader right={processamento ? <span className="text-[10px] text-slate-500">{lista.length} válida(s)</span> : null}>
            <CheckCircle2 size={13} className="text-mint-400" aria-hidden="true" /> Resultado
          </CardHeader>
          {!processamento ? (
            <p className="px-4 py-10 text-center text-[12.5px] text-slate-500">
              O Top 10 aparece aqui depois de processar os códigos.
            </p>
          ) : (
            <div className="p-3">
              <dl className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-edge bg-ink-800/70 py-2">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">média XP</dt>
                  <dd className="text-lg font-black text-slate-100">{media}</dd>
                </div>
                <div className="rounded-lg border border-edge bg-ink-800/70 py-2">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">casos (média)</dt>
                  <dd className="text-lg font-black text-slate-100">{casos}</dd>
                </div>
                <div className="rounded-lg border border-edge bg-ink-800/70 py-2">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">turmas</dt>
                  <dd className="text-lg font-black text-slate-100">{turmas}</dd>
                </div>
              </dl>

              {lista.length === 0 ? (
                <p className="mt-3 rounded-lg border border-coral-400/30 bg-coral-400/5 px-3 py-2 text-[12px] text-coral-400">
                  Nenhuma ficha válida encontrada. Confira se o código começa com OVA39-.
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
                        <th className="px-2 py-1.5 text-right">Casos</th>
                        <th className="px-2 py-1.5">Estrelas</th>
                        <th className="px-2 py-1.5 text-right">Med.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lista.slice(0, 10).map((f, i) => (
                        <tr key={`${f.nome}-${f.data}-${i}`} className={`border-t border-edge/70 ${i < 3 ? 'bg-brass-400/5' : ''}`}>
                          <td className="px-2 py-1.5 font-black text-brass-300">{i + 1}</td>
                          <td className="px-2 py-1.5 font-bold text-slate-100">{f.nome}</td>
                          <td className="px-2 py-1.5 text-slate-400">{f.turma}</td>
                          <td className="px-2 py-1.5 text-right font-mono font-bold text-slate-100">{f.xp}</td>
                          <td className="px-2 py-1.5 text-right text-slate-300">{f.casos}/8</td>
                          <td className="px-2 py-1.5">
                            <Stars valor={f.casos > 0 ? Math.round(f.estrelas / f.casos) : 0} size={11} />
                          </td>
                          <td className="px-2 py-1.5 text-right text-slate-300">{f.medalhas}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {processamento.invalidas.length > 0 ? (
                <details className="mt-3 rounded-lg border border-coral-400/30 bg-coral-400/5 px-3 py-2">
                  <summary className="cursor-pointer text-[12px] font-bold text-coral-400">
                    {processamento.invalidas.length} código(s) com problema
                  </summary>
                  <ul className="mt-1.5 space-y-1">
                    {processamento.invalidas.slice(0, 8).map((item, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-[11px] text-slate-400">
                        <XCircle size={11} className="mt-0.5 shrink-0 text-coral-400" aria-hidden="true" />
                        <span>
                          <span className="font-mono text-slate-500">{item.codigo.slice(0, 26)}…</span> — {item.erro}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}

              <button type="button" className="btn-ghost mt-3 !py-1.5 !text-[12px]" onClick={baixarCsv} disabled={lista.length === 0}>
                <Download size={13} aria-hidden="true" /> Baixar Top 10 em CSV
              </button>
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-4 [&>*]:min-w-0 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>Roteiro de 100 minutos</CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="px-3 py-2">Tempo</th>
                  <th className="px-3 py-2">Atividade</th>
                  <th className="px-3 py-2">O que acontece</th>
                </tr>
              </thead>
              <tbody>
                {ROTEIRO.map((linha) => (
                  <tr key={linha.tempo} className="border-t border-edge/70">
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-brass-300">{linha.tempo}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-bold text-slate-200">{linha.atividade}</td>
                    <td className="px-3 py-2 text-slate-400">{linha.detalhe}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader>Rubrica de avaliação</CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="px-3 py-2">Critério</th>
                  <th className="px-3 py-2">Peso</th>
                  <th className="px-3 py-2">O que observar</th>
                </tr>
              </thead>
              <tbody>
                {RUBRICA.map((linha) => (
                  <tr key={linha.criterio} className="border-t border-edge/70">
                    <td className="whitespace-nowrap px-3 py-2 font-bold text-slate-200">{linha.criterio}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-brass-300">{linha.peso}</td>
                    <td className="px-3 py-2 text-slate-400">{linha.criterioDesc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-edge px-3 py-2 text-[11px] leading-snug text-slate-500">
            Sugestão: peça uma justificativa oral curta para cada caso resolvido — a ficha mostra o resultado, a
            explicação mostra o aprendizado.
          </p>
        </Card>
      </div>
    </div>
  )
}
