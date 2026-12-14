import { useState, type ReactNode } from 'react'
import { BookOpen, Database, Info, UserRound } from 'lucide-react'
import { ovaConfig } from '../ova.config'
import { AboutModal } from './AboutModal'
import { GitHubIcon, Modal } from './ui'
import type { Progresso } from '../engine/progresso'
import { xpTotal } from '../engine/progresso'
import { patente as calcularPatente } from '../engine/pontuacao'

type Rota = 'inicio' | 'casos' | 'normalizacao' | 'ranking' | 'professor'

const NAV: { id: Rota; rotulo: string }[] = [
  { id: 'casos', rotulo: 'Casos' },
  { id: 'normalizacao', rotulo: 'Normalização' },
  { id: 'ranking', rotulo: 'Ranking' },
]

export function Layout({
  children,
  rota,
  navegar,
  progresso,
  atualizarJogador,
}: {
  children: ReactNode
  rota: Rota
  navegar: (r: Rota) => void
  progresso: Progresso
  atualizarJogador: (jogador: { nome: string; turma: string }) => void
}) {
  const [sobre, setSobre] = useState(false)
  const [perfil, setPerfil] = useState(false)
  const [nome, setNome] = useState(progresso.jogador.nome)
  const [turma, setTurma] = useState(progresso.jogador.turma)
  const xp = xpTotal(progresso)
  const posto = calcularPatente(xp)

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-brass-400 focus:px-4 focus:py-2 focus:text-ink-950"
      >
        Pular para o conteúdo
      </a>

      <header className="sticky top-0 z-30 border-b border-edge bg-ink-900/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1500px] items-center gap-3 px-3 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={() => navegar('inicio')}
            className="flex items-center gap-2.5 text-left"
            aria-label="Ir para o início"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brass-300 to-brass-500 text-sm font-black text-ink-950 shadow-lift">
              39
            </span>
            <span className="hidden sm:block">
              <span className="block text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-brass-400">
                {ovaConfig.disciplina} · OVA {ovaConfig.numero}
              </span>
              <span className="block text-sm font-extrabold leading-tight text-slate-50">
                {ovaConfig.tituloCurto}
              </span>
            </span>
          </button>

          <nav aria-label="Seções do OVA" className="ml-2 flex items-center gap-1 overflow-x-auto">
            {NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navegar(item.id)}
                aria-current={rota === item.id || (rota === 'casos' && item.id === 'casos') ? 'page' : undefined}
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-semibold transition ${
                  rota === item.id
                    ? 'bg-brass-400/10 text-brass-300'
                    : 'text-slate-400 hover:bg-ink-700 hover:text-slate-100'
                }`}
              >
                {item.rotulo}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-xl border border-edge-soft bg-ink-800 px-3 py-1.5 text-xs font-bold sm:flex">
              <Database size={14} className="text-brass-400" aria-hidden="true" />
              {xp} <span className="font-medium text-slate-500">XP</span>
            </span>
            <button
              type="button"
              onClick={() => setPerfil(true)}
              className="flex items-center gap-2 rounded-xl border border-edge-soft bg-ink-800 px-2 py-1.5 text-xs font-bold text-slate-200 transition hover:border-brass-400/50"
              aria-label="Abrir perfil do jogador"
            >
              <span className="grid h-6 w-6 place-items-center rounded-full bg-ink-600 text-[10px] text-brass-200">
                {progresso.jogador.nome ? progresso.jogador.nome.slice(0, 2).toUpperCase() : <UserRound size={12} />}
              </span>
              <span className="hidden max-w-[110px] truncate md:block">
                {progresso.jogador.nome || 'Seu nome'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSobre(true)}
              className="rounded-xl border border-edge-soft bg-ink-800 p-2 text-slate-300 transition hover:border-brass-400/50 hover:text-brass-200"
              aria-label="Sobre o OVA"
            >
              <BookOpen size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main id="conteudo" className="mx-auto w-full max-w-[1500px] flex-1 px-3 py-4 sm:px-6 sm:py-6">
        {children}
      </main>

      <footer className="border-t border-edge bg-ink-900/80">
        <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-1.5 px-3 py-3 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <span className="font-extrabold text-slate-300">
              © {ovaConfig.ano} {ovaConfig.autor.nome}
            </span>{' '}
            · {ovaConfig.autor.cargo} · IFPR — {ovaConfig.autor.campus} · OVA {String(ovaConfig.numero).padStart(2, '0')}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="chip bg-mint-400/10 text-mint-400">Conteúdo CC BY-NC-SA 4.0</span>
            <span className="chip bg-sky-400/10 text-sky-400">Código MIT</span>
            <button type="button" onClick={() => setSobre(true)} className="inline-flex items-center gap-1 font-bold text-brass-300 hover:underline">
              <Info size={12} aria-hidden="true" /> Sobre
            </button>
            <a
              href={ovaConfig.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-bold text-brass-300 hover:underline"
            >
              <GitHubIcon size={12} /> Repositório
            </a>
          </div>
        </div>
      </footer>

      <AboutModal open={sobre} onClose={() => setSobre(false)} />

      <Modal open={perfil} onClose={() => setPerfil(false)} title="Seu perfil">
        <p className="text-slate-400">
          O nome e a turma aparecem na sua ficha de resultado. Eles ficam apenas neste dispositivo.
        </p>
        <label className="label mt-4 block" htmlFor="perfil-nome">
          Nome
        </label>
        <input
          id="perfil-nome"
          className="field mt-1"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Como você quer ser chamado"
          maxLength={40}
        />
        <label className="label mt-3 block" htmlFor="perfil-turma">
          Turma
        </label>
        <input
          id="perfil-turma"
          className="field mt-1"
          value={turma}
          onChange={(e) => setTurma(e.target.value)}
          placeholder="Ex.: 3º ano Informática"
          maxLength={30}
        />
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-soft" onClick={() => setPerfil(false)}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              atualizarJogador({ nome: nome.trim(), turma: turma.trim() })
              setPerfil(false)
            }}
          >
            Salvar
          </button>
        </div>
        <p className="mt-4 text-xs text-slate-500">
          Patente atual: <strong className="text-slate-300">{posto.nome}</strong> · {posto.descricao}
        </p>
      </Modal>
    </div>
  )
}
