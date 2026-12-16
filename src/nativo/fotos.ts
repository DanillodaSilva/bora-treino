import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { LADO_DA_FOTO, LADO_DA_MINIATURA, tamanhoReduzido } from '@/dominio/fotos'
import type { Id } from '@/tipos'
import { baixarNoNavegador, paraBase64 } from './arquivos'

const PASTA = 'fotos'
const PASTA_DAS_COPIAS = 'copias'
const ESPERA_DA_COPIA = 120_000

export const caminhoDaFoto = (id: Id, mini = false) => `${PASTA}/${id}${mini ? '-mini' : ''}.jpg`

export class FotoInvalida extends Error {
  constructor() {
    super('Não deu para usar esta foto.')
  }
}

export class SemEspaco extends Error {
  constructor() {
    super('Falta espaço no celular para guardar a foto.')
  }
}

export interface FotoPronta {
  grande: Uint8Array
  mini: Uint8Array
  largura: number
  altura: number
}

async function abrirImagem(url: string): Promise<HTMLImageElement> {
  const imagem = new Image()
  imagem.src = url
  try {
    await imagem.decode()
  } catch {
    throw new FotoInvalida()
  }
  if (!imagem.naturalWidth || !imagem.naturalHeight) throw new FotoInvalida()
  return imagem
}

async function redesenhar(imagem: HTMLImageElement, maximo: number, qualidade: number) {
  const tamanho = tamanhoReduzido(imagem.naturalWidth, imagem.naturalHeight, maximo)
  const canvas = document.createElement('canvas')
  canvas.width = tamanho.largura
  canvas.height = tamanho.altura
  const tela = canvas.getContext('2d')
  if (!tela) throw new FotoInvalida()
  tela.imageSmoothingQuality = 'high'
  tela.drawImage(imagem, 0, 0, tamanho.largura, tamanho.altura)
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', qualidade))
  canvas.width = 0
  canvas.height = 0
  if (!blob) throw new FotoInvalida()
  return { bytes: new Uint8Array(await blob.arrayBuffer()), ...tamanho }
}

export async function prepararFoto(url: string): Promise<FotoPronta> {
  const imagem = await abrirImagem(url)
  const grande = await redesenhar(imagem, LADO_DA_FOTO, 0.85)
  const mini = await redesenhar(imagem, LADO_DA_MINIATURA, 0.8)
  return {
    grande: grande.bytes,
    mini: mini.bytes,
    largura: grande.largura,
    altura: grande.altura,
  }
}

async function apagarArquivo(path: string, directory?: Directory) {
  await Filesystem.deleteFile({ path, directory }).catch(() => undefined)
}

export async function gravarArquivos(id: Id, foto: FotoPronta): Promise<void> {
  try {
    for (const [mini, bytes] of [
      [true, foto.mini],
      [false, foto.grande],
    ] as const)
      await Filesystem.writeFile({
        path: caminhoDaFoto(id, mini),
        data: paraBase64(bytes),
        directory: Directory.Data,
        recursive: true,
      })
  } catch {
    await apagarArquivos(id)
    throw new SemEspaco()
  }
}

export async function apagarArquivos(id: Id): Promise<void> {
  await apagarArquivo(caminhoDaFoto(id), Directory.Data)
  await apagarArquivo(caminhoDaFoto(id, true), Directory.Data)
}

export async function idsComArquivo(): Promise<Set<Id>> {
  const { files } = await Filesystem.readdir({ path: PASTA, directory: Directory.Data }).catch(
    () => ({ files: [] }),
  )
  const nomes = new Set(files.map((f) => f.name))
  return new Set(
    [...nomes]
      .filter((n) => n.endsWith('-mini.jpg'))
      .map((n) => n.slice(0, -'-mini.jpg'.length))
      .filter((id) => nomes.has(`${id}.jpg`)),
  )
}

async function lerBase64(id: Id, mini: boolean): Promise<string> {
  const { data } = await Filesystem.readFile({
    path: caminhoDaFoto(id, mini),
    directory: Directory.Data,
  })
  return data as string
}

export async function enderecoDaFoto(id: Id, mini: boolean): Promise<string> {
  if (!Capacitor.isNativePlatform()) return `data:image/jpeg;base64,${await lerBase64(id, mini)}`
  const { uri } = await Filesystem.getUri({
    path: caminhoDaFoto(id, mini),
    directory: Directory.Data,
  })
  return Capacitor.convertFileSrc(uri)
}

export async function apagarCopias(): Promise<void> {
  await Filesystem.rmdir({
    path: PASTA_DAS_COPIAS,
    directory: Directory.Cache,
    recursive: true,
  }).catch(() => undefined)
}

export async function salvarCopia(id: Id, nome: string): Promise<'compartilhado' | 'baixado'> {
  const base64 = await lerBase64(id, false)
  if (!Capacitor.isNativePlatform()) {
    baixarNoNavegador(
      nome,
      Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)),
      'image/jpeg',
    )
    return 'baixado'
  }
  await apagarCopias()
  const path = `${PASTA_DAS_COPIAS}/${nome}`
  const { uri } = await Filesystem.writeFile({
    path,
    data: base64,
    directory: Directory.Cache,
    recursive: true,
  })
  try {
    await Share.share({ files: [uri], dialogTitle: 'Salvar uma cópia' })
    setTimeout(() => void apagarArquivo(path, Directory.Cache), ESPERA_DA_COPIA)
  } catch (e) {
    await apagarArquivo(path, Directory.Cache)
    if (!/cancel/i.test(e instanceof Error ? e.message : String(e))) throw e
  }
  return 'compartilhado'
}
