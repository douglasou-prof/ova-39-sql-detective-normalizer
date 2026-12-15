import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCopy,
  FlaskConical,
  GitBranch,
  KeyRound,
  Lightbulb,
  Link2,
  Plus,
  Table2,
  X,
  XCircle,
} from 'lucide-react'
import { DATASETS, DATASET_POR_ID, type Dataset } from '../data/normalizacao'
import {
  colunasDaRelacao,
  gerarDdl,
  layoutInicial,
  linhasDaRelacao,
  validarLayout,
  type Layout,
  type ResultadoEtapa,
  type TabelaLayout,
} from '../engine/normalizacao'
import type { Progresso } from '../engine/progresso'
import { Card, CardHeader, ProgressBar } from '../components/ui'

const CUSTO_DICA = 10

function resumoColunas(dataset: Dataset, colunas: string[]): string {
  const mapa = new Map([...dataset.colunas, ...dataset.colunas1fn].map((c) => [c.id, c.nome]))
  return colunas.map((c) => mapa.get(c) ?? c).join(', ')
}

function Etapa({
  titulo,
  etapa,
  descricao,
}: {
  titulo: string
  etapa: ResultadoEtapa
  descricao: string
}) {
  return (
    <div className={`rounded-xl border p-3 ${etapa.ok ? 'border-mint-400/30 bg-mint-400/5' : 'border-edge bg-ink-800/50'}`}>
      <div className="flex items-center gap-2">
        {etapa.ok ? (
          <CheckCircle2 size={15} className="shrink-0 text-mint-400" aria-hidden="true" />
        ) : (
          <XCircle size={15} className="shrink-0 text-coral-400" aria-hidden="true" />
        )}
        <p className="text-[12.5px] font-extrabold text-slate-100">{titulo}</p>
        <span className={`ml-auto text-[10px] font-extrabold uppercase tracking-wider ${etapa.ok ? 'text-mint-400' : 'text-slate-500'}`}>
          {etapa.ok ? 'ok' : 'pendente'}
        </span>
      </div>
      <p className="mt-1 text-[11.5px] leading-snug text-slate-500">{descricao}</p>
      {etapa.problemas.length > 0 ? (
        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11.5px] leading-snug text-coral-400/90">
          {etapa.problemas.slice(0, 4).map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      ) : null}
      {etapa.achados.length > 0 ? (
        <div className="mt-1.5 space-y-1">
          {etapa.achados.slice(0, 2).map((a) => (
            <p key={`${a.tabela}-${a.coluna}-${a.dependencia}`} className="rounded bg-ink-950/50 px-2 py-1 text-[11px] leading-snug text-slate-400">
              <span className="font-mono text-brass-300">{a.dependencia}</span>
              {a.exemplo ? <span className="block text-slate-500">{a.exemplo}</span> : null}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function Normalizacao({
  progresso,
  atualizar,
  navegar,
}: {
  progresso: Progresso
  atualizar: (fn: (p: Progresso) => Progresso) => void
  navegar: (r: string) => void
}) {
  const [datasetId, setDatasetId] = useState(DATASETS[0].id)
  const dataset = DATASET_POR_ID[datasetId] as Dataset
  const [layouts, setLayouts] = useState<Record<string, Layout>>(() => {
    const saida: Record<string, Layout> = {}
    for (const d of DATASETS) saida[d.id] = progresso.normalizacao[d.id]?.layout ?? layoutInicial(d)
    return saida
  })
  const [dicas, setDicas] = useState<Record<string, number>>(() =>
    Object.fromEntries(DATASETS.map((d) => [d.id, progresso.normalizacao[d.id]?.dicas ?? 0])),
  )
  const [selecionadas, setSelecionadas] = useState<string[]>([])
  const [destino, setDestino] = useState<string>('')
  const [mostrarDdl, setMostrarDdl] = useState(false)
  const [copiado, setCopiado] = useState(false)

  const layout = layouts[datasetId]
  const dicasAtuais = dicas[datasetId] ?? 0
  const registro = progresso.normalizacao[datasetId]
  const concluido = Boolean(registro?.concluidoEm)

  const validacao = useMemo(() => validarLayout(dataset, layout), [dataset, layout])
  const pontosFinais = Math.max(20, Math.min(100, validacao.pontos - CUSTO_DICA * dicasAtuais))

  useEffect(() => {
    atualizar((p) => {
      const normalizacao = { ...p.normalizacao }
      for (const d of DATASETS) {
        const anterior = normalizacao[d.id]
        normalizacao[d.id] = {
          tentativas: anterior?.tentativas ?? 0,
          dicas: dicas[d.id] ?? 0,
          pontos: anterior?.pontos ?? 0,
          concluidoEm: anterior?.concluidoEm,
          layout: layouts[d.id],
        }
      }
      return { ...p, normalizacao }
    })
  }, [layouts, dicas, atualizar])

  const atualizarLayout = (transformar: (atual: Layout) => Layout) =>
    setLayouts((todos) => ({ ...todos, [datasetId]: transformar(todos[datasetId]) }))

  const moverColuna = (coluna: string, destinoId: string | null) => {
    atualizarLayout((atual) => {
      const tabelas = atual.tabelas.map((t) => ({
        ...t,
        colunas: t.colunas.filter((c) => c !== coluna),
        pk: t.pk.filter((c) => c !== coluna),
        fks: t.fks.filter((f) => f.coluna !== coluna),
      }))
      const naPlanilha = atual.naPlanilha.filter((c) => c !== coluna)
      if (destinoId === null) {
        return { ...atual, tabelas, naPlanilha: [...naPlanilha, coluna] }
      }
      return {
        ...atual,
        tabelas: tabelas.map((t) => (t.id === destinoId ? { ...t, colunas: [...t.colunas, coluna] } : t)),
        naPlanilha,
      }
    })
    setSelecionadas((atual) => atual.filter((c) => c !== coluna))
  }

  const moverSelecionadas = () => {
    const alvo = destino || null
    for (const coluna of selecionadas) moverColuna(coluna, alvo)
    setSelecionadas([])
  }

  const novaTabela = () => {
    atualizarLayout((atual) => {
      const numero = atual.tabelas.length + 1
      const nova: TabelaLayout = {
        id: `t${Date.now()}`,
        nome: `tabela_${numero}`,
        colunas: [],
        pk: [],
        fks: [],
      }
      return { ...atual, tabelas: [...atual.tabelas, nova] }
    })
  }

  const removerTabela = (tabelaId: string) => {
    atualizarLayout((atual) => {
      const alvo = atual.tabelas.find((t) => t.id === tabelaId)
      if (!alvo) return atual
      return {
        ...atual,
        tabelas: atual.tabelas.filter((t) => t.id !== tabelaId),
        naPlanilha: [...atual.naPlanilha, ...alvo.colunas],
      }
    })
  }

  const renomearTabela = (tabelaId: string, nome: string) => {
    atualizarLayout((atual) => {
      const anterior = atual.tabelas.find((t) => t.id === tabelaId)
      if (!anterior) return atual
      return {
        ...atual,
        tabelas: atual.tabelas.map((t) => ({
          ...t,
          nome: t.id === tabelaId ? nome : t.nome,
          fks: t.fks.map((f) => (f.tabela === anterior.nome ? { ...f, tabela: nome } : f)),
        })),
      }
    })
  }

  const alternarPk = (tabelaId: string, coluna: string) => {
    atualizarLayout((atual) => ({
      ...atual,
      tabelas: atual.tabelas.map((t) => {
        if (t.id !== tabelaId) return t
        const tem = t.pk.includes(coluna)
        return {
          ...t,
          pk: tem ? t.pk.filter((c) => c !== coluna) : [...t.pk, coluna],
          fks: tem ? t.fks : t.fks.filter((f) => f.coluna !== coluna),
        }
      }),
    }))
  }

  const definirFk = (tabelaId: string, coluna: string, valor: string) => {
    atualizarLayout((atual) => {
      const alvo = atual.tabelas.find((t) => t.id === tabelaId)
      if (!alvo) return atual
      const semFk = alvo.fks.filter((f) => f.coluna !== coluna)
      const fks = valor
        ? [...semFk, (() => {
            const [tabelaRef, colunaRef] = valor.split('|')
            const tabela = atual.tabelas.find((t) => t.id === tabelaRef)
            return { coluna, tabela: tabela?.nome ?? tabelaRef, colunaRef }
          })()]
        : semFk
      return { ...atual, tabelas: atual.tabelas.map((t) => (t.id === tabelaId ? { ...t, fks } : t)) }
    })
  }

  const desempilhar = () => {
    atualizarLayout(() => ({
      tabelas: [],
      naPlanilha: dataset.colunas1fn.map((c) => c.id),
      desempilhado: true,
    }))
    setSelecionadas([])
  }

  const concluir = () => {
    atualizar((p) => {
      const anterior = p.normalizacao[datasetId]
      if (anterior?.concluidoEm && anterior.pontos >= pontosFinais) return p
      return {
        ...p,
        normalizacao: {
          ...p.normalizacao,
          [datasetId]: {
            tentativas: anterior?.tentativas ?? 0,
            dicas: dicasAtuais,
            pontos: pontosFinais,
            concluidoEm: new Date().toISOString(),
            layout: layouts[datasetId],
          },
        },
      }
    })
  }

  const copiarDdl = async () => {
    try {
      await navigator.clipboard.writeText(gerarDdl(layout.tabelas))
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 1800)
    } catch {
      setCopiado(false)
    }
  }

  const colunasVisiveis = colunasDaRelacao(dataset, layout.desempilhado)
  const linhasVisiveis = linhasDaRelacao(dataset, layout.desempilhado)
  const nomeMapa = new Map(colunasVisiveis.map((c) => [c.id, c.nome]))
  const todasTabelas = layout.tabelas

  return (
    <div className="space-y-4">
      <Card className="p-4 sm:p-5">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-sky-400">Ato 2 · Laboratório</p>
        <h1 className="mt-1 text-2xl font-black leading-tight text-slate-50">Laboratório de Normalização</h1>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-400">
          Arraste as colunas para as tabelas (ou selecione e use o botão "Mover"). Defina a chave primária de cada
          tabela, ligue as tabelas com chaves estrangeiras e acompanhe a validação de 1FN, 2FN e 3FN ao vivo — sem
          botão de "verificar".
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {DATASETS.map((d, indice) => {
            const feito = Boolean(progresso.normalizacao[d.id]?.concluidoEm)
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setDatasetId(d.id)
                  setSelecionadas([])
                  setDestino('')
                }}
                aria-pressed={datasetId === d.id}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-[12.5px] font-bold transition ${
                  datasetId === d.id
                    ? 'border-brass-400/60 bg-brass-400/10 text-brass-200'
                    : 'border-edge bg-ink-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="font-mono text-[10px] text-slate-500">0{indice + 1}</span>
                {d.titulo}
                {feito ? <CheckCircle2 size={13} className="text-mint-400" aria-hidden="true" /> : null}
              </button>
            )
          })}
        </div>
      </Card>

      <div className="grid gap-4 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <CardHeader right={<span className="font-mono text-[10px] text-slate-500">{dataset.origem}</span>}>
              <Table2 size={13} className="text-sky-400" aria-hidden="true" /> Planilha de origem
            </CardHeader>
            <div className="border-b border-edge bg-ink-800/40 px-3 py-2">
              <p className="text-[12px] leading-snug text-slate-400">{dataset.descricao}</p>
              {dataset.grupoRepetido && !layout.desempilhado ? (
                <div className="mt-2 rounded-lg border border-coral-400/30 bg-coral-400/5 px-2.5 py-2">
                  <p className="text-[11px] font-bold text-coral-400">
                    Grupo repetitivo: {dataset.grupoRepetido.rotulo}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{dataset.grupoRepetido.explicacao}</p>
                  <button type="button" className="btn-primary mt-2 !py-1.5 !text-[12px]" onClick={desempilhar}>
                    <GitBranch size={13} aria-hidden="true" /> Desempilhar colunas repetidas
                  </button>
                </div>
              ) : null}

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-500">
                  {selecionadas.length === 0 ? 'Clique nos cabeçalhos para selecionar colunas' : `${selecionadas.length} coluna(s) selecionada(s)`}
                </span>
                <select
                  className="field !w-auto !py-1 !text-[12px]"
                  value={destino}
                  onChange={(e) => setDestino(e.target.value)}
                  aria-label="Destino das colunas selecionadas"
                >
                  <option value="">Planilha</option>
                  {todasTabelas.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nome || '(sem nome)'}
                    </option>
                  ))}
                </select>
                <button type="button" className="btn-ghost !py-1 !text-[12px]" onClick={moverSelecionadas} disabled={selecionadas.length === 0}>
                  Mover
                </button>
                <button type="button" className="btn-ghost !py-1 !text-[12px]" onClick={novaTabela}>
                  <Plus size={13} aria-hidden="true" /> Nova tabela
                </button>
              </div>
            </div>

            <div className="max-h-[330px] overflow-auto">
              <table className="w-full border-collapse text-left text-[11.5px]">
                <thead className="sticky top-0 z-10 bg-ink-800">
                  <tr>
                    {colunasVisiveis.map((coluna) => {
                      const estaNaPlanilha = layout.naPlanilha.includes(coluna.id)
                      const selecionada = selecionadas.includes(coluna.id)
                      return (
                        <th key={coluna.id} scope="col" className="border-b border-edge p-0">
                          <button
                            type="button"
                            draggable={estaNaPlanilha}
                            onDragStart={(e) => {
                              e.dataTransfer.setData('text/plain', `coluna:${coluna.id}`)
                              e.dataTransfer.effectAllowed = 'move'
                            }}
                            onClick={() =>
                              estaNaPlanilha &&
                              setSelecionadas((atual) =>
                                atual.includes(coluna.id) ? atual.filter((c) => c !== coluna.id) : [...atual, coluna.id],
                              )
                            }
                            disabled={!estaNaPlanilha}
                            aria-pressed={selecionada}
                            title={estaNaPlanilha ? 'Clique para selecionar ou arraste para uma tabela' : 'Coluna já movida'}
                            className={`w-full whitespace-nowrap px-2 py-2 text-left font-mono text-[10.5px] font-bold transition ${
                              !estaNaPlanilha
                                ? 'cursor-default text-slate-600 line-through'
                                : selecionada
                                  ? 'bg-brass-400/20 text-brass-200'
                                  : 'cursor-grab text-sky-300 hover:bg-ink-600'
                            }`}
                          >
                            {coluna.nome}
                          </button>
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {linhasVisiveis.slice(0, 12).map((linha, i) => (
                    <tr key={i} className="odd:bg-ink-800/40">
                      {colunasVisiveis.map((coluna) => (
                        <td
                          key={coluna.id}
                          className={`whitespace-nowrap border-b border-edge/60 px-2 py-1.5 ${
                            layout.naPlanilha.includes(coluna.id) ? 'text-slate-300' : 'text-slate-600'
                          } ${coluna.tipo === 'numero' ? 'font-mono text-sky-400' : ''}`}
                        >
                          {linha[coluna.id] || <span className="text-slate-600">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-edge px-3 py-1.5 text-[10.5px] text-slate-500">
              {linhasVisiveis.length} linha(s) · {colunasVisiveis.length} coluna(s) · {layout.naPlanilha.length} ainda na
              planilha
            </p>
          </Card>

          <Card>
            <CardHeader right={<span className="text-[11px] font-bold text-brass-300">{validacao.pontos}/100</span>}>
              <FlaskConical size={13} className="text-mint-400" aria-hidden="true" /> Validação ao vivo
            </CardHeader>
            <div className="space-y-2 p-3">
              <ProgressBar valor={validacao.pontos} max={100} />
              <Etapa
                titulo="1ª Forma Normal"
                etapa={validacao.etapa1}
                descricao="Toda coluna na planilha foi distribuída, não há grupo repetitivo e cada tabela tem chave primária única."
              />
              <Etapa
                titulo="2ª Forma Normal"
                etapa={validacao.etapa2}
                descricao="Nenhum atributo depende só de parte de uma chave composta."
              />
              <Etapa
                titulo="3ª Forma Normal"
                etapa={validacao.etapa3}
                descricao="Nenhum atributo não-chave depende de outro atributo não-chave."
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <Etapa titulo="Chaves estrangeiras" etapa={validacao.fks} descricao="As ligações apontam para chaves primárias existentes." />
                <Etapa titulo="Junção sem perda" etapa={validacao.juncao} descricao="Juntando as tabelas pelas FKs, a planilha original volta inteira." />
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-edge bg-ink-800/50 p-3">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Nota se concluir agora</p>
                  <p className="text-2xl font-black text-slate-100">
                    {pontosFinais} <span className="text-xs font-bold text-slate-500">/ 100</span>
                  </p>
                </div>
                <div className="ml-auto flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-ghost !py-2 !text-[12.5px]"
                    onClick={() => setMostrarDdl((v) => !v)}
                    disabled={layout.tabelas.length === 0}
                  >
                    {mostrarDdl ? 'Ocultar DDL' : 'Ver DDL'}
                  </button>
                  <button type="button" className="btn-primary !py-2 !text-[12.5px]" onClick={concluir} disabled={!validacao.tudoOk}>
                    <CheckCircle2 size={14} aria-hidden="true" /> Concluir planilha
                  </button>
                </div>
              </div>

              {concluido ? (
                <p className="rounded-lg border border-mint-400/30 bg-mint-400/5 px-3 py-2 text-[12px] text-mint-400">
                  Planilha concluída com {registro?.pontos} XP
                  {registro?.dicas ? ` · ${registro.dicas} dica(s)` : ' · sem dicas'}.
                </p>
              ) : null}

              {mostrarDdl ? (
                <div className="rounded-xl border border-edge bg-ink-950/70 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">DDL do seu modelo</p>
                    <button type="button" className="inline-flex items-center gap-1 text-[11px] font-bold text-brass-300 hover:underline" onClick={copiarDdl}>
                      <ClipboardCopy size={12} aria-hidden="true" /> {copiado ? 'Copiado!' : 'Copiar'}
                    </button>
                  </div>
                  <pre className="overflow-x-auto whitespace-pre font-mono text-[11px] leading-relaxed text-sky-300">
                    {gerarDdl(layout.tabelas)}
                  </pre>
                </div>
              ) : null}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader right={<span className="text-[10px] text-slate-500">{layout.tabelas.length} tabela(s)</span>}>
              <Table2 size={13} className="text-brass-400" aria-hidden="true" /> Sua mesa de modelagem
            </CardHeader>
            <div className="space-y-2.5 p-3">
              <div
                onDragOver={(e) => {
                  if (e.dataTransfer.types.includes('text/plain')) e.preventDefault()
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  const dados = e.dataTransfer.getData('text/plain')
                  if (dados.startsWith('coluna:')) moverColuna(dados.slice(7), null)
                }}
                className={`rounded-xl border border-dashed px-3 py-2 text-[11.5px] ${
                  layout.naPlanilha.length > 0 ? 'border-brass-400/40 bg-brass-400/5 text-brass-200' : 'border-edge text-slate-500'
                }`}
              >
                <p className="font-bold">Planilha ({layout.naPlanilha.length} colunas)</p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                  {layout.naPlanilha.length === 0
                    ? 'Todas as colunas estão distribuídas.'
                    : `Arraste um cabeçalho para uma tabela ou selecione e use "Mover".`}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {layout.naPlanilha.map((id) => (
                    <span key={id} className="inline-flex items-center gap-1 rounded bg-ink-600 px-1.5 py-0.5 font-mono text-[10.5px] text-slate-300">
                      {nomeMapa.get(id) ?? id}
                      <button
                        type="button"
                        onClick={() => setSelecionadas((s) => [...s, id])}
                        className="text-slate-500 hover:text-brass-300"
                        aria-label={`Selecionar ${id}`}
                      >
                        <Plus size={10} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {layout.tabelas.map((tabela) => {
                const outras = layout.tabelas.filter((t) => t.id !== tabela.id && t.pk.length > 0)
                return (
                  <div
                    key={tabela.id}
                    onDragOver={(e) => {
                      if (e.dataTransfer.types.includes('text/plain')) e.preventDefault()
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      const dados = e.dataTransfer.getData('text/plain')
                      if (dados.startsWith('coluna:')) moverColuna(dados.slice(7), tabela.id)
                    }}
                    className="rounded-xl border border-edge bg-ink-800/70 p-2.5"
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        value={tabela.nome}
                        onChange={(e) => renomearTabela(tabela.id, e.target.value)}
                        className="min-w-0 flex-1 rounded-lg border border-edge-soft bg-ink-900 px-2 py-1 font-mono text-[12px] font-bold text-brass-200 focus:border-brass-400/70 focus:outline-none"
                        aria-label="Nome da tabela"
                        maxLength={30}
                      />
                      <span className="rounded bg-ink-600 px-1.5 py-0.5 text-[10px] font-bold text-slate-400">
                        {tabela.colunas.length} col.
                      </span>
                      <button
                        type="button"
                        onClick={() => removerTabela(tabela.id)}
                        className="rounded p-1 text-slate-500 transition hover:bg-coral-400/10 hover:text-coral-400"
                        aria-label={`Remover tabela ${tabela.nome}`}
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    </div>

                    <ul className="mt-2 space-y-1">
                      {tabela.colunas.length === 0 ? (
                        <li className="rounded border border-dashed border-edge px-2 py-2 text-center text-[11px] text-slate-600">
                          Arraste colunas para cá
                        </li>
                      ) : null}
                      {tabela.colunas.map((coluna) => {
                        const ehpk = tabela.pk.includes(coluna)
                        const fk = tabela.fks.find((f) => f.coluna === coluna)
                        const valorFk = fk ? `${layout.tabelas.find((t) => t.nome === fk.tabela)?.id ?? ''}|${fk.colunaRef}` : ''
                        return (
                          <li key={coluna} className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => alternarPk(tabela.id, coluna)}
                              aria-pressed={ehpk}
                              title={ehpk ? 'Remover chave primária' : 'Definir como chave primária'}
                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] transition ${
                                ehpk ? 'bg-brass-400/20 text-brass-200' : 'text-slate-300 hover:bg-ink-600'
                              }`}
                            >
                              <KeyRound size={10} aria-hidden="true" className={ehpk ? 'text-brass-400' : 'text-slate-600'} />
                              {coluna}
                            </button>
                            {!ehpk ? (
                              <select
                                value={valorFk}
                                onChange={(e) => definirFk(tabela.id, coluna, e.target.value)}
                                aria-label={`Chave estrangeira de ${coluna}`}
                                className={`max-w-[150px] rounded border bg-ink-900 px-1 py-0.5 text-[10.5px] ${
                                  fk ? 'border-sky-400/50 text-sky-300' : 'border-edge-soft text-slate-500'
                                }`}
                              >
                                <option value="">FK…</option>
                                {outras.map((outra) =>
                                  outra.pk.map((pk) => (
                                    <option key={`${outra.id}-${pk}`} value={`${outra.id}|${pk}`}>
                                      {outra.nome}.{pk}
                                    </option>
                                  )),
                                )}
                              </select>
                            ) : (
                              <span className="text-[10px] font-bold uppercase text-brass-400">PK</span>
                            )}
                            <button
                              type="button"
                              onClick={() => moverColuna(coluna, null)}
                              className="ml-auto text-slate-600 transition hover:text-coral-400"
                              aria-label={`Devolver ${coluna} à planilha`}
                            >
                              <ArrowLeft size={11} aria-hidden="true" />
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                    {tabela.fks.length > 0 ? (
                      <p className="mt-1.5 flex items-center gap-1 text-[10.5px] text-sky-400">
                        <Link2 size={10} aria-hidden="true" /> {tabela.fks.map((f) => `${f.coluna} → ${f.tabela}.${f.colunaRef}`).join(' · ')}
                      </p>
                    ) : null}
                  </div>
                )
              })}

              <button type="button" className="w-full rounded-xl border border-dashed border-edge px-3 py-2 text-[12px] font-bold text-slate-500 transition hover:border-brass-400/50 hover:text-brass-300" onClick={novaTabela}>
                <Plus size={13} className="mr-1 inline" aria-hidden="true" /> Nova tabela
              </button>
            </div>
          </Card>

          <Card>
            <CardHeader right={<span className="text-[10px] text-slate-500">{dicasAtuais}/3</span>}>
              <Lightbulb size={13} className="text-brass-400" aria-hidden="true" /> Dicas da planilha
            </CardHeader>
            <div className="space-y-2 p-3">
              {dataset.dicas.map((dica, indice) => {
                const liberada = indice < dicasAtuais
                return (
                  <div
                    key={indice}
                    className={`rounded-lg border px-2.5 py-2 text-[12px] leading-snug ${
                      liberada ? 'border-brass-400/30 bg-brass-400/5 text-brass-100/90' : 'border-edge bg-ink-800/60 text-slate-500'
                    }`}
                  >
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      Dica {indice + 1} · custa {CUSTO_DICA} XP
                    </p>
                    <p className="mt-0.5">{liberada ? dica : 'Cada dica reduz a nota final da planilha.'}</p>
                  </div>
                )
              })}
              <button
                type="button"
                className="btn-ghost w-full !py-2 !text-[12px]"
                disabled={dicasAtuais >= 3}
                onClick={() => setDicas((atual) => ({ ...atual, [datasetId]: Math.min(3, (atual[datasetId] ?? 0) + 1) }))}
              >
                <Lightbulb size={13} aria-hidden="true" />
                {dicasAtuais >= 3 ? 'Todas as dicas liberadas' : `Pedir dica ${dicasAtuais + 1} (−${CUSTO_DICA} XP)`}
              </button>
              <p className="text-[11px] leading-snug text-slate-500">
                A validação também mostra um contraexemplo dos dados quando encontra dependência parcial ou transitiva.
              </p>
            </div>
          </Card>

          <Card className="p-4">
            <p className="text-[12px] font-bold text-slate-200">Dica de modelagem</p>
            <p className="mt-1 text-[12px] leading-relaxed text-slate-400">
              Antes de arrastar, pergunte para cada coluna: "de quem eu dependo?". A resposta indica a tabela onde ela
              deve ficar. Colunas como {resumoColunas(dataset, dataset.colunas.slice(0, 3).map((c) => c.id))} costumam
              se repetir — sinal de que pertencem a outra entidade.
            </p>
            <button type="button" className="btn-ghost mt-2 !py-1.5 !text-[12px]" onClick={() => navegar('ranking')}>
              Ver minha ficha
            </button>
          </Card>
        </div>
      </div>
    </div>
  )
}
