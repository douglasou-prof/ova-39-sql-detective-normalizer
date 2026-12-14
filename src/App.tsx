import { useCallback, useEffect, useState } from 'react'
import { Layout } from './components/Layout'
import { CASOS } from './data/casos'
import {
  carregarProgresso,
  casosConcluidos,
  datasetsConcluidos,
  salvarProgresso,
  type Progresso,
} from './engine/progresso'
import { Inicio } from './telas/Inicio'
import { Investigacao } from './telas/Investigacao'
import { Normalizacao } from './telas/Normalizacao'
import { Ranking } from './telas/Ranking'
import { Professor } from './telas/Professor'

function concederMedalhas(progresso: Progresso): Progresso {
  const ganhas = new Set(progresso.medalhas)
  const caso22 = progresso.casos['rastro-das-22h']
  if (caso22 && caso22.tentativas === 0) ganhas.add('olho-clinico')
  const plantao = progresso.casos['plantao-noturno']
  if (plantao && plantao.tentativas === 0) ganhas.add('linha-do-tempo')
  if (casosConcluidos(progresso) >= 3) ganhas.add('zero-asterisco')
  if (Object.values(progresso.normalizacao).some((d) => d.concluidoEm && d.dicas === 0)) ganhas.add('arquiteto')
  if (datasetsConcluidos(progresso) >= 3) ganhas.add('cacador')
  if (progresso.casos['relatorio-auditoria']) ganhas.add('auditor')
  return { ...progresso, medalhas: [...ganhas] }
}

function rotaAtual(): string {
  return window.location.hash.replace(/^#\/?/, '') || 'casos'
}

export default function App() {
  const [progresso, setProgresso] = useState<Progresso>(carregarProgresso)
  const [rota, setRota] = useState<string>(rotaAtual)

  useEffect(() => {
    salvarProgresso(progresso)
  }, [progresso])

  useEffect(() => {
    const aoMudar = () => setRota(rotaAtual())
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [])

  const navegar = useCallback((destino: string) => {
    window.location.hash = destino
    setRota(destino)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const atualizar = useCallback((fn: (p: Progresso) => Progresso) => {
    setProgresso((anterior) => concederMedalhas(fn(anterior)))
  }, [])

  const [base, param] = rota.split('/')
  const caso = base === 'caso' ? CASOS.find((c) => c.id === param) : undefined

  let conteudo
  if (base === 'normalizacao') {
    conteudo = <Normalizacao progresso={progresso} atualizar={atualizar} navegar={navegar} />
  } else if (base === 'ranking') {
    conteudo = <Ranking progresso={progresso} navegar={navegar} />
  } else if (base === 'professor') {
    conteudo = <Professor navegar={navegar} />
  } else if (caso) {
    conteudo = (
      <Investigacao
        key={caso.id}
        caso={caso}
        progresso={progresso}
        atualizar={atualizar}
        navegar={navegar}
      />
    )
  } else {
    conteudo = <Inicio progresso={progresso} navegar={navegar} />
  }

  const rotaNav = base === 'caso' ? 'casos' : base === 'inicio' ? 'casos' : base

  return (
    <Layout
      rota={(rotaNav as 'casos') ?? 'casos'}
      navegar={navegar}
      progresso={progresso}
      atualizarJogador={(jogador) => setProgresso((p) => ({ ...p, jogador }))}
    >
      {conteudo}
    </Layout>
  )
}
