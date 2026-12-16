import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

export const PASTA = 'Bora'

export function paraBase64(bytes: Uint8Array): string {
  let binario = ''
  const passo = 0x8000
  for (let i = 0; i < bytes.length; i += passo) {
    binario += String.fromCharCode(...bytes.subarray(i, i + passo))
  }
  return btoa(binario)
}

export function baixarNoNavegador(nome: string, bytes: Uint8Array, tipo: string) {
  const copia = new Uint8Array(bytes)
  const url = URL.createObjectURL(new Blob([copia], { type: tipo }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function salvarECompartilhar(
  nome: string,
  bytes: Uint8Array,
  tipo = 'application/pdf',
  titulo = nome,
): Promise<'compartilhado' | 'baixado'> {
  if (!Capacitor.isNativePlatform()) {
    baixarNoNavegador(nome, bytes, tipo)
    return 'baixado'
  }
  const { uri } = await Filesystem.writeFile({
    path: `${PASTA}/${nome}`,
    data: paraBase64(bytes),
    directory: Directory.Documents,
    recursive: true,
  })
  try {
    await Share.share({ title: titulo, url: uri, dialogTitle: titulo })
  } catch {
    return 'baixado'
  }
  return 'compartilhado'
}

export async function compartilharImagem(
  nome: string,
  bytes: Uint8Array,
  texto: string,
  titulo = 'Compartilhar resumo',
): Promise<'compartilhado' | 'baixado'> {
  if (!Capacitor.isNativePlatform()) {
    baixarNoNavegador(nome, bytes, 'image/png')
    return 'baixado'
  }
  const { uri } = await Filesystem.writeFile({
    path: nome,
    data: paraBase64(bytes),
    directory: Directory.Cache,
  })
  try {
    await Share.share({ text: texto, files: [uri], dialogTitle: titulo })
  } catch (e) {
    if (!/cancel/i.test(e instanceof Error ? e.message : String(e))) throw e
  }
  return 'compartilhado'
}
