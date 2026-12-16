import type { Serie } from '@/tipos'
import { comAjuste } from './corpoNaSerie'
import { formatoDaSerie } from './formatoSerie'
import { valorNaUnidade } from './unidades'

const segundo = (iso: string | null) => (iso ? Math.floor(Date.parse(iso) / 1000) : -Infinity)

function maisRecente(a: Serie, b: Serie): boolean {
  const [quandoA, quandoB] = [segundo(a.feitaEm), segundo(b.feitaEm)]
  return quandoA === quandoB ? a.ordem > b.ordem : quandoA > quandoB
}

function valoresDe(marcada: Serie, pendente: Serie): Partial<Serie> {
  const formato = formatoDaSerie(marcada)
  if (formato === 'corpo') {
    const ajuste = valorNaUnidade(marcada, 'corpo')
    return { ...comAjuste(pendente, marcada.corpoKg ?? null, ajuste), reps: marcada.reps }
  }
  const carga = { cargaKg: marcada.cargaKg, placas: marcada.placas ?? null }
  return formato === 'tempo'
    ? { ...carga, segundos: marcada.segundos }
    : { ...carga, reps: marcada.reps }
}

export function repetirUltima(
  marcada: Serie,
  daSessao: readonly Serie[],
): { id: string; valores: Partial<Serie> }[] {
  const outras = daSessao.filter(
    (s) =>
      s.id !== marcada.id &&
      s.chave === marcada.chave &&
      s.ordemExercicio === marcada.ordemExercicio,
  )
  if (!marcada.feita || outras.some((s) => s.feita && maisRecente(s, marcada))) return []
  return outras
    .filter((s) => !s.feita && !s.editada && formatoDaSerie(s) === formatoDaSerie(marcada))
    .map((s) => ({ id: s.id, valores: valoresDe(marcada, s) }))
}
