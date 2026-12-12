import { duplicadasDaSaude, pesagensParaGravar, type PesoLido } from '@/dominio/saude'
import type { DataISO } from '@/tipos'
import { db } from './banco'

export async function importarPesos(lidos: PesoLido[]): Promise<number> {
  return db.transaction('rw', db.pesagens, db.perfil, async () => {
    const perfil = await db.perfil.get('perfil')
    if (!perfil) return 0
    const pesagens = await db.pesagens.toArray()
    const novas = pesagensParaGravar(lidos, pesagens, perfil.saudeIgnorados ?? [])
    const repetidas = duplicadasDaSaude(pesagens)
    if (repetidas.length) await db.pesagens.bulkDelete(repetidas)
    if (novas.length) await db.pesagens.bulkPut(novas)
    return novas.length
  })
}

export async function gravarPassos(
  passos: { data: DataISO; total: number }[],
  lidoEm: string,
): Promise<void> {
  await db.transaction('rw', db.passos, async () => {
    await db.passos.clear()
    await db.passos.bulkPut(passos.map(({ data, total }) => ({ data, total, lidoEm })))
  })
}

export async function apagarPassos(): Promise<void> {
  await db.passos.clear()
}
