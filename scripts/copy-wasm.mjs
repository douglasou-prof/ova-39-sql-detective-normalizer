import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const target = resolve(root, 'public/sql-wasm.wasm')

mkdirSync(resolve(root, 'public'), { recursive: true })
copyFileSync(resolve(root, 'node_modules/sql.js/dist/sql-wasm.wasm'), target)
console.log('sql-wasm.wasm copiado para public/')
