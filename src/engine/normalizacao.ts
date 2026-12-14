import type { Dataset, Linha } from '../data/normalizacao'

export type Fk = { coluna: string; tabela: string; colunaRef: string }

export type TabelaLayout = {
  id: string
  nome: string
  colunas: string[]
  pk: string[]
  fks: Fk[]
}

export type Layout = {
  tabelas: TabelaLayout[]
  naPlanilha: string[]
  desempilhado: boolean
}

export type Dependencia = {
  determinant: string[]
  dependent: string
}

export type Achado = {
  tabela: string
  coluna: string
  dependencia: string
  mensagem: string
  exemplo?: string
}

export type ResultadoEtapa = {
  ok: boolean
  problemas: string[]
  achados: Achado[]
}

export type ResultadoValidacao = {
  etapa1: ResultadoEtapa
  etapa2: ResultadoEtapa
  etapa3: ResultadoEtapa
  fks: ResultadoEtapa
  juncao: ResultadoEtapa
  tudoOk: boolean
  pontos: number
}

export function layoutInicial(dataset: Dataset): Layout {
  return {
    tabelas: [],
    naPlanilha: dataset.colunas.map((c) => c.id),
    desempilhado: !dataset.grupoRepetido,
  }
}

export function colunasDaRelacao(dataset: Dataset, desempilhado: boolean) {
  return desempilhado ? dataset.colunas1fn : dataset.colunas
}

export function linhasDaRelacao(dataset: Dataset, desempilhado: boolean): Linha[] {
  return desempilhado ? dataset.linhas1fn : dataset.linhas
}

/** FDs declaradas (regras de negócio) por dataset. */
export function dependencias(dataset: Dataset): Dependencia[] {
  switch (dataset.id) {
    case 'almoxarifado':
      return [
        { determinant: ['cod_mov'], dependent: 'data' },
        { determinant: ['cod_mov'], dependent: 'funcionario' },
        { determinant: ['funcionario'], dependent: 'email' },
        { determinant: ['funcionario'], dependent: 'setor' },
        { determinant: ['setor'], dependent: 'centro_custo' },
        { determinant: ['produto'], dependent: 'categoria' },
        { determinant: ['produto'], dependent: 'preco' },
        { determinant: ['produto'], dependent: 'fornecedor' },
        { determinant: ['cod_mov', 'produto'], dependent: 'qtd' },
      ]
    case 'matriculas':
      return [
        { determinant: ['aluno'], dependent: 'turno' },
        { determinant: ['turno'], dependent: 'sala' },
        { determinant: ['disciplina'], dependent: 'professor' },
        { determinant: ['aluno', 'disciplina'], dependent: 'nota' },
      ]
    case 'clinica':
      return [
        { determinant: ['consulta'], dependent: 'data' },
        { determinant: ['consulta'], dependent: 'paciente' },
        { determinant: ['consulta'], dependent: 'convenio' },
        { determinant: ['consulta'], dependent: 'medico' },
        { determinant: ['medico'], dependent: 'especialidade' },
        { determinant: ['consulta', 'procedimento'], dependent: 'valor' },
      ]
    default:
      return []
  }
}

function valores(linha: Linha, colunas: string[]): string {
  return colunas.map((c) => linha[c] ?? '').join('§')
}

/** Confere se a dependência se sustenta nos dados (para o contraexemplo). */
export function dependenciaVale(linhas: Linha[], det: string[], dep: string): boolean {
  const vistos = new Map<string, string>()
  for (const linha of linhas) {
    const chave = valores(linha, det)
    const valor = linha[dep] ?? ''
    const anterior = vistos.get(chave)
    if (anterior !== undefined && anterior !== valor) return false
    vistos.set(chave, valor)
  }
  return true
}

export function exemploDependencia(linhas: Linha[], det: string[], dep: string): string | undefined {
  const grupos = new Map<string, Linha[]>()
  for (const linha of linhas) {
    const chave = valores(linha, det)
    const lista = grupos.get(chave) ?? []
    lista.push(linha)
    grupos.set(chave, lista)
  }
  for (const lista of grupos.values()) {
    if (lista.length >= 2 && lista[0][dep] === lista[1][dep]) {
      const a = lista[0]
      const descricao = det.map((d) => `${d} = "${a[d]}"`).join(', ')
      return `As linhas com ${descricao} repetem ${dep} = "${a[dep]}"${det.length === 1 ? ` mesmo variando ${Object.keys(a).find((k) => !det.includes(k) && k !== dep) ?? 'os demais campos'}` : ''}.`
    }
  }
  return undefined
}

/** Projeta a relação nas colunas da tabela, como conjunto (sem linhas repetidas). */
function linhasDaTabela(tabela: TabelaLayout, relacao: Linha[]): Linha[] {
  const vistos = new Set<string>()
  const saida: Linha[] = []
  for (const linha of relacao) {
    const projetada = Object.fromEntries(tabela.colunas.map((c) => [c, linha[c] ?? '']))
    const chave = tabela.colunas.map((c) => projetada[c]).join('§')
    if (vistos.has(chave)) continue
    vistos.add(chave)
    saida.push(projetada)
  }
  return saida
}

function nomes(dataset: Dataset, ids: string[]): string {
  const mapa = new Map([...dataset.colunas, ...dataset.colunas1fn].map((c) => [c.id, c.nome]))
  return ids.map((id) => mapa.get(id) ?? id).join(', ')
}

export function descreverDependencia(dataset: Dataset, fd: Dependencia): string {
  return `${nomes(dataset, fd.determinant)} → ${nomes(dataset, [fd.dependent])}`
}

function subconjuntosProprios(pk: string[]): string[][] {
  if (pk.length < 2) return []
  const saida: string[][] = []
  const total = 1 << pk.length
  for (let mascara = 1; mascara < total - 1; mascara += 1) {
    const sub: string[] = []
    for (let i = 0; i < pk.length; i += 1) if (mascara & (1 << i)) sub.push(pk[i])
    saida.push(sub)
  }
  return saida
}

export function validar1fn(dataset: Dataset, layout: Layout): ResultadoEtapa {
  const problemas: string[] = []
  const achados: Achado[] = []

  if (layout.naPlanilha.length > 0) {
    problemas.push(
      `Ainda há ${layout.naPlanilha.length} coluna(s) na planilha: ${layout.naPlanilha.join(', ')}. Arraste todas para uma tabela.`,
    )
  }

  if (dataset.grupoRepetido && !layout.desempilhado) {
    problemas.push(
      'O grupo repetitivo ainda existe. Clique em "Desempilhar colunas repetidas" para transformar cada produto em uma linha.',
    )
  }

  for (const tabela of layout.tabelas) {
    if (!tabela.nome.trim()) problemas.push('Toda tabela precisa de um nome.')
    if (tabela.pk.length === 0) {
      problemas.push(`A tabela ${tabela.nome || '(sem nome)'} não tem chave primária. Clique na chave ao lado da coluna.`)
    }
  }

  const relacao = linhasDaRelacao(dataset, layout.desempilhado)
  for (const tabela of layout.tabelas) {
    if (tabela.pk.length === 0) continue
    const linhas = linhasDaTabela(tabela, relacao)
    const vistos = new Set<string>()
    let repetiu = false
    for (const linha of linhas) {
      const chave = tabela.pk.map((c) => (linha[c] ?? '').trim()).join('§')
      if (vistos.has(chave)) {
        repetiu = true
        break
      }
      vistos.add(chave)
    }
    if (repetiu) {
      problemas.push(
        `A chave de ${tabela.nome} (${tabela.pk.join(', ')}) não identifica uma única linha: há valores repetidos. A tabela ainda guarda informação de mais de uma entidade.`,
      )
    }
  }

  const nomesUsados = layout.tabelas.map((t) => t.nome.trim().toLowerCase()).filter(Boolean)
  const duplicados = nomesUsados.filter((n, i) => nomesUsados.indexOf(n) !== i)
  if (duplicados.length) problemas.push(`Há tabelas com o mesmo nome: ${[...new Set(duplicados)].join(', ')}.`)

  return { ok: problemas.length === 0, problemas, achados }
}

export function validar2fn(dataset: Dataset, layout: Layout): ResultadoEtapa {
  const problemas: string[] = []
  const achados: Achado[] = []
  const relacao = linhasDaRelacao(dataset, layout.desempilhado)
  const fds = dependencias(dataset)

  for (const tabela of layout.tabelas) {
    if (tabela.pk.length < 2) continue
    const linhas = linhasDaTabela(tabela, relacao)
    const naTabela = new Set(tabela.colunas)

    for (const fd of fds) {
      if (!fd.determinant.every((d) => naTabela.has(d)) || !naTabela.has(fd.dependent)) continue
      if (tabela.pk.includes(fd.dependent)) continue
      const parcial = subconjuntosProprios(tabela.pk).some(
        (sub) =>
          fd.determinant.length <= sub.length &&
          fd.determinant.every((d) => sub.includes(d)) &&
          dependenciaVale(linhas, fd.determinant, fd.dependent),
      )
      if (parcial) {
        achados.push({
          tabela: tabela.nome,
          coluna: fd.dependent,
          dependencia: descreverDependencia(dataset, fd),
          mensagem: `A coluna ${fd.dependent} depende de ${fd.determinant.join(', ')}, não da chave completa (${tabela.pk.join(', ')}).`,
          exemplo: exemploDependencia(linhas, fd.determinant, fd.dependent),
        })
      }
    }
  }

  for (const a of achados) {
    problemas.push(`Dependência parcial em ${a.tabela}: ${a.mensagem}`)
  }

  return { ok: problemas.length === 0, problemas, achados }
}

export function validar3fn(dataset: Dataset, layout: Layout): ResultadoEtapa {
  const problemas: string[] = []
  const achados: Achado[] = []
  const relacao = linhasDaRelacao(dataset, layout.desempilhado)
  const fds = dependencias(dataset)

  for (const tabela of layout.tabelas) {
    const linhas = linhasDaTabela(tabela, relacao)
    const naTabela = new Set(tabela.colunas)
    const naoChaves = tabela.colunas.filter((c) => !tabela.pk.includes(c))

    for (const fd of fds) {
      if (!fd.determinant.every((d) => naTabela.has(d)) || !naTabela.has(fd.dependent)) continue
      if (tabela.pk.includes(fd.dependent)) continue
      const determinanteNaoChave = fd.determinant.some((d) => !tabela.pk.includes(d))
      if (!determinanteNaoChave) continue
      if (fd.determinant.some((d) => !naoChaves.includes(d) && !tabela.pk.includes(d))) continue
      if (!dependenciaVale(linhas, fd.determinant, fd.dependent)) continue

      achados.push({
        tabela: tabela.nome,
        coluna: fd.dependent,
        dependencia: descreverDependencia(dataset, fd),
        mensagem: `A coluna ${fd.dependent} depende de ${fd.determinant.join(', ')}, que não é chave. Isso é uma dependência transitiva.`,
        exemplo: exemploDependencia(linhas, fd.determinant, fd.dependent),
      })
    }
  }

  for (const a of achados) {
    problemas.push(`Dependência transitiva em ${a.tabela}: ${a.mensagem}`)
  }

  return { ok: problemas.length === 0, problemas, achados }
}

export function validarFks(layout: Layout): ResultadoEtapa {
  const problemas: string[] = []
  const porNome = new Map(layout.tabelas.map((t) => [t.nome, t]))
  const relacao = layout.tabelas.flatMap((t) => t.colunas)

  for (const tabela of layout.tabelas) {
    for (const fk of tabela.fks) {
      const destino = porNome.get(fk.tabela)
      if (!destino) {
        problemas.push(`${tabela.nome}.${fk.coluna} aponta para uma tabela que não existe (${fk.tabela}).`)
        continue
      }
      if (!destino.pk.includes(fk.colunaRef)) {
        problemas.push(`${tabela.nome}.${fk.coluna} deve referenciar uma chave primária de ${fk.tabela}.`)
      }
    }
  }

  if (layout.tabelas.length > 1 && relacao.length > 0) {
    const semLigacao = layout.tabelas.filter((t) => t.fks.length === 0 && !layout.tabelas.some((o) => o.fks.some((f) => f.tabela === t.nome)))
    if (semLigacao.length > 1) {
      problemas.push('Há tabelas isoladas: defina as chaves estrangeiras para ligar o modelo.')
    }
  }

  return { ok: problemas.length === 0, problemas, achados: [] }
}

export function validarJuncao(dataset: Dataset, layout: Layout): ResultadoEtapa {
  const problemas: string[] = []
  if (layout.tabelas.length === 0) {
    return { ok: false, problemas: ['Crie pelo menos uma tabela.'], achados: [] }
  }
  if (layout.naPlanilha.length > 0) {
    return { ok: false, problemas: ['Todas as colunas precisam estar em alguma tabela.'], achados: [] }
  }

  const relacao = linhasDaRelacao(dataset, layout.desempilhado)
  const porNome = new Map(layout.tabelas.map((t) => [t.nome, t]))
  const linhasPorTabela = new Map<string, Linha[]>()
  for (const tabela of layout.tabelas) {
    linhasPorTabela.set(tabela.nome, linhasDaTabela(tabela, relacao))
  }

  let resultado = [...(linhasPorTabela.get(layout.tabelas[0].nome) ?? [])]
  const juntadas = new Set([layout.tabelas[0].nome])

  const juntar = (esquerda: Linha[], direita: Linha[], chaveEsq: string, chaveDir: string) => {
    const indice = new Map<string, Linha[]>()
    for (const linha of direita) {
      const chave = String(linha[chaveDir] ?? '')
      const lista = indice.get(chave) ?? []
      lista.push(linha)
      indice.set(chave, lista)
    }
    const saida: Linha[] = []
    for (const linha of esquerda) {
      const chave = String(linha[chaveEsq] ?? '')
      for (const outra of indice.get(chave) ?? []) {
        saida.push({ ...linha, ...outra })
        if (saida.length > 20000) return saida
      }
    }
    return saida
  }

  while (juntadas.size < layout.tabelas.length) {
    let avancou = false
    for (const tabela of layout.tabelas) {
      if (juntadas.has(tabela.nome)) continue
      // Direção 1: a tabela nova referencia uma tabela já juntada.
      const referencia = tabela.fks.find(
        (fk) => juntadas.has(fk.tabela) && porNome.get(fk.tabela)?.pk.includes(fk.colunaRef),
      )
      if (referencia) {
        resultado = juntar(resultado, linhasPorTabela.get(tabela.nome) ?? [], referencia.coluna, referencia.colunaRef)
        juntadas.add(tabela.nome)
        avancou = true
        continue
      }
      // Direção 2: uma tabela já juntada referencia a tabela nova.
      const origem = [...juntadas]
        .map((n) => porNome.get(n))
        .filter((t): t is TabelaLayout => Boolean(t))
        .find(
          (t) =>
            t.fks.some(
              (fk) => fk.tabela === tabela.nome && tabela.pk.includes(fk.colunaRef),
            ),
        )
      if (origem) {
        const fk = origem.fks.find((f) => f.tabela === tabela.nome)!
        resultado = juntar(resultado, linhasPorTabela.get(tabela.nome) ?? [], fk.coluna, fk.colunaRef)
        juntadas.add(tabela.nome)
        avancou = true
      }
    }
    if (!avancou) {
      return {
        ok: false,
        problemas: ['O modelo tem tabelas sem ligação por chave estrangeira. A junção não pode ser refeita.'],
        achados: [],
      }
    }
  }

  const colunas = colunasDaRelacao(dataset, layout.desempilhado).map((c) => c.id)
  const chaveLinha = (linha: Linha) => colunas.map((c) => (linha[c] ?? '').trim()).join('§')
  const esperado = relacao.map(chaveLinha).sort()
  const obtido = resultado.map(chaveLinha).sort()

  if (esperado.length !== obtido.length) {
    problemas.push(
      `A junção devolveu ${obtido.length} linha(s), mas a planilha tem ${esperado.length}. A decomposição está perdendo ou duplicando registros.`,
    )
  } else if (esperado.some((l, i) => l !== obtido[i])) {
    problemas.push('A junção devolveu registros diferentes da planilha original: a decomposição não preserva a informação.')
  }

  return { ok: problemas.length === 0, problemas, achados: [] }
}

export function validarLayout(dataset: Dataset, layout: Layout): ResultadoValidacao {
  const etapa1 = validar1fn(dataset, layout)
  const etapa2 = validar2fn(dataset, layout)
  const etapa3 = validar3fn(dataset, layout)
  const fks = validarFks(layout)
  const juncao = validarJuncao(dataset, layout)

  let pontos = 0
  if (etapa1.ok) pontos += 30
  if (etapa2.ok) pontos += 35
  if (etapa3.ok) pontos += 35
  if (etapa1.ok && etapa2.ok && etapa3.ok && fks.ok && juncao.ok) pontos = Math.min(100, pontos + 10)

  const tudoOk = etapa1.ok && etapa2.ok && etapa3.ok && fks.ok && juncao.ok
  return { etapa1, etapa2, etapa3, fks, juncao, tudoOk, pontos }
}

/** DDL do modelo do aluno (ou do gabarito, quando concluído). */
export function gerarDdl(tabelas: TabelaLayout[]): string {
  return tabelas
    .map((t) => {
      const colunas = t.colunas.map((c) => {
        if (t.pk.includes(c)) return `  ${c} TEXT PRIMARY KEY`
        return `  ${c} TEXT`
      })
      return `CREATE TABLE ${t.nome} (\n${colunas.join(',\n')}\n);`
    })
    .join('\n\n')
}
