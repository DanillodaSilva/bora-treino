import { Directory, Filesystem } from '@capacitor/filesystem'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apagarTudo, exportarBackup } from '@/db/backup'
import { db } from '@/db/banco'
import { apagarFoto, apagarFotosDaConta, fotosDaConta, guardarFoto, mudarFoto } from '@/db/fotos'
import { TABELAS_SINCRONIZADAS } from '@/db/marcarAlteracoes'
import {
  apagarArquivos,
  caminhoDaFoto,
  enderecoDaFoto,
  FotoInvalida,
  prepararFoto,
  type FotoPronta,
} from '@/nativo/fotos'
import { excluirConta } from '@/nuvem/excluir'
import { apagarTudoDe } from '@/nuvem/primeiroAcesso'
import { MemoriaRepositorio } from '@/nuvem/repositorio'
import { limparLocal } from '@/nuvem/sair'
import { contarPendentes, estadoInicial } from '@/nuvem/sincronizar'

const pronta: FotoPronta = {
  grande: new Uint8Array([0xff, 0xd8, 1]),
  mini: new Uint8Array([0xff, 0xd8, 2]),
  largura: 1200,
  altura: 1600,
}
const DADOS = { conta: 'ana', data: '2027-02-03', pose: 'frente' } as const

const arquivos = async () =>
  (
    await Filesystem.readdir({ path: 'fotos', directory: Directory.Data }).catch(() => ({
      files: [],
    }))
  ).files.map((f) => f.name)

beforeEach(async () => {
  await apagarFotosDaConta('ana')
  await apagarFotosDaConta('bia')
  await apagarTudo()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('fotos só no celular', () => {
  it('guarda a foto e a miniatura na pasta do app', async () => {
    const foto = await guardarFoto(pronta, DADOS)
    expect((await arquivos()).sort()).toEqual([`${foto.id}-mini.jpg`, `${foto.id}.jpg`])
    expect(await fotosDaConta('ana')).toMatchObject([{ ...DADOS, largura: 1200, altura: 1600 }])
    expect(await enderecoDaFoto(foto.id, true)).toBe('data:image/jpeg;base64,/9gC')
  })

  it('uma conta nunca vê as fotos da outra', async () => {
    await guardarFoto(pronta, DADOS)
    expect(await fotosDaConta('bia')).toEqual([])
    expect(await fotosDaConta(null)).toEqual([])
  })

  it('não entra no backup nem na fila da nuvem', async () => {
    const estado = estadoInicial('ana')
    await db.sync.put(estado)
    const foto = await guardarFoto(pronta, DADOS)
    await mudarFoto(foto.id, { data: '2027-02-04', pose: 'lado' })
    expect(TABELAS_SINCRONIZADAS).not.toContain('fotos')
    expect(await contarPendentes(db, estado)).toBe(0)
    await apagarFoto(foto.id)
    expect(await contarPendentes(db, estado)).toBe(0)
    expect(await db.exclusoes.count()).toBe(0)
    await guardarFoto(pronta, DADOS)
    const backup = await exportarBackup()
    expect(Object.keys(backup)).not.toContain('fotos')
    expect(JSON.stringify(backup)).not.toMatch(/frente|foto/i)
  })

  it('registro sem arquivo some da lista, sem erro', async () => {
    const foto = await guardarFoto(pronta, DADOS)
    await apagarArquivos(foto.id)
    expect(await fotosDaConta('ana')).toEqual([])
    expect(await db.fotos.count()).toBe(1)
  })

  it('sem espaço não deixa registro nem arquivo pela metade', async () => {
    const semLugar = {
      length: 3,
      subarray: () => {
        throw new Error('ENOSPC')
      },
    } as unknown as Uint8Array
    await expect(guardarFoto({ ...pronta, grande: semLugar }, DADOS)).rejects.toThrow(
      'Falta espaço no celular para guardar a foto.',
    )
    expect(await db.fotos.count()).toBe(0)
    expect(await arquivos()).toEqual([])
  })
})

describe('fotos e a conta', () => {
  it('sair e trocar de conta mantêm as fotos no celular', async () => {
    await guardarFoto(pronta, DADOS)
    await limparLocal()
    await apagarTudoDe(db)
    expect(await fotosDaConta('ana')).toHaveLength(1)
  })

  it('excluir a conta apaga só as fotos dela', async () => {
    const minha = await guardarFoto(pronta, DADOS)
    const outra = await guardarFoto(pronta, { ...DADOS, conta: 'bia' })
    await excluirConta(
      { uid: 'ana', nome: 'Ana', email: 'ana@exemplo.com', foto: null, provedor: 'email' },
      'segredo123',
      {
        repo: new MemoriaRepositorio(),
        reautenticar: async () => undefined,
        sair: async () => undefined,
      },
    )
    expect(await db.fotos.toCollection().primaryKeys()).toEqual([outra.id])
    expect(await arquivos()).not.toContain(`${minha.id}.jpg`)
    expect(await arquivos()).toContain(`${outra.id}.jpg`)
  })
})

describe('preparar a foto', () => {
  const telas: [number, number, number][] = []

  function navegadorFalso(largura: number, altura: number, abre = true) {
    telas.length = 0
    vi.stubGlobal(
      'Image',
      class {
        src = ''
        naturalWidth = largura
        naturalHeight = altura
        decode = () => (abre ? Promise.resolve() : Promise.reject(new Error('formato')))
      },
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: () => undefined,
    } as unknown as RenderingContext)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
      this: HTMLCanvasElement,
      pronto,
      tipo,
      qualidade,
    ) {
      telas.push([this.width, this.height, qualidade as number])
      pronto({ arrayBuffer: async () => pronta.grande.buffer, type: tipo } as unknown as Blob)
    })
  }

  it('redesenha em 1.600 px e 320 px, e guarda só o redesenho', async () => {
    navegadorFalso(4000, 3000)
    const nova = await prepararFoto('blob:original')
    expect(telas).toEqual([
      [1600, 1200, 0.85],
      [320, 240, 0.8],
    ])
    expect(nova).toMatchObject({ largura: 1600, altura: 1200 })
    const foto = await guardarFoto(nova, DADOS)
    const { data } = await Filesystem.readFile({
      path: caminhoDaFoto(foto.id),
      directory: Directory.Data,
    })
    expect(data).toBe('/9gB')
  })

  it('formato que o celular não abre vira aviso', async () => {
    navegadorFalso(10, 10, false)
    await expect(prepararFoto('blob:heic')).rejects.toBeInstanceOf(FotoInvalida)
    expect(new FotoInvalida().message).toBe('Não deu para usar esta foto.')
  })
})
