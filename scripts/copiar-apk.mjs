import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const { version } = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8'))
const release = process.argv.includes('--release')
const tipo = release ? 'release' : 'debug'
const origem = join(raiz, 'android', 'app', 'build', 'outputs', 'apk', tipo, `app-${tipo}.apk`)
const nome = release ? `Bora-${version}.apk` : `Bora-${version}-debug.apk`

if (!existsSync(origem)) {
  console.error(
    `APK não encontrado em ${origem}. Rode o assemble${release ? 'Release' : 'Debug'} antes.`,
  )
  process.exit(1)
}

const pasta = join(raiz, 'apk')
mkdirSync(pasta, { recursive: true })
const destino = join(pasta, nome)
copyFileSync(origem, destino)
const mb = (statSync(destino).size / 1024 / 1024).toFixed(1).replace('.', ',')
console.log(`APK copiado para apk/${nome} (${mb} MB)`)
