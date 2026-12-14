import { TABELAS } from '../data/esquema'

function distancia(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...new Array(n).fill(0)])
  for (let j = 0; j <= n; j += 1) dp[0][j] = j
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
    }
  }
  return dp[m][n]
}

function maisParecido(nome: string, opcoes: string[]): string | undefined {
  let melhor: string | undefined
  let menor = Infinity
  for (const opcao of opcoes) {
    const d = distancia(nome.toLowerCase(), opcao.toLowerCase())
    if (d < menor) {
      menor = d
      melhor = opcao
    }
  }
  return menor <= Math.max(2, Math.floor(nome.length / 2)) ? melhor : undefined
}

const COLUNAS = TABELAS.flatMap((t) => t.colunas.map((c) => c.nome))
const TABELAS_NOMES = TABELAS.map((t) => t.nome)

export function traduzirErro(mensagem: string): string {
  const texto = mensagem.trim()

  const coluna = texto.match(/no such column:\s*([\w.]+)/i)
  if (coluna) {
    const nome = coluna[1].split('.').pop() ?? coluna[1]
    const sugestao = maisParecido(nome, COLUNAS)
    return sugestao
      ? `A coluna "${nome}" não existe. Você quis dizer "${sugestao}"? Confira também o prefixo da tabela.`
      : `A coluna "${nome}" não existe neste banco. Abra o painel de esquema e confira o nome exato.`
  }

  const tabela = texto.match(/no such table:\s*(\w+)/i)
  if (tabela) {
    const sugestao = maisParecido(tabela[1], TABELAS_NOMES)
    return sugestao
      ? `A tabela "${tabela[1]}" não existe. Você quis dizer "${sugestao}"?`
      : `A tabela "${tabela[1]}" não existe. As tabelas disponíveis são: ${TABELAS_NOMES.join(', ')}.`
  }

  const ambigua = texto.match(/ambiguous column name:\s*(\w+)/i)
  if (ambigua) {
    return `O campo "${ambigua[1]}" aparece em mais de uma tabela da consulta. Use o prefixo, por exemplo m.${ambigua[1]}.`
  }

  const funcao = texto.match(/no such function:\s*(\w+)/i)
  if (funcao) {
    return `A função "${funcao[1]}" não existe no SQLite. Verifique a grafia: COUNT, SUM, AVG, MIN, MAX e CASE são as mais usadas aqui.`
  }

  const agreggate = texto.match(/misuse of aggregate:\s*(\w+)/i)
  if (agreggate) {
    return `"${agreggate[1]}" é uma função de agregação e não pode ser usada no WHERE. Para filtrar grupos, use HAVING depois do GROUP BY.`
  }

  const sintaxe = texto.match(/near "(.+?)": syntax error/i)
  if (sintaxe) {
    return `Há um erro de sintaxe perto de "${sintaxe[1]}". Confira vírgulas, parênteses e o fechamento da cláusula anterior.`
  }

  if (/incomplete input/i.test(texto)) {
    return 'A consulta terminou no meio. Verifique se todas as cláusulas estão completas e se os parênteses fecham.'
  }

  if (/datatype mismatch/i.test(texto)) {
    return 'Há uma comparação entre tipos diferentes. Números vão sem aspas; textos vão entre aspas simples.'
  }

  return texto
}
