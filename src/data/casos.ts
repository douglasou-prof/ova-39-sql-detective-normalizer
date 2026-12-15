export type RegrasCaso = {
  /** Recusa consultas com SELECT * quando o enunciado pede colunas específicas. */
  proibidoAsterisco?: boolean
  /** Número mínimo de JOINs esperado pela natureza do caso. */
  joinsMinimos?: number
  /** Exige LIMIT (ou LIMIT n) quando o enunciado pede "os N primeiros". */
  limite?: number
  /** Exige GROUP BY na consulta. */
  exigirGroupBy?: boolean
  /** Exige HAVING na consulta. */
  exigirHaving?: boolean
}

export type Caso = {
  id: string
  numero: number
  titulo: string
  narrativa: string
  pergunta: string
  tabelas: string[]
  dificuldade: 1 | 2 | 3 | 4 | 5
  conceitos: string[]
  gabarito: string
  /** Quando true, a ordem das linhas faz parte da resposta. */
  ordenado: boolean
  regras: RegrasCaso
  dicas: [string, string, string]
  solucaoComentada: string
  explicacao: string
}

export const CASOS: Caso[] = [
  {
    id: 'prateleira-vazia',
    numero: 1,
    titulo: 'A prateleira vazia',
    narrativa:
      'Primeiro dia no almoxarifado. O setor de compras quer revisar os periféricos mais caros antes de fechar o orçamento do semestre.',
    pergunta:
      'Quais periféricos custam mais de R$ 100? Mostre nome, código e preço, do mais caro para o mais barato.',
    tabelas: ['produtos'],
    dificuldade: 1,
    conceitos: ['Projeção', 'Filtro', 'Ordenação'],
    gabarito: `SELECT nome, codigo, preco_unitario
FROM produtos
WHERE categoria = 'Periféricos' AND preco_unitario > 100
ORDER BY preco_unitario DESC`,
    ordenado: true,
    regras: { proibidoAsterisco: true },
    dicas: [
      'Você só precisa de uma tabela: produtos. Escolha três colunas em vez de usar o asterisco.',
      'Combine duas condições no WHERE: a categoria e o preço.',
      'Ordene por preco_unitario em ordem decrescente (DESC).',
    ],
    solucaoComentada: `SELECT nome, codigo, preco_unitario
FROM produtos
WHERE categoria = 'Periféricos'
  AND preco_unitario > 100
ORDER BY preco_unitario DESC;`,
    explicacao:
      'O SELECT escolhe as colunas, o WHERE filtra as linhas e o ORDER BY define a ordem. Usar colunas nomeadas deixa o relatório legível e evita trazer dados que ninguém pediu.',
  },
  {
    id: 'plantao-noturno',
    numero: 2,
    titulo: 'Plantão noturno',
    narrativa:
      'O porteiro registrou movimento no almoxarifado fora do horário. Antes de acusar alguém, você precisa da lista exata do que aconteceu naquela noite.',
    pergunta:
      'Que movimentações ocorreram em 12/05 entre 22h e 23h59? Liste id, produto, funcionário e data/hora, em ordem cronológica.',
    tabelas: ['movimentacoes'],
    dificuldade: 1,
    conceitos: ['Filtro por período', 'Datas em texto ISO'],
    gabarito: `SELECT id, produto_id, funcionario_id, data_hora
FROM movimentacoes
WHERE data_hora BETWEEN '2026-05-12T22:00:00' AND '2026-05-12T23:59:59'
ORDER BY data_hora`,
    ordenado: true,
    regras: { proibidoAsterisco: true },
    dicas: [
      'A coluna data_hora guarda texto no padrão ISO: 2026-05-12T22:00:00. Comparações funcionam como texto.',
      'Use BETWEEN com o início e o fim do intervalo, ou combine >= e <=.',
      'Ordene por data_hora para ver a sequência dos fatos.',
    ],
    solucaoComentada: `SELECT id, produto_id, funcionario_id, data_hora
FROM movimentacoes
WHERE data_hora BETWEEN '2026-05-12T22:00:00' AND '2026-05-12T23:59:59'
ORDER BY data_hora;`,
    explicacao:
      'Em SQLite as datas podem ser guardadas como texto ISO 8601 — nesse formato, a ordem alfabética é a ordem cronológica, e BETWEEN funciona sem conversão.',
  },
  {
    id: 'rastro-das-22h',
    numero: 3,
    titulo: 'O rastro das 22h',
    narrativa:
      'A auditoria do banco guarda cada alteração feita direto nas tabelas. Três registros do almoxarifado mudaram depois que o expediente acabou — e você quer o nome de quem estava por trás.',
    pergunta:
      'Quem alterou registros do almoxarifado depois das 22h de 12/05? Mostre o nome de quem alterou, o id da movimentação e o horário.',
    tabelas: ['auditoria', 'movimentacoes', 'funcionarios'],
    dificuldade: 3,
    conceitos: ['JOIN triplo', 'DISTINCT', 'Filtro temporal'],
    gabarito: `SELECT DISTINCT f.nome, m.id AS movimentacao, a.data_hora
FROM auditoria AS a
JOIN movimentacoes AS m ON m.id = a.movimentacao_id
JOIN funcionarios AS f ON f.login = a.usuario_bd
WHERE a.data_hora > '2026-05-12T22:00:00' AND a.acao = 'UPDATE'
ORDER BY a.data_hora`,
    ordenado: true,
    regras: { joinsMinimos: 2, proibidoAsterisco: true },
    dicas: [
      'A auditoria guarda o login de quem alterou; o cadastro de funcionários traduz esse login em nome.',
      'Ligue auditoria a movimentacoes pelo movimentacao_id e auditoria a funcionarios pelo login.',
      "Filtre a.data_hora com > '2026-05-12T22:00:00' e use DISTINCT para não repetir nomes quando houver mais de uma alteração.",
    ],
    solucaoComentada: `SELECT DISTINCT f.nome, m.id AS movimentacao, a.data_hora
FROM auditoria AS a
JOIN movimentacoes AS m ON m.id = a.movimentacao_id
JOIN funcionarios  AS f ON f.login = a.usuario_bd
WHERE a.data_hora > '2026-05-12T22:00:00'
  AND a.acao = 'UPDATE'
ORDER BY a.data_hora;`,
    explicacao:
      'O JOIN aproxima tabelas por uma chave comum. A auditoria guarda o login do autor da alteração e o id da movimentação; só o cadastro sabe o nome do dono do login e só a movimentação diz qual registro foi mexido. Repare que quem altera nem sempre é quem registrou: é isso que o cruzamento revela.',
  },
  {
    id: 'quem-tirou',
    numero: 4,
    titulo: 'Quem tirou o quê',
    narrativa:
      'A coordenação quer entender o perfil de consumo do campus. A pergunta é simples, mas exige contar registros por pessoa.',
    pergunta: 'Quantas saídas cada funcionário registrou? Mostre o nome e o total, do maior para o menor.',
    tabelas: ['movimentacoes', 'funcionarios'],
    dificuldade: 2,
    conceitos: ['Agregação', 'GROUP BY'],
    gabarito: `SELECT f.nome, COUNT(*) AS total
FROM movimentacoes AS m
JOIN funcionarios AS f ON f.id = m.funcionario_id
WHERE m.tipo = 'SAIDA'
GROUP BY f.id, f.nome
ORDER BY total DESC, f.nome`,
    ordenado: true,
    regras: { joinsMinimos: 1, proibidoAsterisco: true, exigirGroupBy: true },
    dicas: [
      'Cada linha de movimentacoes é uma saída; você precisa juntá-las por funcionário.',
      'Use COUNT(*) para contar e GROUP BY f.nome para agrupar.',
      "Não esqueça o filtro WHERE m.tipo = 'SAIDA'.",
    ],
    solucaoComentada: `SELECT f.nome, COUNT(*) AS total
FROM movimentacoes AS m
JOIN funcionarios AS f ON f.id = m.funcionario_id
WHERE m.tipo = 'SAIDA'
GROUP BY f.id, f.nome
ORDER BY total DESC, f.nome;`,
    explicacao:
      'GROUP BY transforma muitas linhas em um grupo por funcionário; as funções de agregação (COUNT, SUM, AVG) calculam um valor para cada grupo.',
  },
  {
    id: 'categorias-alerta',
    numero: 5,
    titulo: 'Categorias em alerta',
    narrativa:
      'Algumas categorias saem do estoque rápido demais. O setor de compras quer saber quais merecem um pedido urgente.',
    pergunta: 'Quais categorias tiveram três ou mais registros de saída? Mostre a categoria e a quantidade de saídas.',
    tabelas: ['movimentacoes', 'produtos'],
    dificuldade: 3,
    conceitos: ['Agregação', 'HAVING'],
    gabarito: `SELECT p.categoria, COUNT(*) AS saidas
FROM movimentacoes AS m
JOIN produtos AS p ON p.id = m.produto_id
WHERE m.tipo = 'SAIDA'
GROUP BY p.categoria
HAVING COUNT(*) >= 3
ORDER BY saidas DESC`,
    ordenado: true,
    regras: { joinsMinimos: 1, proibidoAsterisco: true, exigirGroupBy: true, exigirHaving: true },
    dicas: [
      'O WHERE filtra linhas antes do agrupamento; para filtrar grupos, existe outra cláusula.',
      'Junte movimentacoes com produtos para descobrir a categoria de cada saída.',
      'Use HAVING COUNT(*) >= 3 depois do GROUP BY.',
    ],
    solucaoComentada: `SELECT p.categoria, COUNT(*) AS saidas
FROM movimentacoes AS m
JOIN produtos AS p ON p.id = m.produto_id
WHERE m.tipo = 'SAIDA'
GROUP BY p.categoria
HAVING COUNT(*) >= 3
ORDER BY saidas DESC;`,
    explicacao:
      'WHERE age nas linhas, antes de agrupar; HAVING age nos grupos, depois do GROUP BY. Trocar um pelo outro é um dos erros mais comuns em SQL.',
  },
  {
    id: 'top-consumo',
    numero: 6,
    titulo: 'Top 5 do consumo',
    narrativa:
      'O relatório mensal precisa destacar os produtos que mais saíram. A diretoria só olha os cinco primeiros.',
    pergunta: 'Quais cinco produtos saíram em maior quantidade? Mostre o nome e o total de unidades.',
    tabelas: ['movimentacoes', 'produtos'],
    dificuldade: 3,
    conceitos: ['SUM', 'Ordenação', 'LIMIT'],
    gabarito: `SELECT p.nome, SUM(m.quantidade) AS total
FROM movimentacoes AS m
JOIN produtos AS p ON p.id = m.produto_id
WHERE m.tipo = 'SAIDA'
GROUP BY p.nome
ORDER BY total DESC
LIMIT 5`,
    ordenado: true,
    regras: { joinsMinimos: 1, proibidoAsterisco: true, exigirGroupBy: true, limite: 5 },
    dicas: [
      'Você precisa somar quantidades, não contar linhas.',
      'Use SUM(m.quantidade) e agrupe por produto.',
      'Ordene pelo total em ordem decrescente e limite o resultado a 5 linhas.',
    ],
    solucaoComentada: `SELECT p.nome, SUM(m.quantidade) AS total
FROM movimentacoes AS m
JOIN produtos AS p ON p.id = m.produto_id
WHERE m.tipo = 'SAIDA'
GROUP BY p.nome
ORDER BY total DESC
LIMIT 5;`,
    explicacao:
      'SUM soma valores de um grupo; LIMIT corta o resultado depois da ordenação. Sem ORDER BY, o LIMIT devolve cinco linhas quaisquer.',
  },
  {
    id: 'conferencia-estoque',
    numero: 7,
    titulo: 'Conferência de estoque',
    narrativa:
      'O inventário físico não bate com o sistema. Antes de sair contando prateleira por prateleira, você calcula o saldo de cada produto a partir das movimentações.',
    pergunta:
      'Quais produtos estão abaixo do estoque mínimo? Mostre o nome, o estoque mínimo e o saldo calculado pelas movimentações.',
    tabelas: ['produtos', 'movimentacoes'],
    dificuldade: 4,
    conceitos: ['Agregação condicional', 'Saldo', 'HAVING'],
    gabarito: `SELECT p.nome, p.estoque_minimo,
       SUM(CASE WHEN m.tipo = 'ENTRADA' THEN m.quantidade ELSE -m.quantidade END) AS saldo
FROM produtos AS p
JOIN movimentacoes AS m ON m.produto_id = p.id
GROUP BY p.id, p.nome, p.estoque_minimo
HAVING SUM(CASE WHEN m.tipo = 'ENTRADA' THEN m.quantidade ELSE -m.quantidade END) < p.estoque_minimo
ORDER BY saldo ASC`,
    ordenado: true,
    regras: { joinsMinimos: 1, proibidoAsterisco: true, exigirGroupBy: true, exigirHaving: true },
    dicas: [
      'Entradas somam e saídas subtraem: você precisa de uma soma com sinal.',
      "Use SUM(CASE WHEN m.tipo = 'ENTRADA' THEN m.quantidade ELSE -m.quantidade END).",
      'Depois de agrupar, compare o saldo com estoque_minimo usando HAVING.',
    ],
    solucaoComentada: `SELECT p.nome, p.estoque_minimo,
       SUM(CASE WHEN m.tipo = 'ENTRADA' THEN m.quantidade ELSE -m.quantidade END) AS saldo
FROM produtos AS p
JOIN movimentacoes AS m ON m.produto_id = p.id
GROUP BY p.id, p.nome, p.estoque_minimo
HAVING SUM(CASE WHEN m.tipo = 'ENTRADA' THEN m.quantidade ELSE -m.quantidade END) < p.estoque_minimo
ORDER BY saldo ASC;`,
    explicacao:
      'O CASE dentro do SUM transforma cada linha em um valor positivo ou negativo. É a forma mais direta de calcular saldo em uma única consulta.',
  },
  {
    id: 'relatorio-auditoria',
    numero: 8,
    titulo: 'Relatório da auditoria',
    narrativa:
      'Hora de fechar o caso. A direção quer saber quanto cada setor consumiu em maio e quais passaram de R$ 500 em saídas.',
    pergunta:
      'Qual o valor total de saídas por setor em maio, acima de R$ 500? Mostre o setor e o total.',
    tabelas: ['movimentacoes', 'funcionarios', 'setores', 'produtos'],
    dificuldade: 5,
    conceitos: ['JOIN quádruplo', 'Cálculo', 'HAVING'],
    gabarito: `SELECT s.nome AS setor, SUM(m.quantidade * p.preco_unitario) AS total
FROM movimentacoes AS m
JOIN funcionarios AS f ON f.id = m.funcionario_id
JOIN setores AS s ON s.id = f.setor_id
JOIN produtos AS p ON p.id = m.produto_id
WHERE m.tipo = 'SAIDA' AND m.data_hora >= '2026-05-01' AND m.data_hora < '2026-06-01'
GROUP BY s.nome
HAVING SUM(m.quantidade * p.preco_unitario) > 500
ORDER BY total DESC`,
    ordenado: true,
    regras: { joinsMinimos: 3, proibidoAsterisco: true, exigirGroupBy: true, exigirHaving: true },
    dicas: [
      'O valor de cada saída é quantidade × preço_unitario; o setor vem pelo funcionário que registrou.',
      'O caminho é movimentacoes → funcionarios → setores, e movimentacoes → produtos.',
      'Agrupe por setor, filtre o mês de maio e use HAVING para manter só os totais acima de 500.',
    ],
    solucaoComentada: `SELECT s.nome AS setor,
       SUM(m.quantidade * p.preco_unitario) AS total
FROM movimentacoes AS m
JOIN funcionarios AS f ON f.id = m.funcionario_id
JOIN setores      AS s ON s.id = f.setor_id
JOIN produtos     AS p ON p.id = m.produto_id
WHERE m.tipo = 'SAIDA'
  AND m.data_hora >= '2026-05-01'
  AND m.data_hora < '2026-06-01'
GROUP BY s.nome
HAVING SUM(m.quantidade * p.preco_unitario) > 500
ORDER BY total DESC;`,
    explicacao:
      'Cada JOIN acrescenta uma peça do quebra-cabeça: o funcionário dá o setor, o produto dá o preço. Quanto mais tabelas, mais importante conferir as chaves de ligação para não multiplicar linhas.',
  },
]

export const CASOS_POR_ID = Object.fromEntries(CASOS.map((c) => [c.id, c]))
