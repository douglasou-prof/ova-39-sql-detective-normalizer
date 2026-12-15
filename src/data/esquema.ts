// Banco do almoxarifado: esquema, dados fixos e metadados.
// Os dados são determinísticos para que gabaritos, contagens e pontuação sejam estáveis.

export const SCHEMA_SQL = `
CREATE TABLE setores (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  centro_custo TEXT NOT NULL
);

CREATE TABLE funcionarios (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  cargo TEXT NOT NULL,
  email TEXT NOT NULL,
  login TEXT NOT NULL UNIQUE,
  setor_id INTEGER NOT NULL REFERENCES setores(id),
  admissao TEXT NOT NULL
);

CREATE TABLE fornecedores (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  cnpj TEXT NOT NULL
);

CREATE TABLE produtos (
  id INTEGER PRIMARY KEY,
  codigo TEXT NOT NULL,
  nome TEXT NOT NULL,
  categoria TEXT NOT NULL,
  preco_unitario REAL NOT NULL,
  estoque_minimo INTEGER NOT NULL,
  fornecedor_id INTEGER NOT NULL REFERENCES fornecedores(id)
);

CREATE TABLE movimentacoes (
  id INTEGER PRIMARY KEY,
  produto_id INTEGER NOT NULL REFERENCES produtos(id),
  funcionario_id INTEGER NOT NULL REFERENCES funcionarios(id),
  tipo TEXT NOT NULL,
  quantidade INTEGER NOT NULL,
  data_hora TEXT NOT NULL,
  observacao TEXT
);

CREATE TABLE auditoria (
  id INTEGER PRIMARY KEY,
  movimentacao_id INTEGER NOT NULL REFERENCES movimentacoes(id),
  acao TEXT NOT NULL,
  usuario_bd TEXT NOT NULL,
  data_hora TEXT NOT NULL,
  ip TEXT NOT NULL,
  valor_anterior TEXT
);

CREATE INDEX idx_mov_data ON movimentacoes(data_hora);
CREATE INDEX idx_mov_produto ON movimentacoes(produto_id);
CREATE INDEX idx_aud_data ON auditoria(data_hora);
`

type Setor = [number, string, string]
type Funcionario = [number, string, string, string, string, number, string]
type Fornecedor = [number, string, string]
type Produto = [number, string, string, string, number, number, number]
type Mov = [number, number, number, 'ENTRADA' | 'SAIDA', number, string, string | null]
type Audit = [number, number, string, string, string, string, string | null]

const SETORES: Setor[] = [
  [1, 'Almoxarifado', 'CC-01'],
  [2, 'Tecnologia da Informação', 'CC-02'],
  [3, 'Administração', 'CC-03'],
  [4, 'Laboratórios', 'CC-04'],
  [5, 'Biblioteca', 'CC-05'],
]

const FUNCIONARIOS: Funcionario[] = [
  [1, 'Ana Lima', 'Almoxarife', 'ana.lima@ifpr.edu.br', 'alima', 1, '2019-03-11'],
  [2, 'Rafael Nunes', 'Técnico de TI', 'rafael.nunes@ifpr.edu.br', 'rnunes', 2, '2020-02-17'],
  [3, 'Bianca Reis', 'Técnica de TI', 'bianca.reis@ifpr.edu.br', 'breis', 2, '2021-08-02'],
  [4, 'Carlos Mota', 'Assistente administrativo', 'carlos.mota@ifpr.edu.br', 'cmota', 3, '2018-05-21'],
  [5, 'Daniela Rocha', 'Almoxarife', 'daniela.rocha@ifpr.edu.br', 'dani.rocha', 1, '2022-04-04'],
  [6, 'Eduardo Pires', 'Professor', 'eduardo.pires@ifpr.edu.br', 'epires', 4, '2017-09-13'],
  [7, 'Fernanda Alves', 'Coordenadora', 'fernanda.alves@ifpr.edu.br', 'f.alves', 3, '2016-02-01'],
  [8, 'Gustavo Teixeira', 'Técnico de laboratório', 'gustavo.teixeira@ifpr.edu.br', 'gteixeira', 4, '2023-03-06'],
  [9, 'Helena Souza', 'Bibliotecária', 'helena.souza@ifpr.edu.br', 'hsouza', 5, '2020-10-19'],
]

const FORNECEDORES: Fornecedor[] = [
  [1, 'TechSul Distribuidora', '11.222.333/0001-44'],
  [2, 'Visão Monitores', '22.333.444/0001-55'],
  [3, 'Conecta Cabos', '33.444.555/0001-66'],
  [4, 'Armazém Digital', '44.555.666/0001-77'],
]

const PRODUTOS: Produto[] = [
  [1, 'TEC-001', 'Teclado ABNT2', 'Periféricos', 89.9, 5, 1],
  [2, 'MOU-002', 'Mouse óptico', 'Periféricos', 39.9, 8, 1],
  [3, 'MON-003', 'Monitor 24 polegadas', 'Monitores', 749, 3, 2],
  [4, 'CAB-004', 'Cabo de rede Cat6', 'Rede', 12.5, 20, 3],
  [5, 'SSD-005', 'SSD 480 GB', 'Armazenamento', 310, 4, 4],
  [6, 'MEM-006', 'Memória DDR4 8 GB', 'Armazenamento', 189, 6, 4],
  [7, 'HEA-007', 'Headset USB', 'Periféricos', 149, 4, 1],
  [8, 'PRO-008', 'Projetor Full HD', 'Monitores', 2150, 1, 2],
  [9, 'SWI-009', 'Switch 24 portas', 'Rede', 890, 1, 3],
  [10, 'NOB-010', 'Nobreak 600 VA', 'Energia', 420, 2, 4],
  [11, 'WEB-011', 'Webcam Full HD', 'Periféricos', 279, 3, 1],
  [12, 'IMP-012', 'Impressora laser', 'Impressão', 1290, 1, 2],
]

// Movimentações de maio/2026. As linhas 40 a 42 são o "caso das 22h".
const MOVIMENTACOES: Mov[] = [
  [1, 1, 1, 'ENTRADA', 20, '2026-05-02T09:10:00', 'Compra mensal'],
  [2, 2, 1, 'ENTRADA', 25, '2026-05-02T09:12:00', 'Compra mensal'],
  [3, 4, 3, 'ENTRADA', 100, '2026-05-03T10:00:00', 'Reposição de cabos'],
  [4, 5, 1, 'ENTRADA', 12, '2026-05-03T11:20:00', 'Compra mensal'],
  [5, 6, 1, 'ENTRADA', 16, '2026-05-04T08:40:00', 'Compra mensal'],
  [6, 1, 2, 'SAIDA', 4, '2026-05-04T14:10:00', 'Montagem do laboratório 2'],
  [7, 2, 3, 'SAIDA', 6, '2026-05-04T15:05:00', 'Montagem do laboratório 2'],
  [8, 1, 1, 'SAIDA', 2, '2026-05-05T09:30:00', 'Setor administrativo'],
  [9, 3, 6, 'SAIDA', 1, '2026-05-05T10:15:00', 'Sala dos professores'],
  [10, 5, 2, 'SAIDA', 2, '2026-05-05T16:40:00', 'Upgrade dos computadores'],
  [11, 7, 4, 'SAIDA', 2, '2026-05-06T08:50:00', 'Atendimento ao público'],
  [12, 6, 5, 'SAIDA', 5, '2026-05-06T13:20:00', 'Upgrade dos computadores'],
  [13, 7, 3, 'SAIDA', 1, '2026-05-06T15:10:00', 'Reunião de coordenação'],
  [14, 4, 1, 'SAIDA', 20, '2026-05-07T09:05:00', 'Cabeamento do bloco B'],
  [15, 6, 8, 'SAIDA', 2, '2026-05-07T11:45:00', 'Laboratório de redes'],
  [16, 5, 2, 'SAIDA', 1, '2026-05-07T14:30:00', 'Servidor de arquivos'],
  [17, 2, 7, 'SAIDA', 3, '2026-05-08T08:20:00', 'Secretaria acadêmica'],
  [18, 9, 1, 'SAIDA', 4, '2026-05-08T10:40:00', 'Sala de aula 4'],
  [19, 2, 4, 'SAIDA', 5, '2026-05-08T15:55:00', 'Secretaria acadêmica'],
  [20, 10, 3, 'SAIDA', 2, '2026-05-09T09:15:00', 'Sala de aula 1'],
  [21, 11, 2, 'SAIDA', 2, '2026-05-09T11:30:00', 'Gravação de aulas'],
  [22, 7, 7, 'SAIDA', 1, '2026-05-09T14:05:00', 'Reunião pedagógica'],
  [23, 3, 3, 'SAIDA', 1, '2026-05-10T08:35:00', 'Laboratório 3'],
  [24, 1, 2, 'SAIDA', 3, '2026-05-10T10:50:00', 'Manutenção preventiva'],
  [25, 5, 8, 'SAIDA', 3, '2026-05-10T16:20:00', 'Laboratório de informática'],
  [26, 12, 5, 'SAIDA', 1, '2026-05-11T09:00:00', 'Impressão de documentos'],
  [27, 4, 4, 'SAIDA', 15, '2026-05-11T10:25:00', 'Cabeamento do bloco A'],
  [28, 2, 3, 'SAIDA', 2, '2026-05-11T15:40:00', 'Sala de aula 2'],
  [29, 6, 6, 'SAIDA', 3, '2026-05-12T09:10:00', 'Laboratório de hardware'],
  [30, 5, 1, 'SAIDA', 2, '2026-05-12T10:30:00', 'Servidor de banco de dados'],
  [31, 8, 7, 'SAIDA', 1, '2026-05-12T14:20:00', 'Auditório'],
  [32, 3, 2, 'SAIDA', 1, '2026-05-12T16:05:00', 'Laboratório 3'],
  [33, 2, 1, 'SAIDA', 4, '2026-05-12T18:40:00', 'Reposição interna'],
  [34, 9, 8, 'SAIDA', 1, '2026-05-12T19:05:00', 'Rack do bloco B'],
  [35, 1, 3, 'ENTRADA', 10, '2026-05-13T08:30:00', 'Devolução de setor'],
  [36, 7, 4, 'SAIDA', 2, '2026-05-13T10:10:00', 'Atendimento ao público'],
  [37, 10, 2, 'SAIDA', 1, '2026-05-13T15:25:00', 'Sala de aula 1'],
  [38, 4, 5, 'SAIDA', 10, '2026-05-14T09:40:00', 'Cabeamento do bloco C'],
  [39, 6, 3, 'SAIDA', 2, '2026-05-14T14:55:00', 'Laboratório de hardware'],
  [40, 7, 2, 'SAIDA', 1, '2026-05-12T22:14:00', 'Ajuste após o expediente'],
  [41, 3, 2, 'SAIDA', 1, '2026-05-12T22:37:00', 'Ajuste após o expediente'],
  [42, 11, 3, 'SAIDA', 2, '2026-05-12T23:02:00', 'Retirada não agendada'],
  [43, 1, 1, 'SAIDA', 2, '2026-05-15T09:05:00', 'Manutenção preventiva'],
  [44, 5, 8, 'SAIDA', 1, '2026-05-15T11:35:00', 'Laboratório de informática'],
  [45, 8, 6, 'SAIDA', 1, '2026-05-15T16:15:00', 'Auditório'],
  [46, 2, 4, 'SAIDA', 3, '2026-05-16T08:45:00', 'Secretaria acadêmica'],
  [47, 3, 7, 'SAIDA', 1, '2026-05-16T10:20:00', 'Sala de aula 3'],
  [48, 12, 1, 'ENTRADA', 2, '2026-05-16T14:00:00', 'Compra emergencial'],
  [49, 3, 1, 'ENTRADA', 12, '2026-05-14T08:10:00', 'Reposição de monitores'],
  [50, 9, 1, 'ENTRADA', 8, '2026-05-14T08:20:00', 'Reposição de switches'],
  [51, 11, 1, 'ENTRADA', 8, '2026-05-14T08:30:00', 'Reposição de webcams'],
  [52, 10, 1, 'ENTRADA', 5, '2026-05-15T08:10:00', 'Reposição de nobreaks'],
  [53, 8, 1, 'ENTRADA', 3, '2026-05-15T08:20:00', 'Reposição de projetores'],
  [54, 4, 9, 'SAIDA', 4, '2026-05-13T09:30:00', 'Cabeamento da biblioteca'],
  [55, 2, 9, 'SAIDA', 2, '2026-05-13T10:15:00', 'Balcão de atendimento'],
]

const AUDITORIA: Audit[] = [
  [1, 3, 'INSERT', 'alima', '2026-05-03T10:02:00', '10.0.1.12', null],
  [2, 7, 'UPDATE', 'rnunes', '2026-05-04T14:22:00', '10.0.2.14', 'quantidade: 5 -> 6'],
  [3, 12, 'UPDATE', 'dani.rocha', '2026-05-06T13:31:00', '10.0.1.18', 'observacao alterada'],
  [4, 18, 'DELETE', 'cmota', '2026-05-08T10:47:00', '10.0.3.7', 'registro removido'],
  [5, 21, 'INSERT', 'breis', '2026-05-09T11:35:00', '10.0.2.31', null],
  [6, 26, 'UPDATE', 'gteixeira', '2026-05-11T09:12:00', '10.0.4.9', 'quantidade: 2 -> 1'],
  [7, 29, 'INSERT', 'cmota', '2026-05-12T09:15:00', '10.0.3.7', null],
  [8, 33, 'UPDATE', 'alima', '2026-05-12T18:48:00', '10.0.1.12', 'tipo: ENTRADA -> SAIDA'],
  [9, 34, 'INSERT', 'f.alves', '2026-05-12T19:05:00', '10.0.3.21', null],
  [10, 40, 'UPDATE', 'rnunes', '2026-05-12T22:16:00', '10.0.2.14', 'tipo: ENTRADA -> SAIDA'],
  [11, 41, 'UPDATE', 'rnunes', '2026-05-12T22:41:00', '10.0.2.14', 'quantidade: 2 -> 1'],
  [12, 42, 'UPDATE', 'breis', '2026-05-12T23:05:00', '10.0.2.31', 'observacao apagada'],
]

function quote(value: string | number | null): string {
  if (value === null) return 'NULL'
  if (typeof value === 'number') return String(value)
  return `'${value.replace(/'/g, "''")}'`
}

export const SEED_SQL = [
  ...SETORES.map((r) => `INSERT INTO setores VALUES (${r.map(quote).join(',')});`),
  ...FUNCIONARIOS.map((r) => `INSERT INTO funcionarios VALUES (${r.map(quote).join(',')});`),
  ...FORNECEDORES.map((r) => `INSERT INTO fornecedores VALUES (${r.map(quote).join(',')});`),
  ...PRODUTOS.map((r) => `INSERT INTO produtos VALUES (${r.map(quote).join(',')});`),
  ...MOVIMENTACOES.map((r) => `INSERT INTO movimentacoes VALUES (${r.map(quote).join(',')});`),
  ...AUDITORIA.map((r) => `INSERT INTO auditoria VALUES (${r.map(quote).join(',')});`),
].join('\n')

export type TabelaMeta = {
  nome: string
  descricao: string
  linhas: number
  colunas: { nome: string; tipo: string; chave?: 'PK' | 'FK' }[]
}

export const TABELAS: TabelaMeta[] = [
  {
    nome: 'setores',
    descricao: 'Setores do campus e seus centros de custo.',
    linhas: SETORES.length,
    colunas: [
      { nome: 'id', tipo: 'INTEGER', chave: 'PK' },
      { nome: 'nome', tipo: 'TEXT' },
      { nome: 'centro_custo', tipo: 'TEXT' },
    ],
  },
  {
    nome: 'funcionarios',
    descricao: 'Quem trabalha no campus e em qual setor.',
    linhas: FUNCIONARIOS.length,
    colunas: [
      { nome: 'id', tipo: 'INTEGER', chave: 'PK' },
      { nome: 'nome', tipo: 'TEXT' },
      { nome: 'cargo', tipo: 'TEXT' },
      { nome: 'email', tipo: 'TEXT' },
      { nome: 'login', tipo: 'TEXT' },
      { nome: 'setor_id', tipo: 'INTEGER', chave: 'FK' },
      { nome: 'admissao', tipo: 'TEXT' },
    ],
  },
  {
    nome: 'fornecedores',
    descricao: 'Empresas que vendem os equipamentos.',
    linhas: FORNECEDORES.length,
    colunas: [
      { nome: 'id', tipo: 'INTEGER', chave: 'PK' },
      { nome: 'nome', tipo: 'TEXT' },
      { nome: 'cnpj', tipo: 'TEXT' },
    ],
  },
  {
    nome: 'produtos',
    descricao: 'Catálogo do almoxarifado com preço e estoque mínimo.',
    linhas: PRODUTOS.length,
    colunas: [
      { nome: 'id', tipo: 'INTEGER', chave: 'PK' },
      { nome: 'codigo', tipo: 'TEXT' },
      { nome: 'nome', tipo: 'TEXT' },
      { nome: 'categoria', tipo: 'TEXT' },
      { nome: 'preco_unitario', tipo: 'REAL' },
      { nome: 'estoque_minimo', tipo: 'INTEGER' },
      { nome: 'fornecedor_id', tipo: 'INTEGER', chave: 'FK' },
    ],
  },
  {
    nome: 'movimentacoes',
    descricao: 'Entradas e saídas de produtos, com data e responsável.',
    linhas: MOVIMENTACOES.length,
    colunas: [
      { nome: 'id', tipo: 'INTEGER', chave: 'PK' },
      { nome: 'produto_id', tipo: 'INTEGER', chave: 'FK' },
      { nome: 'funcionario_id', tipo: 'INTEGER', chave: 'FK' },
      { nome: 'tipo', tipo: 'TEXT' },
      { nome: 'quantidade', tipo: 'INTEGER' },
      { nome: 'data_hora', tipo: 'TEXT' },
      { nome: 'observacao', tipo: 'TEXT' },
    ],
  },
  {
    nome: 'auditoria',
    descricao: 'Trilha de alterações feitas diretamente no banco.',
    linhas: AUDITORIA.length,
    colunas: [
      { nome: 'id', tipo: 'INTEGER', chave: 'PK' },
      { nome: 'movimentacao_id', tipo: 'INTEGER', chave: 'FK' },
      { nome: 'acao', tipo: 'TEXT' },
      { nome: 'usuario_bd', tipo: 'TEXT' },
      { nome: 'data_hora', tipo: 'TEXT' },
      { nome: 'ip', tipo: 'TEXT' },
      { nome: 'valor_anterior', tipo: 'TEXT' },
    ],
  },
]
