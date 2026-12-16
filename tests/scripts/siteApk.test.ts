import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'

const APK = 'conteúdo do apk'
let pasta: string

function gravar(caminho: string, texto: string) {
  const destino = join(pasta, caminho)
  mkdirSync(join(destino, '..'), { recursive: true })
  writeFileSync(destino, texto, 'utf8')
}

const rodar = () =>
  spawnSync(process.execPath, [join(pasta, 'scripts/levar-apk-ao-site.mjs')], { encoding: 'utf8' })

beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), 'bora-site-'))
  mkdirSync(join(pasta, 'scripts'))
  copyFileSync('scripts/levar-apk-ao-site.mjs', join(pasta, 'scripts/levar-apk-ao-site.mjs'))
  gravar('package.json', JSON.stringify({ version: '9.9.0', type: 'module' }))
  gravar('apk/Bora-9.9.0.apk', APK)
  gravar('android/app/build.gradle', 'versionCode 42\nversionName "9.9.0"')
  gravar('android/variables.gradle', 'ext {\n  minSdkVersion = 26\n}')
  gravar('site/baixar.html', '<p><span data-versao>velha</span></p>')
  gravar('novidades/9.9.0.json', '["Uma novidade"]')
})

describe('npm run site:apk', () => {
  it('gera o versao.json com o SHA-256 e o tamanho do APK', () => {
    expect(rodar().status).toBe(0)
    const publicada = JSON.parse(readFileSync(join(pasta, 'site/versao.json'), 'utf8'))
    expect(publicada).toMatchObject({
      versao: '9.9.0',
      versionCode: 42,
      minSdk: 26,
      tamanho: Buffer.byteLength(APK),
      sha256: createHash('sha256').update(APK).digest('hex'),
      novidades: ['Uma novidade'],
    })
    expect(readFileSync(join(pasta, 'site/apk/Bora.apk'), 'utf8')).toBe(APK)
    expect(readFileSync(join(pasta, 'site/baixar.html'), 'utf8')).toContain('Versão 9.9.0 · 1 MB')
  })

  it('para sem mexer no site quando faltam as novidades ou a frase passa de 80 letras', () => {
    gravar('novidades/9.9.0.json', JSON.stringify(['a'.repeat(81)]))
    expect(rodar().status).toBe(1)
    gravar('package.json', JSON.stringify({ version: '9.9.1', type: 'module' }))
    gravar('apk/Bora-9.9.1.apk', APK)
    const semArquivo = rodar()
    expect(semArquivo.status).toBe(1)
    expect(semArquivo.stderr).toContain('novidades/9.9.1.json')
    expect(existsSync(join(pasta, 'site/versao.json'))).toBe(false)
  })
})
