# Detetive SQL & Laboratório de Normalização

**OVA 39 — Banco de Dados**  
Cursos de Informática — Instituto Federal do Paraná (IFPR)

[![Publicado na Vercel](https://img.shields.io/badge/Vercel-vers%C3%A3o%20publicada-000000?logo=vercel)](https://ova-39-sql-detective-normalizer.vercel.app)
[![Licença MIT](https://img.shields.io/badge/c%C3%B3digo-MIT-blue)](LICENSE)
[![Conteúdo CC BY-NC-SA 4.0](https://img.shields.io/badge/conte%C3%BAdo-CC%20BY--NC--SA%204.0-green)](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt-br)

## Resumo

Ambiente investigativo em dois módulos complementares. No **modo investigação**, o estudante
recebe casos de auditoria do almoxarifado do campus e escreve consultas SQL que rodam em um
SQLite de verdade compilado para WebAssembly (sql.js) — sem servidor, sem conta, sem instalar
nada. No **modo normalização**, ele recebe planilhas "sujas" e precisa decompor as relações
até a 1ª, 2ª e 3ª Formas Normais, definindo chaves primárias e estrangeiras com validação
instantânea.

O objeto é uma micro-aplicação web 100% client-side: toda a lógica roda no navegador e o
progresso fica no `localStorage`. Basta abrir a URL publicada para usar em laboratório ou no
celular, inclusive offline depois da primeira visita.

- **Versão publicada:** https://ova-39-sql-detective-normalizer.vercel.app
- **Repositório:** https://github.com/douglasou-prof/ova-39-sql-detective-normalizer
- **Público-alvo:** Estudantes do 2º e 3º ano do Curso Técnico em Informática Integrado ao Ensino Médio
- **Dificuldade sugerida:** Intermediária
- **Tempo estimado de atividade:** 100 minutos (dois tempos de aula)

![Página inicial do OVA](docs/preview-inicio.png)

## O que o estudante faz

O percurso tem três atos:

1. **Investigar** — casos 1 a 5 sobre o banco do almoxarifado (5 setores, 9 funcionários,
   4 fornecedores, 12 produtos, 55 movimentações e 12 registros de auditoria).
2. **Modelar** — três planilhas para normalizar: controle do almoxarifado (com grupo
   repetitivo), matrículas da escola (chave composta) e consultas da clínica (grupo repetitivo
   e dependência transitiva).
3. **Voltar ao arquivo** — casos 6 a 8, com agregações, `HAVING`, subconsultas e junções
   múltiplas sobre o modelo que a turma acabou de discutir.

### Os oito casos

| # | Caso | Conceitos | Dificuldade |
|---|------|-----------|-------------|
| 1 | A prateleira vazia | Projeção, filtro, ordenação | 1/5 |
| 2 | Plantão noturno | Filtro por período (datas ISO em texto) | 1/5 |
| 3 | O rastro das 22h | JOIN pelo login da auditoria, DISTINCT, filtro temporal | 3/5 |
| 4 | Quem tirou o quê | Agregação, GROUP BY | 2/5 |
| 5 | Categorias em alerta | HAVING | 3/5 |
| 6 | Top 5 do consumo | SUM, ordenação, LIMIT | 2/5 |
| 7 | Conferência de estoque | Saldo calculado, HAVING | 4/5 |
| 8 | Relatório da auditoria | JOIN quádruplo, cálculo, HAVING | 5/5 |

Cada caso traz três dicas opcionais e uma solução comentada, além do "Raio-X da consulta",
que mostra o plano de execução do SQLite (`EXPLAIN QUERY PLAN`) e abre a conversa sobre
`SCAN` versus `SEARCH ... USING INDEX`.

### Normalização

Na mesa de modelagem, as colunas da planilha são arrastadas para tabelas (com alternativa por
seleção e botão "Mover", para quem prefere teclado). A validação é contínua e aponta:

- colunas ainda não distribuídas, grupos repetitivos e tabelas sem PK (1FN);
- dependências parciais em relação a chaves compostas (2FN), com contraexemplo tirado dos dados;
- dependências transitivas entre atributos não-chave (3FN);
- chaves estrangeiras que não apontam para chaves primárias existentes;
- junção sem perda: as tabelas, reunidas pelas FKs, precisam devolver exatamente a planilha original.

Ao final, o estudante vê o DDL do próprio modelo.

![Laboratório de normalização](docs/preview-normalizacao.png)

## Como usar em sala de aula

### Para o professor

O roteiro sugerido de 100 minutos está na **Área do professor**, junto com a rubrica de
avaliação (consulta correta 40%, uso das cláusulas 20%, modelagem 25%, autonomia 15%).

A mesma tela lê os códigos `OVA39-…` entregues pela turma e monta o Top 10 com média de XP,
casos concluídos e exportação em CSV. Os códigos são colados no painel e processados no
próprio navegador: nada é enviado a servidores.

Sugestão de mediação: apresente o problema sem revelar a solução, registre no quadro as
estratégias propostas e use o feedback da ferramenta como evidência da aprendizagem. Peça uma
justificativa oral curta para cada caso — a ficha mostra o resultado, a explicação mostra o
aprendizado.

### Para o aluno

1. Clique em **Casos** e abra o primeiro dossiê.
2. Escreva a consulta no editor e execute com `Ctrl+Enter` (ou `⌘+Enter`).
3. Se o resultado não bater, leia o diagnóstico; se travar, peça uma dica — cada uma reduz a pontuação.
4. Depois dos casos, vá ao **Normalização** e decomponha as planilhas.
5. No fim, abra **Ranking**, informe seu nome no perfil e copie o código da ficha para entregar.

O nome e a turma ficam salvos apenas no navegador. O botão **Sobre**, no cabeçalho, apresenta
objetivos, créditos e licença.

## Gamificação

- **Pontuação dos casos:** 100 pontos − 12 por execução incorreta (até quatro) − 15/25/35 pelas
  dicas + 10 (até 5 minutos) ou +5 (até 10 minutos). Piso de 20 e teto de 100.
- **Estrelas:** 3 estrelas a partir de 90 pontos; 2 a partir de 65; 1 abaixo disso.
- **Planilhas:** 30 pontos pela 1FN, 35 pela 2FN, 35 pela 3FN, +10 se tudo estiver válido; cada
  dica custa 10.
- **Patentes:** Aprendiz de Arquivo, Investigador de Dados, Detetive de Dados, Perito Forense e
  Auditor-Chefe, conforme o XP acumulado.
- **Medalhas:** Olho clínico, Linha do tempo, Zero asterisco, Arquiteto, Caçador de redundância e Auditor.
- **Ranking:** a ficha é um código curto com nome, turma, XP, casos, estrelas e medalhas, com
  dígito de integridade (FNV-1a). O ranking é local — cada pessoa monta o seu com os códigos
  recebidos, e o professor consolida o Top 10 da turma.

## Regras e limites técnicos

- Apenas consultas de leitura (`SELECT`/`WITH`) são executadas; `INSERT`, `UPDATE`, `DELETE`,
  `DROP`, `ALTER`, `ATTACH`, `PRAGMA` e afins são bloqueados antes de chegar ao SQLite.
- O gabarito é comparado por multiconjunto de linhas, com tolerância à ordem das colunas e à
  formatação numérica; casos marcados como "ordenados" também exigem o `ORDER BY` correto —
  empates podem vir em qualquer ordem, porque o SQL não define uma.
- Regras de forma recusam `SELECT *` quando o enunciado pede colunas específicas, JOINs a menos
  do que o esperado, falta de `GROUP BY`/`HAVING` e `LIMIT` diferente do pedido.
- O banco é remontado a cada carregamento: nada que o estudante faça altera os dados originais.
- Cada funcionário tem um `login`; a auditoria registra o login de quem alterou, e é esse vínculo
  (e não o dono da movimentação) que o caso 3 ensina a usar.

## Tecnologias utilizadas

- React 19 + TypeScript
- Vite
- Tailwind CSS
- sql.js (SQLite compilado para WebAssembly)
- CodeMirror 6 com autocompletar de esquema e tema escuro
- Lucide React (ícones)
- Vitest (testes de gabaritos, validador e normalização)
- 100% client-side: nenhum dado é enviado a servidores

## Como rodar localmente

Pré-requisito: Node.js 20 ou superior.

```bash
npm install
npm run dev
```

O servidor de desenvolvimento abre em `http://localhost:5173`. O script `predev` copia o
`sql-wasm.wasm` do pacote `sql.js` para `public/`, então o banco funciona sem configuração extra.

Para gerar a versão de produção:

```bash
npm run build
npm run preview
```

### Testes

```bash
npm test               # 51 testes de gabaritos, validador, normalização e gamificação (Vitest)
npm run build && npx vite preview --port 4173
python3 tests/e2e.py   # 65 verificações no navegador: os 8 casos, dicas, normalização,
                       # ranking, professor, mobile, PWA e modo offline (Playwright)
```

## Publicação

O projeto é publicado na Vercel e vinculado a este repositório: cada `push` na branch `main`
gera um novo deploy automático.

## Acessibilidade e responsividade

- Textos alternativos e rótulos ARIA nos controles interativos.
- Navegação por teclado em todas as ações, com alternativa ao arrastar e soltar.
- Contraste adequado e respeito à preferência `prefers-reduced-motion`.
- Layout adaptável de 320 px a monitores de laboratório.

## Estrutura do projeto

```
src/
  data/       esquema e seed do banco, casos e planilhas de normalização
  engine/     execução SQL, validação, pontuação, progresso e fichas do ranking
  components/ editor, grade de resultados, esquema, layout e componentes base
  telas/      início, investigação, normalização, ranking e área do professor
tests/        testes unitários (Vitest) e teste de fumaça (Playwright)
```

## Créditos e autoria

- **Autor:** Douglas Barbosa Sousa — Docente EBTT, Instituto Federal do Paraná (IFPR) — Campus Assis Chateaubriand
- **Ano de publicação:** 2026
- **Categoria:** Produção Didático-Tecnológica / Objeto Virtual de Aprendizagem (OVA)
- **Contexto:** Produção didático-tecnológica individual

## Licença

- **Conteúdo didático:** Creative Commons CC BY-NC-SA 4.0
- **Código-fonte:** MIT (ver arquivo [LICENSE](LICENSE))

Uso educacional livre, com atribuição ao autor e à instituição. É vedado o uso comercial
do conteúdo sem autorização.
