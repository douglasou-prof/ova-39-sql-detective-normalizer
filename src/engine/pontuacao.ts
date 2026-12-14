export type EntradaPontuacao = {
  erros: number
  dicas: number
  segundos: number
}

export const CUSTO_DICA = [0, 15, 25, 35]
export const PENALIDADE_ERRO = 12
export const TETO_ERROS = 4

export function calcularPontos({ erros, dicas, segundos }: EntradaPontuacao): number {
  const descontoErros = Math.min(erros, TETO_ERROS) * PENALIDADE_ERRO
  const descontoDicas = CUSTO_DICA[Math.min(dicas, 3)]
  const bonusTempo = segundos <= 300 ? 10 : segundos <= 600 ? 5 : 0
  return Math.max(20, Math.min(100, Math.round(100 - descontoErros - descontoDicas + bonusTempo)))
}

export function estrelas(pontos: number): 1 | 2 | 3 {
  if (pontos >= 90) return 3
  if (pontos >= 65) return 2
  return 1
}

export type Patente = { nome: string; minimo: number; descricao: string }

export const PATENTES: Patente[] = [
  { nome: 'Aprendiz de Arquivo', minimo: 0, descricao: 'Começando a vasculhar os registros.' },
  { nome: 'Investigador de Dados', minimo: 200, descricao: 'Já lê o banco sem se perder.' },
  { nome: 'Detetive de Dados', minimo: 450, descricao: 'Liga tabelas com naturalidade.' },
  { nome: 'Perito Forense', minimo: 700, descricao: 'Domina consultas e modelagem.' },
  { nome: 'Auditor-Chefe', minimo: 900, descricao: 'Fecha o caso com relatório impecável.' },
]

export function patente(xp: number): Patente {
  return [...PATENTES].reverse().find((p) => xp >= p.minimo) ?? PATENTES[0]
}

export function proximaPatente(xp: number): Patente | undefined {
  return PATENTES.find((p) => p.minimo > xp)
}

export type Medalha = { id: string; nome: string; descricao: string }

export const MEDALHAS: Medalha[] = [
  { id: 'olho-clinico', nome: 'Olho clínico', descricao: 'Resolveu o caso das 22h na primeira tentativa.' },
  { id: 'zero-asterisco', nome: 'Zero asterisco', descricao: 'Concluiu três casos de investigação sem usar SELECT *.' },
  { id: 'arquiteto', nome: 'Arquiteto', descricao: 'Fechou uma 3FN sem pedir dica.' },
  { id: 'linha-do-tempo', nome: 'Linha do tempo', descricao: 'Acertou o caso do plantão noturno de primeira.' },
  { id: 'cacador', nome: 'Caçador de redundância', descricao: 'Normalizou os três datasets.' },
  { id: 'auditor', nome: 'Auditor', descricao: 'Concluiu o relatório final.' },
]

export function medalhaPorId(id: string): Medalha | undefined {
  return MEDALHAS.find((m) => m.id === id)
}
