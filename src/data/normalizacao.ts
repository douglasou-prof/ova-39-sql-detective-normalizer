export type Coluna = { id: string; nome: string; tipo: 'texto' | 'numero' }
export type Linha = Record<string, string>

export type TabelaGabarito = {
  nome: string
  colunas: string[]
  pk: string[]
  fks: { coluna: string; tabela: string; colunaRef: string }[]
}

export type Dataset = {
  id: string
  titulo: string
  origem: string
  descricao: string
  colunas: Coluna[]
  linhas: Linha[]
  /** Colunas que formam um grupo repetitivo (produto1/produto2...) e precisam virar linhas. */
  grupoRepetido?: {
    colunas: string[]
    rotulo: string
    explicacao: string
  }
  /** Relação já em 1FN (após desempilhar). */
  colunas1fn: Coluna[]
  linhas1fn: Linha[]
  gabarito: TabelaGabarito[]
  dicas: [string, string, string]
}

function colunasDe(nomes: string[], numericas: string[] = []): Coluna[] {
  return nomes.map((nome) => ({ id: nome, nome, tipo: numericas.includes(nome) ? 'numero' : 'texto' }))
}

function criarLinhas(colunas: string[], matriz: string[][]): Linha[] {
  return matriz.map((valores) => Object.fromEntries(colunas.map((c, i) => [c, valores[i] ?? ''])))
}

// ---------------------------------------------------------------------------
// Dataset A — planilha do almoxarifado, com dois produtos por linha
// ---------------------------------------------------------------------------
const A_COLUNAS = [
  'cod_mov',
  'data',
  'funcionario',
  'email',
  'setor',
  'centro_custo',
  'produto1',
  'categoria1',
  'preco1',
  'fornecedor1',
  'qtd1',
  'produto2',
  'categoria2',
  'preco2',
  'fornecedor2',
  'qtd2',
]

const A_MATRIZ = [
  ['M-001', '02/05', 'Ana Lima', 'ana.lima@ifpr.edu.br', 'Almoxarifado', 'CC-01', 'Teclado', 'Periféricos', '89.90', 'TechSul', '2', 'Mouse', 'Periféricos', '39.90', 'TechSul', '3'],
  ['M-002', '03/05', 'Ana Lima', 'ana.lima@ifpr.edu.br', 'Almoxarifado', 'CC-01', 'Monitor', 'Monitores', '749.00', 'Visão', '1', '', '', '', '', ''],
  ['M-003', '05/05', 'Rafael Nunes', 'rafael.nunes@ifpr.edu.br', 'TI', 'CC-02', 'Teclado', 'Periféricos', '89.90', 'TechSul', '4', 'Cabo', 'Rede', '12.50', 'Conecta', '6'],
  ['M-004', '07/05', 'Bianca Reis', 'bianca.reis@ifpr.edu.br', 'TI', 'CC-02', 'Mouse', 'Periféricos', '39.90', 'TechSul', '5', '', '', '', '', ''],
  ['M-005', '08/05', 'Rafael Nunes', 'rafael.nunes@ifpr.edu.br', 'TI', 'CC-02', 'Monitor', 'Monitores', '749.00', 'Visão', '2', 'Headset', 'Periféricos', '149.00', 'TechSul', '1'],
  ['M-006', '09/05', 'Ana Lima', 'ana.lima@ifpr.edu.br', 'Almoxarifado', 'CC-01', 'Cabo', 'Rede', '12.50', 'Conecta', '10', '', '', '', '', ''],
  ['M-007', '10/05', 'Bianca Reis', 'bianca.reis@ifpr.edu.br', 'TI', 'CC-02', 'Teclado', 'Periféricos', '89.90', 'TechSul', '3', 'Mouse', 'Periféricos', '39.90', 'TechSul', '2'],
  ['M-008', '11/05', 'Rafael Nunes', 'rafael.nunes@ifpr.edu.br', 'TI', 'CC-02', 'SSD', 'Armazenamento', '310.00', 'Armazém', '1', 'Memória', 'Armazenamento', '189.00', 'Armazém', '2'],
  ['M-009', '12/05', 'Helena Souza', 'helena.souza@ifpr.edu.br', 'Biblioteca', 'CC-05', 'Mouse', 'Periféricos', '39.90', 'TechSul', '2', '', '', '', '', ''],
  ['M-010', '13/05', 'Ana Lima', 'ana.lima@ifpr.edu.br', 'Almoxarifado', 'CC-01', 'Monitor', 'Monitores', '749.00', 'Visão', '1', 'Headset', 'Periféricos', '149.00', 'TechSul', '2'],
]

const A_COLUNAS_1FN = [
  'cod_mov',
  'data',
  'funcionario',
  'email',
  'setor',
  'centro_custo',
  'produto',
  'categoria',
  'preco',
  'fornecedor',
  'qtd',
]

function desempilharA(linhas: Linha[]): Linha[] {
  const saida: Linha[] = []
  for (const linha of linhas) {
    const base = {
      cod_mov: linha.cod_mov,
      data: linha.data,
      funcionario: linha.funcionario,
      email: linha.email,
      setor: linha.setor,
      centro_custo: linha.centro_custo,
    }
    for (const sufixo of ['1', '2'] as const) {
      const produto = linha[`produto${sufixo}`]
      if (!produto) continue
      saida.push({
        ...base,
        produto,
        categoria: linha[`categoria${sufixo}`],
        preco: linha[`preco${sufixo}`],
        fornecedor: linha[`fornecedor${sufixo}`],
        qtd: linha[`qtd${sufixo}`],
      })
    }
  }
  return saida
}

// ---------------------------------------------------------------------------
// Dataset B — matrículas da escola (sem grupo repetitivo)
// ---------------------------------------------------------------------------
const B_COLUNAS = ['aluno', 'turno', 'disciplina', 'nota', 'professor', 'sala']

const B_MATRIZ = [
  ['Bruno Castro', 'Manhã', 'Banco de Dados', '8.5', 'Douglas Sousa', 'Lab 3'],
  ['Bruno Castro', 'Manhã', 'Redes', '7.0', 'Marina Alves', 'Lab 3'],
  ['Camila Dias', 'Manhã', 'Banco de Dados', '9.0', 'Douglas Sousa', 'Lab 3'],
  ['Camila Dias', 'Manhã', 'Redes', '8.0', 'Marina Alves', 'Lab 3'],
  ['Diego Farias', 'Tarde', 'Banco de Dados', '6.5', 'Douglas Sousa', 'Lab 1'],
  ['Diego Farias', 'Tarde', 'Redes', '7.5', 'Marina Alves', 'Lab 1'],
  ['Elisa Prado', 'Tarde', 'Banco de Dados', '10.0', 'Douglas Sousa', 'Lab 1'],
  ['Elisa Prado', 'Tarde', 'Programação', '9.5', 'Paulo Menezes', 'Lab 1'],
]

// ---------------------------------------------------------------------------
// Dataset C — consultas da clínica, com dois procedimentos por linha
// ---------------------------------------------------------------------------
const C_COLUNAS = [
  'consulta',
  'data',
  'paciente',
  'convenio',
  'medico',
  'especialidade',
  'procedimento1',
  'valor1',
  'procedimento2',
  'valor2',
]

const C_MATRIZ = [
  ['C-001', '02/05', 'João Silva', 'Unimed', 'Dra. Helena', 'Cardiologia', 'Consulta', '250.00', 'Eletrocardiograma', '180.00'],
  ['C-002', '03/05', 'Maria Souza', 'Bradesco', 'Dr. Marcos', 'Ortopedia', 'Consulta', '280.00', 'Raio-X', '120.00'],
  ['C-003', '05/05', 'João Silva', 'Unimed', 'Dra. Helena', 'Cardiologia', 'Retorno', '150.00', '', ''],
  ['C-004', '07/05', 'Pedro Alves', 'SulAmérica', 'Dra. Helena', 'Cardiologia', 'Consulta', '250.00', 'Ecocardiograma', '320.00'],
  ['C-005', '08/05', 'Maria Souza', 'Bradesco', 'Dr. Marcos', 'Ortopedia', 'Fisioterapia', '200.00', '', ''],
  ['C-006', '09/05', 'Ana Paula', 'Unimed', 'Dr. Marcos', 'Ortopedia', 'Consulta', '280.00', 'Raio-X', '120.00'],
  ['C-007', '10/05', 'João Silva', 'Unimed', 'Dra. Helena', 'Cardiologia', 'Consulta', '250.00', '', ''],
  ['C-008', '11/05', 'Pedro Alves', 'SulAmérica', 'Dra. Helena', 'Cardiologia', 'Retorno', '150.00', 'Eletrocardiograma', '180.00'],
]

const C_COLUNAS_1FN = ['consulta', 'data', 'paciente', 'convenio', 'medico', 'especialidade', 'procedimento', 'valor']

function desempilharC(linhas: Linha[]): Linha[] {
  const saida: Linha[] = []
  for (const linha of linhas) {
    for (const sufixo of ['1', '2'] as const) {
      const procedimento = linha[`procedimento${sufixo}`]
      if (!procedimento) continue
      saida.push({
        consulta: linha.consulta,
        data: linha.data,
        paciente: linha.paciente,
        convenio: linha.convenio,
        medico: linha.medico,
        especialidade: linha.especialidade,
        procedimento,
        valor: linha[`valor${sufixo}`],
      })
    }
  }
  return saida
}

const linhasA = criarLinhas(A_COLUNAS, A_MATRIZ)
const linhasB = criarLinhas(B_COLUNAS, B_MATRIZ)
const linhasC = criarLinhas(C_COLUNAS, C_MATRIZ)

export const DATASETS: Dataset[] = [
  {
    id: 'almoxarifado',
    titulo: 'Controle do almoxarifado',
    origem: 'planilha_almoxarifado.xlsx',
    descricao:
      'A planilha que o estagiário deixou: cada linha registra até dois produtos, e os dados do funcionário e do produto se repetem em todas as movimentações.',
    colunas: colunasDe(A_COLUNAS, ['preco1', 'preco2', 'qtd1', 'qtd2']),
    linhas: linhasA,
    grupoRepetido: {
      colunas: ['produto1', 'categoria1', 'preco1', 'fornecedor1', 'qtd1', 'produto2', 'categoria2', 'preco2', 'fornecedor2', 'qtd2'],
      rotulo: 'produto1…produto2',
      explicacao:
        'As colunas com final 1 e 2 são um grupo repetitivo: a mesma informação (produto, categoria, preço, fornecedor, quantidade) aparece duas vezes na mesma linha. Em 1FN, cada produto vira uma linha própria.',
    },
    colunas1fn: colunasDe(A_COLUNAS_1FN, ['preco', 'qtd']),
    linhas1fn: desempilharA(linhasA),
    gabarito: [
      { nome: 'setores', colunas: ['setor', 'centro_custo'], pk: ['setor'], fks: [] },
      { nome: 'funcionarios', colunas: ['funcionario', 'email', 'setor'], pk: ['funcionario'], fks: [{ coluna: 'setor', tabela: 'setores', colunaRef: 'setor' }] },
      { nome: 'movimentos', colunas: ['cod_mov', 'data', 'funcionario'], pk: ['cod_mov'], fks: [{ coluna: 'funcionario', tabela: 'funcionarios', colunaRef: 'funcionario' }] },
      { nome: 'fornecedores', colunas: ['fornecedor'], pk: ['fornecedor'], fks: [] },
      { nome: 'produtos', colunas: ['produto', 'categoria', 'preco', 'fornecedor'], pk: ['produto'], fks: [{ coluna: 'fornecedor', tabela: 'fornecedores', colunaRef: 'fornecedor' }] },
      { nome: 'movimentacoes', colunas: ['cod_mov', 'produto', 'qtd'], pk: ['cod_mov', 'produto'], fks: [{ coluna: 'cod_mov', tabela: 'movimentos', colunaRef: 'cod_mov' }, { coluna: 'produto', tabela: 'produtos', colunaRef: 'produto' }] },
    ],
    dicas: [
      'Comece desempilhando: enquanto produto1 e produto2 existirem, a tabela não está em 1FN.',
      'Pergunte a cada coluna: de quem ela depende? O e-mail depende do funcionário, não da movimentação.',
      'O centro de custo depende do setor, não do funcionário. Coloque cada atributo na tabela da sua chave.',
    ],
  },
  {
    id: 'matriculas',
    titulo: 'Matrículas da escola',
    origem: 'matriculas_2026.csv',
    descricao:
      'Uma linha por matrícula. O nome do aluno, o turno, a sala e o professor se repetem a cada disciplina cursada.',
    colunas: colunasDe(B_COLUNAS, ['nota']),
    linhas: linhasB,
    colunas1fn: colunasDe(B_COLUNAS, ['nota']),
    linhas1fn: linhasB,
    gabarito: [
      { nome: 'turnos', colunas: ['turno', 'sala'], pk: ['turno'], fks: [] },
      { nome: 'alunos', colunas: ['aluno', 'turno'], pk: ['aluno'], fks: [{ coluna: 'turno', tabela: 'turnos', colunaRef: 'turno' }] },
      { nome: 'disciplinas', colunas: ['disciplina', 'professor'], pk: ['disciplina'], fks: [] },
      { nome: 'matriculas', colunas: ['aluno', 'disciplina', 'nota'], pk: ['aluno', 'disciplina'], fks: [{ coluna: 'aluno', tabela: 'alunos', colunaRef: 'aluno' }, { coluna: 'disciplina', tabela: 'disciplinas', colunaRef: 'disciplina' }] },
    ],
    dicas: [
      'A chave de uma matrícula é composta: um aluno pode cursar várias disciplinas.',
      'Turno e sala andam juntos — quem depende de quem?',
      'O professor é atributo da disciplina, não do aluno.',
    ],
  },
  {
    id: 'clinica',
    titulo: 'Consultas da clínica',
    origem: 'atendimentos_clinica.xlsx',
    descricao:
      'Cada linha traz até dois procedimentos por consulta, com o convênio e o médico repetidos em todos os atendimentos.',
    colunas: colunasDe(C_COLUNAS, ['valor1', 'valor2']),
    linhas: linhasC,
    grupoRepetido: {
      colunas: ['procedimento1', 'valor1', 'procedimento2', 'valor2'],
      rotulo: 'procedimento1…procedimento2',
      explicacao:
        'Dois procedimentos na mesma linha formam um grupo repetitivo. Em 1FN, cada procedimento vira uma linha da tabela de procedimentos.',
    },
    colunas1fn: colunasDe(C_COLUNAS_1FN, ['valor']),
    linhas1fn: desempilharC(linhasC),
    gabarito: [
      { nome: 'medicos', colunas: ['medico', 'especialidade'], pk: ['medico'], fks: [] },
      { nome: 'consultas', colunas: ['consulta', 'data', 'paciente', 'convenio', 'medico'], pk: ['consulta'], fks: [{ coluna: 'medico', tabela: 'medicos', colunaRef: 'medico' }] },
      { nome: 'procedimentos', colunas: ['consulta', 'procedimento', 'valor'], pk: ['consulta', 'procedimento'], fks: [{ coluna: 'consulta', tabela: 'consultas', colunaRef: 'consulta' }] },
    ],
    dicas: [
      'Cada procedimento é uma linha da tabela de procedimentos, não uma coluna.',
      'A especialidade pertence ao médico; repeti-la em cada consulta é redundância.',
      'O valor depende do procedimento dentro da consulta: a chave é composta.',
    ],
  },
]

export const DATASET_POR_ID = Object.fromEntries(DATASETS.map((d) => [d.id, d]))
