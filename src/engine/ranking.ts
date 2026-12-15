import type { Progresso } from './progresso'
import { casosConcluidos, estrelasTotais, xpTotal } from './progresso'

export type Ficha = {
  nome: string
  turma: string
  xp: number
  casos: number
  estrelas: number
  medalhas: number
  data: string
}

const PREFIXO = 'OVA39'

function fnv1a(texto: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < texto.length; i += 1) {
    hash ^= texto.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0').slice(-4).toUpperCase()
}

function paraBase64(texto: string): string {
  const bytes = new TextEncoder().encode(texto)
  let binario = ''
  for (const byte of bytes) binario += String.fromCharCode(byte)
  // O hífen separa as partes do código, então o base64 usa ponto no lugar de "+".
  return btoa(binario).replace(/\+/g, '.').replace(/\//g, '_').replace(/=+$/, '')
}

function deBase64(texto: string): string {
  const normalizado = texto.replace(/[.-]/g, '+').replace(/_/g, '/')
  const binario = atob(normalizado)
  const bytes = Uint8Array.from(binario, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function fichaDe(progresso: Progresso): Ficha {
  return {
    nome: progresso.jogador.nome.trim() || 'Sem nome',
    turma: progresso.jogador.turma.trim() || 'Sem turma',
    xp: xpTotal(progresso),
    casos: casosConcluidos(progresso),
    estrelas: estrelasTotais(progresso),
    medalhas: progresso.medalhas.length,
    data: new Date().toISOString().slice(0, 10),
  }
}

export function codificarFicha(progresso: Progresso): string {
  const ficha = fichaDe(progresso)
  const corpo = paraBase64(
    JSON.stringify({
      v: 1,
      n: ficha.nome,
      t: ficha.turma,
      x: ficha.xp,
      c: ficha.casos,
      e: ficha.estrelas,
      m: ficha.medalhas,
      d: ficha.data,
    }),
  )
  return `${PREFIXO}-${corpo}-${fnv1a(corpo)}`
}

export function decodificarFicha(codigo: string): { ok: true; ficha: Ficha } | { ok: false; erro: string } {
  const texto = codigo.trim().replace(/\s+/g, '')
  const partes = texto.split('-')
  if (partes.length < 3 || partes[0] !== PREFIXO) {
    return { ok: false, erro: 'O código não parece uma ficha do OVA 39. Ele começa com OVA39-.' }
  }
  const hash = partes[partes.length - 1]
  // O corpo pode conter hífens (fichas antigas); o hash é sempre o último trecho.
  const corpo = partes.slice(1, -1).join('-')
  if (!/^[0-9A-F]{4}$/i.test(hash)) {
    return { ok: false, erro: 'O código está incompleto ou foi alterado (dígito de integridade não confere).' }
  }
  if (fnv1a(corpo) !== hash.toUpperCase()) {
    return { ok: false, erro: 'O código está incompleto ou foi alterado (dígito de integridade não confere).' }
  }
  try {
    const dados = JSON.parse(deBase64(corpo))
    if (dados.v !== 1 || typeof dados.x !== 'number') {
      return { ok: false, erro: 'Esta ficha foi gerada por outra versão do OVA.' }
    }
    return {
      ok: true,
      ficha: {
        nome: String(dados.n ?? 'Sem nome'),
        turma: String(dados.t ?? 'Sem turma'),
        xp: Number(dados.x) || 0,
        casos: Number(dados.c) || 0,
        estrelas: Number(dados.e) || 0,
        medalhas: Number(dados.m) || 0,
        data: String(dados.d ?? ''),
      },
    }
  } catch {
    return { ok: false, erro: 'Não foi possível ler o código da ficha.' }
  }
}

export function ranking(fichas: Ficha[]): Ficha[] {
  return [...fichas].sort((a, b) => b.xp - a.xp || b.estrelas - a.estrelas || a.nome.localeCompare(b.nome))
}
