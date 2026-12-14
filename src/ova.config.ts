export type OvaConfig = {
  numero: number
  slug: string
  titulo: string
  tituloCurto: string
  subtitulo: string
  disciplina: string
  disciplinasVinculadas: string[]
  descricao: string
  objetivos: string[]
  publico: string
  categoria: string
  autor: {
    nome: string
    cargo: string
    instituicao: string
    campus: string
  }
  ano: number
  licencaConteudo: string
  licencaCodigo: string
  repoUrl: string
}

export const ovaConfig: OvaConfig = {
  numero: 39,
  slug: 'ova-39-sql-detective-normalizer',
  titulo: 'Detetive SQL & Laboratório de Normalização',
  tituloCurto: 'Detetive SQL',
  subtitulo: 'Investigue casos com SQL de verdade e normalize planilhas até a 3ª Forma Normal.',
  disciplina: 'Banco de Dados',
  disciplinasVinculadas: ['Banco de Dados', 'Linguagem SQL', 'Modelagem de Dados'],
  descricao:
    'Ambiente investigativo em três atos: o estudante resolve casos de auditoria com consultas SQL executadas em SQLite no navegador, decompõe planilhas bagunçadas até a 3FN com validação instantânea e volta a investigar o banco que ele mesmo modelou.',
  objetivos: [
    'Escrever consultas com projeção, filtro, junção, agrupamento e ordenação.',
    'Interpretar o resultado de uma consulta sobre dados reais de auditoria.',
    'Reconhecer violações de 1FN, 2FN e 3FN a partir dos dados.',
    'Decompor uma relação mal projetada preservando a informação.',
    'Justificar decisões de modelagem com dependências funcionais.',
    'Avaliar boas práticas de consulta, como evitar SELECT * e usar chaves de junção.',
  ],
  publico: 'Estudantes do 2º e 3º ano do Curso Técnico em Informática Integrado ao Ensino Médio',
  categoria: 'Produção Didático-Tecnológica / Objeto Virtual de Aprendizagem (OVA)',
  autor: {
    nome: 'Douglas Barbosa Sousa',
    cargo: 'Docente EBTT',
    instituicao: 'Instituto Federal do Paraná (IFPR)',
    campus: 'Campus Assis Chateaubriand',
  },
  ano: 2026,
  licencaConteudo: 'Creative Commons CC BY-NC-SA 4.0',
  licencaCodigo: 'MIT',
  repoUrl: 'https://github.com/douglasou-prof/ova-39-sql-detective-normalizer',
}
