import type { Layout } from './normalizacao'

export type ProgressoCaso = {
  tentativas: number
  dicas: number
  segundos: number
  pontos: number
  estrelas: number
  concluidoEm: string
}

export type ProgressoDataset = {
  tentativas: number
  dicas: number
  pontos: number
  concluidoEm?: string
  layout?: Layout
}

export type Progresso = {
  versao: 1
  jogador: { nome: string; turma: string }
  casos: Record<string, ProgressoCaso>
  normalizacao: Record<string, ProgressoDataset>
  medalhas: string[]
  iniciadoEm: string
}

const CHAVE = 'ova39:progresso:v1'

export function progressoInicial(): Progresso {
  return {
    versao: 1,
    jogador: { nome: '', turma: '' },
    casos: {},
    normalizacao: {},
    medalhas: [],
    iniciadoEm: new Date().toISOString(),
  }
}

export function carregarProgresso(): Progresso {
  try {
    const bruto = localStorage.getItem(CHAVE)
    if (!bruto) return progressoInicial()
    const dados = JSON.parse(bruto) as Progresso
    if (dados.versao !== 1) return progressoInicial()
    return { ...progressoInicial(), ...dados, jogador: { ...progressoInicial().jogador, ...dados.jogador } }
  } catch {
    return progressoInicial()
  }
}

export function salvarProgresso(progresso: Progresso) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(progresso))
  } catch {
    // Armazenamento cheio ou bloqueado: o jogo continua funcionando sem persistir.
  }
}

export function limparProgresso() {
  try {
    localStorage.removeItem(CHAVE)
  } catch {
    // ignorado
  }
}

export function xpTotal(progresso: Progresso): number {
  const casos = Object.values(progresso.casos).reduce((soma, c) => soma + c.pontos, 0)
  const datasets = Object.values(progresso.normalizacao).reduce((soma, d) => soma + d.pontos, 0)
  return casos + datasets
}

export function estrelasTotais(progresso: Progresso): number {
  return Object.values(progresso.casos).reduce((soma, c) => soma + c.estrelas, 0)
}

export function casosConcluidos(progresso: Progresso): number {
  return Object.keys(progresso.casos).length
}

export function datasetsConcluidos(progresso: Progresso): number {
  return Object.values(progresso.normalizacao).filter((d) => d.concluidoEm).length
}

export function importarProgresso(json: string): Progresso | null {
  try {
    const dados = JSON.parse(json) as Progresso
    if (dados.versao !== 1 || typeof dados.casos !== 'object') return null
    return { ...progressoInicial(), ...dados }
  } catch {
    return null
  }
}
