import { ArrowRight, FlaskConical, Search, Table2, Timer, Trophy } from 'lucide-react'
import { CASOS } from '../data/casos'
import { DATASETS } from '../data/normalizacao'
import { ovaConfig } from '../ova.config'
import {
  casosConcluidos,
  datasetsConcluidos,
  estrelasTotais,
  xpTotal,
  type Progresso,
} from '../engine/progresso'
import { patente, proximaPatente } from '../engine/pontuacao'
import { Card, CardHeader, Difficulty, ProgressBar, Stars } from '../components/ui'

export function Inicio({ progresso, navegar }: { progresso: Progresso; navegar: (r: string) => void }) {
  const xp = xpTotal(progresso)
  const posto = patente(xp)
  const proximo = proximaPatente(xp)
  const feitos = casosConcluidos(progresso)
  const estrelas = estrelasTotais(progresso)
  const normalizados = datasetsConcluidos(progresso)
  const proximoCaso = CASOS.find((c) => !progresso.casos[c.id]) ?? CASOS[0]
  const emAndamento = feitos > 0 && feitos < CASOS.length

  return (
    <div className="space-y-6">
      <section className="surface relative overflow-hidden p-5 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brass-400/10 blur-3xl"
        />
        <div className="relative grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-brass-300">
              OVA {String(ovaConfig.numero).padStart(2, '0')} · {ovaConfig.disciplina}
            </p>
            <h1 className="mt-2 text-3xl font-black leading-[1.05] text-slate-50 sm:text-4xl xl:text-[44px]">
              {ovaConfig.titulo}
            </h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-slate-300">{ovaConfig.subtitulo}</p>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
              Um almoxarifado, oito casos de auditoria e uma planilha que ninguém consegue manter. Escreva SQL de
              verdade — executado em SQLite no seu navegador — e reconstrua o banco até a 3ª Forma Normal.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button type="button" className="btn-primary" onClick={() => navegar(`caso/${proximoCaso.id}`)}>
                {emAndamento ? 'Continuar de onde parei' : feitos === CASOS.length ? 'Revisar os casos' : 'Começar o primeiro caso'}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
              <button type="button" className="btn-ghost" onClick={() => navegar('normalizacao')}>
                <FlaskConical size={16} aria-hidden="true" /> Ir ao laboratório
              </button>
              <button type="button" className="btn-ghost" onClick={() => navegar('ranking')}>
                <Trophy size={16} aria-hidden="true" /> Minha ficha
              </button>
            </div>

            <dl className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { rotulo: 'XP', valor: xp },
                { rotulo: 'Casos', valor: `${feitos}/${CASOS.length}` },
                { rotulo: 'Estrelas', valor: `${estrelas}/${CASOS.length * 3}` },
                { rotulo: 'Planilhas', valor: `${normalizados}/${DATASETS.length}` },
              ].map((item) => (
                <div key={item.rotulo} className="rounded-xl border border-edge bg-ink-800/70 px-3 py-2">
                  <dt className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">{item.rotulo}</dt>
                  <dd className="mt-0.5 text-xl font-black text-slate-100">{item.valor}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-4">
              <ProgressBar
                valor={xp}
                max={proximo ? proximo.minimo : Math.max(900, xp)}
                label={`${posto.nome}${proximo ? ` · faltam ${proximo.minimo - xp} XP para ${proximo.nome}` : ' · patente máxima'}`}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-edge bg-ink-950/70 p-4 font-mono text-[11.5px] leading-relaxed shadow-soft">
            <div className="mb-2 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-coral-400" />
              <span className="h-2 w-2 rounded-full bg-brass-400" />
              <span className="h-2 w-2 rounded-full bg-mint-400" />
              <span className="ml-auto text-[10px] uppercase tracking-wider text-slate-500">consulta em execução</span>
            </div>
            <pre className="overflow-x-auto text-slate-300">
              <code>{`SELECT p.nome, SUM(m.quantidade) AS total
FROM movimentacoes m
JOIN produtos p ON p.id = m.produto_id
WHERE m.tipo = 'SAIDA'
GROUP BY p.nome
ORDER BY total DESC
LIMIT 3;`}</code>
            </pre>
            <div className="mt-3 overflow-hidden rounded-lg border border-edge">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-ink-800 text-brass-200">
                  <tr>
                    <th className="px-2 py-1 font-bold">nome</th>
                    <th className="px-2 py-1 font-bold">total</th>
                  </tr>
                </thead>
                <tbody className="text-slate-300">
                  <tr className="border-t border-edge/70">
                    <td className="px-2 py-1">Caneta azul</td>
                    <td className="px-2 py-1 text-sky-400">118</td>
                  </tr>
                  <tr className="border-t border-edge/70">
                    <td className="px-2 py-1">Papel A4</td>
                    <td className="px-2 py-1 text-sky-400">96</td>
                  </tr>
                  <tr className="border-t border-edge/70">
                    <td className="px-2 py-1">Cabo HDMI</td>
                    <td className="px-2 py-1 text-sky-400">41</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[10px] text-slate-500">3 linhas · 1 ms · nenhum servidor envolvido</p>
          </div>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        {[
          {
            icone: Search,
            ato: 'Ato 1',
            titulo: 'Investigar',
            texto: 'Cinco casos sobre o almoxarifado. Você escreve a consulta, o banco responde e o validador compara o resultado com o gabarito.',
            cor: 'text-brass-300',
          },
          {
            icone: Table2,
            ato: 'Ato 2',
            titulo: 'Modelar',
            texto: 'Três planilhas caóticas esperam por você: desempilhe grupos repetitivos, defina PKs e FKs e prove que a junção devolve a informação original.',
            cor: 'text-sky-400',
          },
          {
            icone: FlaskConical,
            ato: 'Ato 3',
            titulo: 'Voltar ao arquivo',
            texto: 'Os últimos casos exigem o banco modelado com cuidado: junções múltiplas, agregações e um relatório final de auditoria.',
            cor: 'text-mint-400',
          },
        ].map((bloco) => (
          <Card key={bloco.ato} className="p-4">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-600">
                <bloco.icone size={16} className={bloco.cor} aria-hidden="true" />
              </span>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-500">{bloco.ato}</p>
                <h2 className="text-sm font-extrabold text-slate-100">{bloco.titulo}</h2>
              </div>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-slate-400">{bloco.texto}</p>
          </Card>
        ))}
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-100">Os oito casos</h2>
            <p className="text-sm text-slate-400">
              Cada caso tem três dicas opcionais. Quanto menos você pedir, mais pontos leva.
            </p>
          </div>
          <span className="chip bg-ink-600 text-slate-300">
            <Timer size={12} aria-hidden="true" /> bônus de 10 XP até 5 min
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {CASOS.map((caso) => {
            const feito = progresso.casos[caso.id]
            return (
              <button
                key={caso.id}
                type="button"
                onClick={() => navegar(`caso/${caso.id}`)}
                className={`surface group flex flex-col p-4 text-left transition hover:border-brass-400/40 hover:bg-ink-600/60 ${
                  feito ? 'border-mint-400/30' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`grid h-8 w-8 place-items-center rounded-lg text-xs font-black ${
                      feito ? 'bg-mint-400/15 text-mint-400' : 'bg-ink-600 text-brass-300'
                    }`}
                  >
                    {String(caso.numero).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-extrabold text-slate-100">{caso.titulo}</h3>
                    <div className="mt-0.5 flex items-center gap-2">
                      <Difficulty nivel={caso.dificuldade} />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {caso.tabelas.join(' + ')}
                      </span>
                    </div>
                  </div>
                  <span className="ml-auto">
                    {feito ? <Stars valor={feito.estrelas} size={12} /> : null}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-[13px] leading-snug text-slate-400">{caso.pergunta}</p>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {caso.conceitos.slice(0, 3).map((conceito) => (
                    <span key={conceito} className="rounded bg-ink-600/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-400">
                      {conceito}
                    </span>
                  ))}
                  <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-bold text-brass-300 opacity-0 transition group-hover:opacity-100">
                    {feito ? 'revisar' : 'abrir'} <ArrowRight size={12} aria-hidden="true" />
                  </span>
                </div>
                {feito ? (
                  <p className="mt-2 text-[11px] font-bold text-mint-400">
                    {feito.pontos} XP · {feito.tentativas === 0 ? 'sem erro' : `${feito.tentativas} tentativa(s)`} ·{' '}
                    {feito.dicas === 0 ? 'sem dica' : `${feito.dicas} dica(s)`}
                  </p>
                ) : null}
              </button>
            )
          })}
        </div>
      </section>

      <section className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader>Como pontuar</CardHeader>
          <div className="space-y-2.5 p-4 text-[13px] leading-relaxed text-slate-400">
            <p>
              A base é <strong className="text-slate-200">100 pontos</strong>. Cada execução que não fecha o caso custa
              12 pontos (até quatro), e as dicas custam 15, 25 e 35. Terminar em até 5 minutos devolve 10 pontos; até
              10 minutos, 5. A nota mínima é 20 e a máxima é 100.
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="rounded-lg border border-edge bg-ink-800/70 p-2.5">
                <p className="text-lg font-black text-slate-100">90+</p>
                <p className="text-[11px] text-slate-400">3 estrelas: consulta precisa, sem consultar a solução.</p>
              </div>
              <div className="rounded-lg border border-edge bg-ink-800/70 p-2.5">
                <p className="text-lg font-black text-slate-100">65–89</p>
                <p className="text-[11px] text-slate-400">2 estrelas: chegou lá com alguma ajuda.</p>
              </div>
              <div className="rounded-lg border border-edge bg-ink-800/70 p-2.5">
                <p className="text-lg font-black text-slate-100">&lt; 65</p>
                <p className="text-[11px] text-slate-400">1 estrela: vale revisar a solução comentada.</p>
              </div>
            </div>
            <p className="text-[12px] text-slate-500">
              As regras de forma também contam: nada de <code className="text-brass-300">SELECT *</code> quando o
              enunciado pede colunas específicas, JOINs pelas chaves certas, GROUP BY/HAVING quando o caso exige e
              LIMIT no número pedido.
            </p>
          </div>
        </Card>

        <Card>
          <CardHeader>Seu arquivo pessoal</CardHeader>
          <div className="space-y-3 p-4 text-[13px] text-slate-400">
            <p>
              Nome, turma e progresso ficam salvos apenas neste navegador. No fim, a tela de ranking gera um código
              <span className="font-mono text-[11px] text-brass-300"> OVA39-…</span> que você entrega ao professor.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-ghost" onClick={() => navegar('ranking')}>
                <Trophy size={14} aria-hidden="true" /> Gerar minha ficha
              </button>
              <button type="button" className="btn-ghost" onClick={() => navegar('professor')}>
                Área do professor
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Professores: a área do professor lê os códigos da turma e monta o Top 10 com exportação em CSV.
            </p>
          </div>
        </Card>
      </section>
    </div>
  )
}
