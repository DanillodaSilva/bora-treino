import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const { version } = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8'))
const origem = join(raiz, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk')

if (!existsSync(origem)) {
  console.error(`APK não encontrado em ${origem}. Rode o assembleDebug antes.`)
  process.exit(1)
}

const pasta = join(raiz, 'apk')
mkdirSync(pasta, { recursive: true })
const destino = join(pasta, `Bora-${version}-debug.apk`)
copyFileSync(origem, destino)
const mb = (statSync(destino).size / 1024 / 1024).toFixed(1).replace('.', ',')
console.log(`APK copiado para apk/Bora-${version}-debug.apk (${mb} MB)`)
