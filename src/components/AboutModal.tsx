import { ShieldCheck, Target } from 'lucide-react'
import { ovaConfig } from '../ova.config'
import { Modal } from './ui'

export function AboutModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={ovaConfig.titulo} wide>
      <p className="text-slate-300">{ovaConfig.descricao}</p>

      <div className="mt-4 rounded-xl border border-edge bg-ink-800/70 p-4">
        <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-brass-300">
          <Target size={14} aria-hidden="true" /> Objetivos de aprendizagem
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-300">
          {ovaConfig.objetivos.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
      </div>

      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-ink-800/70 p-3">
          <dt className="label">Disciplinas</dt>
          <dd className="mt-1 font-semibold text-slate-100">{ovaConfig.disciplinasVinculadas.join(' · ')}</dd>
        </div>
        <div className="rounded-xl bg-ink-800/70 p-3">
          <dt className="label">Público-alvo</dt>
          <dd className="mt-1 font-semibold text-slate-100">{ovaConfig.publico}</dd>
        </div>
        <div className="rounded-xl bg-ink-800/70 p-3">
          <dt className="label">Autoria</dt>
          <dd className="mt-1 font-semibold text-slate-100">
            {ovaConfig.autor.nome} — {ovaConfig.autor.cargo}
            <br />
            {ovaConfig.autor.instituicao} — {ovaConfig.autor.campus}
          </dd>
        </div>
        <div className="rounded-xl bg-ink-800/70 p-3">
          <dt className="label">Ano e categoria</dt>
          <dd className="mt-1 font-semibold text-slate-100">
            {ovaConfig.ano} · {ovaConfig.categoria}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex items-start gap-3 rounded-xl border border-mint-400/30 bg-mint-400/5 p-4">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-mint-400" aria-hidden="true" />
        <p className="text-slate-300">
          <strong className="text-slate-100">Privacidade:</strong> o OVA funciona inteiramente no navegador. Nenhuma
          consulta, nome ou resultado é enviado a servidores — o progresso fica apenas no armazenamento local do
          dispositivo e pode ser apagado a qualquer momento.
        </p>
      </div>

      <p className="mt-4 text-xs text-slate-400">
        Conteúdo: {ovaConfig.licencaConteudo} · Código: {ovaConfig.licencaCodigo} · Uso educacional livre, com
        atribuição ao autor e à instituição.
      </p>
    </Modal>
  )
}
