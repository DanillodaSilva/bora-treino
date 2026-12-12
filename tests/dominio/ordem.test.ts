import { describe, expect, it } from 'vitest'
import { avisoDescanso } from '@/dominio/descanso'
import { depoisDeMarcar, normalizarConjuntos, ordemDeExecucao } from '@/dominio/ordem'

function bloco(
  nome: string,
  series: number,
  descansoSeg: number | null = null,
  conjunto: string | null = 'x',
  feitas = 0,
) {
  return {
    nome,
    conjunto,
    descansoSeg,
    series: Array.from({ length: series }, (_, i) => ({
      id: `${nome}${i + 1}`,
      feita: i < feitas,
    })),
  }
}
const ids = (blocos: ReturnType<typeof bloco>[]) => ordemDeExecucao(blocos).map((p) => p.serie.id)

describe('ordem de execução', () => {
  it('intercala as rodadas do bi-set', () => {
    expect(ids([bloco('A', 3), bloco('B', 2)])).toEqual(['A1', 'B1', 'A2', 'B2', 'A3'])
  })

  it('exercícios sozinhos seguem um depois do outro', () => {
    expect(ids([bloco('A', 2, null, null), bloco('B', 2, null, null)])).toEqual([
      'A1',
      'A2',
      'B1',
      'B2',
    ])
  })

  it('o tri-set alterna os três', () => {
    expect(ids([bloco('A', 2), bloco('B', 1), bloco('C', 2), bloco('D', 1, null, null)])).toEqual([
      'A1',
      'B1',
      'C1',
      'A2',
      'C2',
      'D1',
    ])
  })
})

describe('descanso', () => {
  it('não descansa no meio da rodada', () => {
    const r = depoisDeMarcar([bloco('A', 3, 60), bloco('B', 3, 90)], 'A1')
    expect(r.descansoSeg).toBeNull()
    expect(r.proxima?.serie.id).toBe('B1')
  })

  it('no fim da rodada usa o maior descanso', () => {
    const r = depoisDeMarcar([bloco('A', 3, 60, 'x', 1), bloco('B', 3, 90)], 'B1')
    expect(r.descansoSeg).toBe(90)
    expect(r.proxima?.serie.id).toBe('A2')
  })

  it('sem descanso na ficha usa 90 e ignora o nulo quando há outro', () => {
    expect(depoisDeMarcar([bloco('A', 1, null, null)], 'A1').descansoSeg).toBe(90)
    expect(depoisDeMarcar([bloco('A', 1, null, 'x', 1), bloco('B', 1, 45)], 'B1').descansoSeg).toBe(
      45,
    )
  })

  it('a série que sobra segue com o próprio descanso', () => {
    const r = depoisDeMarcar([bloco('A', 4, 60, 'x', 2), bloco('B', 2, 120, 'x', 2)], 'A3')
    expect(r.descansoSeg).toBe(60)
    expect(r.proxima?.serie.id).toBe('A4')
  })

  it('o aviso segue a ordem das rodadas', () => {
    const blocos = [bloco('Supino', 2, 60, 'x', 1), bloco('Remada', 2, 90)]
    expect(avisoDescanso(blocos, 'Remada1').texto).toBe('Próxima: série 2 de 2 do Supino')
  })
})

describe('normalizarConjuntos', () => {
  const e = (nome: string, conjunto: string | null) => ({ nome, conjunto })

  it('mantém dois ou três seguidos', () => {
    const lista = [e('A', 'x'), e('B', 'x'), e('C', null)]
    expect(normalizarConjuntos(lista)).toEqual(lista)
  })

  it.each([
    ['separados por outro', [e('A', 'x'), e('C', null), e('B', 'x')]],
    ['sobrou só um', [e('A', 'x'), e('B', null)]],
    ['passou de três', [e('A', 'x'), e('B', 'x'), e('C', 'x'), e('D', 'x')]],
  ])('desfaz quando %s', (_, lista) => {
    expect(normalizarConjuntos(lista).every((x) => x.conjunto === null)).toBe(true)
  })
})
