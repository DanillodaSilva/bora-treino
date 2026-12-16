import { Camera, MediaTypeSelection, type MediaResult } from '@capacitor/camera'
import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { LADO_DA_FOTO } from '@/dominio/fotos'
import { FotoInvalida } from './fotos'

export type OrigemDaFoto = 'camera' | 'galeria'

export interface FotoEscolhida {
  url: string
  soltar: () => Promise<void>
}

export class SemPermissao extends Error {}

const ABERTA = 'bora-camera-aberta'
const CANCELADOS = ['OS-PLUG-CAMR-0006', 'OS-PLUG-CAMR-0013', 'OS-PLUG-CAMR-0020']
const SEM_PERMISSAO = ['OS-PLUG-CAMR-0003', 'OS-PLUG-CAMR-0005']
const PASTA_DO_APP = /\/app\.bora\.treino\/(cache|files)\//
const TEMPORARIO = /^(PIC_|IMG_|edit_|[0-9a-f]{8}-[0-9a-f-]{27}\.)/i

const OPCOES = {
  quality: 92,
  targetWidth: LADO_DA_FOTO * 1.5,
  targetHeight: LADO_DA_FOTO * 1.5,
  correctOrientation: true,
}

export async function apagarTemporarios(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  const directory = Directory.Cache
  const { files } = await Filesystem.readdir({ path: '', directory }).catch(() => ({ files: [] }))
  await Promise.all(
    files
      .filter((f) => f.type === 'file' && TEMPORARIO.test(f.name))
      .map((f) => Filesystem.deleteFile({ path: f.name, directory }).catch(() => undefined)),
  )
}

async function soltar({ uri, webPath }: MediaResult) {
  if (webPath?.startsWith('blob:')) URL.revokeObjectURL(webPath)
  if (uri && Capacitor.isNativePlatform() && PASTA_DO_APP.test(uri)) {
    const path = uri.startsWith('file:') ? uri : `file://${uri}`
    await Filesystem.deleteFile({ path }).catch(() => undefined)
  }
  await apagarTemporarios()
}

export async function pegarFoto(origem: OrigemDaFoto): Promise<FotoEscolhida | null> {
  localStorage.setItem(ABERTA, '1')
  try {
    const foto =
      origem === 'camera'
        ? await Camera.takePhoto({ ...OPCOES, saveToGallery: false, editable: 'no' })
        : (
            await Camera.chooseFromGallery({
              ...OPCOES,
              mediaType: MediaTypeSelection.Photo,
              allowMultipleSelection: false,
              limit: 1,
            })
          ).results[0]
    if (!foto) return null
    if (!foto.webPath) throw new FotoInvalida()
    return { url: foto.webPath, soltar: () => soltar(foto) }
  } catch (e) {
    await apagarTemporarios()
    const codigo = (e as { code?: string }).code ?? ''
    if (CANCELADOS.includes(codigo) || /cancel/i.test(String((e as Error).message))) return null
    if (SEM_PERMISSAO.includes(codigo)) throw new SemPermissao()
    throw e instanceof FotoInvalida ? e : new FotoInvalida()
  } finally {
    localStorage.removeItem(ABERTA)
  }
}

export function fotoInterrompida(): boolean {
  const ficou = localStorage.getItem(ABERTA) !== null
  localStorage.removeItem(ABERTA)
  return ficou
}
