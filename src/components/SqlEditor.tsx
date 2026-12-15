import { useEffect, useRef } from 'react'
import { basicSetup } from 'codemirror'
import { EditorView, keymap, placeholder } from '@codemirror/view'
import { EditorState, Prec } from '@codemirror/state'
import { sql, SQLite } from '@codemirror/lang-sql'
import { oneDark } from '@codemirror/theme-one-dark'
import { TABELAS } from '../data/esquema'

const esquemaCompletacao = Object.fromEntries(
  TABELAS.map((tabela) => [tabela.nome, tabela.colunas.map((c) => c.nome)]),
)

export function SqlEditor({
  valor,
  onChange,
  onExecutar,
  desabilitado = false,
}: {
  valor: string
  onChange: (sql: string) => void
  onExecutar: () => void
  desabilitado?: boolean
}) {
  const container = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)
  const aoMudarRef = useRef(onChange)
  const executarRef = useRef(onExecutar)
  aoMudarRef.current = onChange
  executarRef.current = onExecutar

  useEffect(() => {
    if (!container.current) return
    const view = new EditorView({
      state: EditorState.create({
        doc: valor,
        extensions: [
          basicSetup,
          oneDark,
          sql({ dialect: SQLite, schema: esquemaCompletacao, upperCaseKeywords: true }),
          placeholder('-- Escreva sua consulta aqui. Ctrl+Enter executa.'),
          // Prec.highest garante que o atalho vença o Mod-Enter padrão do
          // basicSetup, que insere uma linha em branco.
          Prec.highest(
            keymap.of([
              {
                key: 'Mod-Enter',
                run: () => {
                  executarRef.current()
                  return true
                },
              },
            ]),
          ),
          EditorView.updateListener.of((atualizacao) => {
            if (atualizacao.docChanged) aoMudarRef.current(atualizacao.state.doc.toString())
          }),
          EditorView.theme({
            '&': { backgroundColor: 'transparent', height: '100%' },
            '.cm-content': { padding: '10px 0', caretColor: '#f5b83d' },
            '.cm-line': { padding: '0 10px' },
            '.cm-gutters': { backgroundColor: '#0a1120', borderRight: '1px solid #1e2a41' },
            '.cm-activeLine': { backgroundColor: 'rgba(245, 184, 61, 0.05)' },
            '.cm-activeLineGutter': { backgroundColor: 'rgba(245, 184, 61, 0.08)', color: '#f5b83d' },
          }),
        ],
      }),
      parent: container.current,
    })
    viewRef.current = view
    return () => {
      view.destroy()
      viewRef.current = null
    }
    // O editor é criado uma única vez; mudanças externas são sincronizadas abaixo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    const atual = view.state.doc.toString()
    if (atual !== valor) {
      view.dispatch({ changes: { from: 0, to: atual.length, insert: valor } })
    }
  }, [valor])

  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.contentDOM.setAttribute('aria-readonly', String(desabilitado))
  }, [desabilitado])

  return <div ref={container} className="h-full min-h-[210px] overflow-hidden" />
}
