import { lerTempo } from '@/importacao/normalizar'
import { db } from './banco'
import { sessaoEmAndamento } from './repositorios'

const MARCA = 'bora-fichas-tempo'

export async function converterFichasComTempo(): Promise<number> {
  return db.transaction('rw', db.exercicios, async () => {
    let convertidos = 0
    for (const e of await db.exercicios.toArray()) {
      const faixa = e.tipo === 'tempo' ? null : lerTempo(e.repsTexto)
      if (!faixa) continue
      convertidos++
      await db.exercicios.update(e.id, {
        tipo: 'tempo',
        ...faixa,
        repsMin: null,
        repsMax: null,
        repsTexto: null,
      })
    }
    return convertidos
  })
}

export async function converterFichasUmaVez(): Promise<void> {
  if (localStorage.getItem(MARCA) || (await sessaoEmAndamento())) return
  await converterFichasComTempo()
  localStorage.setItem(MARCA, '1')
}
