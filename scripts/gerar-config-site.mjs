import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')

function lerEnv(arquivo) {
  const valores = {}
  for (const linha of readFileSync(arquivo, 'utf8').split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m) valores[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return valores
}

let env
try {
  env = lerEnv(join(raiz, '.env.local'))
} catch {
  console.error('Não achei o .env.local na raiz do projeto.')
  process.exit(1)
}

const url = env.VITE_SUPABASE_URL
const chave = env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!url || !chave) {
  console.error('Faltam VITE_SUPABASE_URL ou VITE_SUPABASE_PUBLISHABLE_KEY no .env.local.')
  process.exit(1)
}
if (/^sb_secret_/.test(chave) || /service_role/.test(chave)) {
  console.error(
    'A chave do .env.local não é a publicável. O site só aceita a chave sb_publishable_.',
  )
  process.exit(1)
}

const conteudo = `window.BORA_CONFIG = ${JSON.stringify({ url, chave })}\n`
writeFileSync(join(raiz, 'site', 'config.js'), conteudo, 'utf8')
console.log('site/config.js gerado.')
