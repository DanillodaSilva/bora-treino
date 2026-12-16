import { describe, expect, it } from 'vitest'
import { repetirUltima } from '@/dominio/repetirUltima'
import { cargaDaSerie, valorNaUnidade } from '@/dominio/unidades'
import type { Serie, Unidade } from '@/tipos'
import casos from '../fixtures/repetir-ultima.json'

interface Linha {
  ordem: number
  cargaKg: number | null
  reps: number | null
  segundos?: number
  editada?: boolean
  feitaEm?: string
}

const CORPO = 80

function serie(l: Linha, unidade: Unidade): Serie {
  const carga = cargaDaSerie(l.cargaKg, { unidade, kgPorPlaca: 5 }, CORPO)
  return {
    id: `s${l.ordem}`,
    sessaoId: 's',
    exercicioId: null,
    nomeExercicio: 'X',
    chave: 'x',
    grupo: 'outro',
    ordemExercicio: 0,
    ordem: l.ordem,
    ...carga,
    reps: l.reps,
    ...(l.segundos && { segundos: l.segundos }),
    ...(l.editada && { editada: true }),
    feita: !!l.feitaEm,
    feitaEm: l.feitaEm ?? null,
  }
}

describe('repetirUltima', () => {
  it.each(casos)('$nome', (caso) => {
    const unidade = caso.unidade as Unidade
    const series = (caso.series as Linha[]).map((l) => serie(l, unidade))
    const marcada = serie(caso.marcada as Linha, unidade)
    const mudancas = new Map(repetirUltima(marcada, series).map((m) => [m.id, m.valores]))
    const depois = series.map((s) =>
      s.id === marcada.id ? marcada : { ...s, ...mudancas.get(s.id) },
    )
    expect(depois.map((s) => [valorNaUnidade(s, unidade), s.reps, s.segundos ?? null])).toEqual(
      caso.esperado,
    )
  })

  it('não passa para outro exercício, outro formato nem outra posição do treino', () => {
    const base = serie({ ordem: 0, cargaKg: 30, reps: 7, feitaEm: '2026-12-07T21:00:00Z' }, 'kg')
    const outra = serie({ ordem: 1, cargaKg: 10, reps: 12 }, 'kg')
    const lista = [
      base,
      { ...outra, id: 'a', chave: 'y' },
      { ...outra, id: 'b', ordemExercicio: 3 },
      { ...outra, id: 'c', segundos: 30 },
    ]
    expect(repetirUltima(base, lista)).toEqual([])
    expect(repetirUltima({ ...base, feita: false }, [base, outra])).toEqual([])
  })

  it('semana leve e quedas continuam da própria série', () => {
    const base = serie({ ordem: 0, cargaKg: 30, reps: 7, feitaEm: '2026-12-07T21:00:00Z' }, 'kg')
    const quedas = [{ cargaKg: 20, reps: 8 }]
    const outra = { ...serie({ ordem: 1, cargaKg: 10, reps: 12 }, 'kg'), leve: true }
    const [mudanca] = repetirUltima({ ...base, quedas }, [base, outra])
    expect(mudanca.valores).toEqual({ cargaKg: 30, placas: null, reps: 7 })
  })
})
