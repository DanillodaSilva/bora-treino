import type { Foto, Id } from '@/tipos'
import { apagarArquivos, gravarArquivos, idsComArquivo, type FotoPronta } from '@/nativo/fotos'
import { db, novoId } from './banco'

export async function fotosDaConta(conta: string | null): Promise<Foto[]> {
  const fotos = await db.fotos.filter((f) => f.conta === conta).toArray()
  if (!fotos.length) return []
  const comArquivo = await idsComArquivo()
  return fotos.filter((f) => comArquivo.has(f.id))
}

export async function guardarFoto(
  pronta: FotoPronta,
  dados: Pick<Foto, 'conta' | 'data' | 'pose'>,
): Promise<Foto> {
  const foto: Foto = {
    id: novoId(),
    ...dados,
    largura: pronta.largura,
    altura: pronta.altura,
    criadaEm: new Date().toISOString(),
  }
  await gravarArquivos(foto.id, pronta)
  try {
    await db.fotos.add(foto)
  } catch (e) {
    await apagarArquivos(foto.id)
    throw e
  }
  return foto
}

export async function mudarFoto(id: Id, mudanca: Pick<Foto, 'data' | 'pose'>): Promise<void> {
  await db.fotos.update(id, mudanca)
}

export async function apagarFoto(id: Id): Promise<void> {
  await apagarArquivos(id)
  await db.fotos.delete(id)
}

export async function apagarFotosDaConta(conta: string): Promise<void> {
  const ids = await db.fotos.where('conta').equals(conta).primaryKeys()
  for (const id of ids) await apagarFoto(id)
}
