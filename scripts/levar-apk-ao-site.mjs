import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const { version } = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8'))
const origem = join(raiz, 'apk', `Bora-${version}.apk`)

if (!existsSync(origem)) {
  console.error(`Não achei apk/Bora-${version}.apk. Gere o APK de release antes.`)
  process.exit(1)
}

const pasta = join(raiz, 'site', 'apk')
mkdirSync(pasta, { recursive: true })
copyFileSync(origem, join(pasta, 'Bora.apk'))

const mb = Math.ceil(statSync(origem).size / 1024 / 1024)
const pagina = join(raiz, 'site', 'baixar.html')
const antes = readFileSync(pagina, 'utf8')
const marca = /(<span data-versao>)[^<]*(<\/span>)/
if (!marca.test(antes)) {
  console.error('A página site/baixar.html está sem o lugar da versão.')
  process.exit(1)
}
writeFileSync(pagina, antes.replace(marca, `$1Versão ${version} · ${mb} MB$2`), 'utf8')
console.log(`site/apk/Bora.apk é a versão ${version} (${mb} MB).`)
