import { describe, expect, it } from 'vitest'
import { DATASETS, type Dataset } from '../src/data/normalizacao'
import {
  validarLayout,
  type Layout,
  type TabelaLayout,
} from '../src/engine/normalizacao'

function layoutDoGabarito(dataset: Dataset): Layout {
  const tabelas: TabelaLayout[] = dataset.gabarito.map((t, i) => ({
    id: `t${i}`,
    nome: t.nome,
    colunas: t.colunas,
    pk: t.pk,
    fks: t.fks,
  }))
  return {
    tabelas,
    naPlanilha: [],
    desempilhado: true,
  }
}

describe('normalização — gabaritos', () => {
  for (const dataset of DATASETS) {
    it(`${dataset.id}: o gabarito passa em todas as etapas`, () => {
      const resultado = validarLayout(dataset, layoutDoGabarito(dataset))
      const mensagens = [
        ...resultado.etapa1.problemas,
        ...resultado.etapa2.problemas,
        ...resultado.etapa3.problemas,
        ...resultado.fks.problemas,
        ...resultado.juncao.problemas,
      ]
      expect(mensagens).toEqual([])
      expect(resultado.tudoOk).toBe(true)
      expect(resultado.pontos).toBe(100)
    })
  }
})

describe('normalização — erros clássicos', () => {
  const almoxarifado = DATASETS.find((d) => d.id === 'almoxarifado')!

  it('detecta dependência parcial quando a categoria fica na tabela de movimentações', () => {
    const layout: Layout = {
      desempilhado: true,
      naPlanilha: [],
      tabelas: [
        {
          id: 'a',
          nome: 'movimentacoes',
          colunas: ['cod_mov', 'produto', 'categoria', 'qtd'],
          pk: ['cod_mov', 'produto'],
          fks: [],
        },
      ],
    }
    const resultado = validarLayout(almoxarifado, layout)
    expect(resultado.etapa2.ok).toBe(false)
    expect(resultado.etapa2.problemas.join(' ')).toContain('categoria')
  })

  it('detecta dependência transitiva quando o centro de custo fica com o funcionário', () => {
    const layout: Layout = {
      desempilhado: true,
      naPlanilha: [],
      tabelas: [
        {
          id: 'a',
          nome: 'funcionarios',
          colunas: ['funcionario', 'email', 'setor', 'centro_custo'],
          pk: ['funcionario'],
          fks: [],
        },
      ],
    }
    const resultado = validarLayout(almoxarifado, layout)
    expect(resultado.etapa3.ok).toBe(false)
    expect(resultado.etapa3.problemas.join(' ')).toContain('centro_custo')
  })

  it('recusa um modelo em que a chave não identifica uma única linha', () => {
    const layout: Layout = {
      desempilhado: true,
      naPlanilha: [],
      tabelas: [
        {
          id: 'a',
          nome: 'tudo',
          colunas: ['cod_mov', 'produto', 'qtd'],
          pk: ['cod_mov'],
          fks: [],
        },
      ],
    }
    const resultado = validarLayout(almoxarifado, layout)
    expect(resultado.etapa1.ok).toBe(false)
  })

  it('recusa decomposição com junção que perde linhas', () => {
    const layout: Layout = {
      desempilhado: true,
      naPlanilha: [],
      tabelas: [
        {
          id: 'a',
          nome: 'movimentos',
          colunas: ['cod_mov', 'data', 'funcionario', 'produto', 'qtd'],
          pk: ['cod_mov'],
          fks: [],
        },
        {
          id: 'b',
          nome: 'produtos',
          colunas: ['produto', 'categoria', 'preco', 'fornecedor'],
          pk: ['produto'],
          fks: [],
        },
      ],
    }
    const resultado = validarLayout(almoxarifado, layout)
    expect(resultado.juncao.ok).toBe(false)
  })
})
