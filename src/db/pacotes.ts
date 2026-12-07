import type { Id, Serie } from '@/tipos'
import { db, novoId } from './banco'

const emAndamento = new Set<Id>()

export function lerPacote(texto: string): Serie[] {
  return JSON.parse(texto) as Serie[]
}

export async function empacotar(ids: Id[]): Promise<void> {
  const novos = ids.filter((id) => !emAndamento.has(id))
  if (!novos.length) return
  novos.forEach((id) => emAndamento.add(id))
  try {
    await db.transaction('rw', db.sessoes, db.series, db.pacotes, async () => {
      const sessoes = await db.sessoes.bulkGet(novos)
      const validas = novos.filter(
        (_, i) => sessoes[i]?.status === 'concluida' && sessoes[i]?.tipo === 'completa',
      )
      if (!validas.length) return
      const series = await db.series.where('sessaoId').anyOf(validas).toArray()
      const porSessao = new Map<Id, Serie[]>(validas.map((id) => [id, []]))
      for (const s of series) porSessao.get(s.sessaoId)?.push(s)
      await db.pacotes.bulkPut(
        [...porSessao].map(([sessaoId, lista]) => ({
          sessaoId,
          versao: novoId(),
          series: JSON.stringify(lista),
        })),
      )
    })
  } finally {
    novos.forEach((id) => emAndamento.delete(id))
  }
}
