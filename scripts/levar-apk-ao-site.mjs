import { createHash } from 'node:crypto'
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

const arquivoNovidades = join(raiz, 'novidades', `${version}.json`)
if (!existsSync(arquivoNovidades)) {
  console.error(`Não achei novidades/${version}.json. Escreva de 1 a 4 frases antes.`)
  process.exit(1)
}
const novidades = JSON.parse(readFileSync(arquivoNovidades, 'utf8'))
const frase = (f) => typeof f === 'string' && f.trim().length > 0 && f.length <= 80
if (
  !Array.isArray(novidades) ||
  !novidades.length ||
  novidades.length > 4 ||
  !novidades.every(frase)
) {
  console.error(`novidades/${version}.json precisa de 1 a 4 frases de até 80 letras.`)
  process.exit(1)
}

const numeroEm = (arquivo, busca) => {
  const achado = busca.exec(readFileSync(join(raiz, 'android', ...arquivo), 'utf8'))
  if (!achado) {
    console.error(`Não achei ${busca.source} em android/${arquivo.join('/')}.`)
    process.exit(1)
  }
  return Number(achado[1])
}
const versionCode = numeroEm(['app', 'build.gradle'], /versionCode (\d+)/)
const minSdk = numeroEm(['variables.gradle'], /minSdkVersion = (\d+)/)

const tamanho = statSync(origem).size
const mb = Math.ceil(tamanho / 1024 / 1024)
const pagina = join(raiz, 'site', 'baixar.html')
const antes = readFileSync(pagina, 'utf8')
const marca = /(<span data-versao>)[^<]*(<\/span>)/
if (!marca.test(antes)) {
  console.error('A página site/baixar.html está sem o lugar da versão.')
  process.exit(1)
}

const pasta = join(raiz, 'site', 'apk')
mkdirSync(pasta, { recursive: true })
copyFileSync(origem, join(pasta, 'Bora.apk'))
const sha256 = createHash('sha256').update(readFileSync(origem)).digest('hex')
const publicada = {
  versao: version,
  versionCode,
  tamanho,
  sha256,
  minSdk,
  publicadaEm: new Date().toISOString(),
  novidades,
}
writeFileSync(join(raiz, 'site', 'versao.json'), `${JSON.stringify(publicada, null, 2)}\n`, 'utf8')
writeFileSync(pagina, antes.replace(marca, `$1Versão ${version} · ${mb} MB$2`), 'utf8')
console.log(`site/apk/Bora.apk é a versão ${version} (${mb} MB).`)
