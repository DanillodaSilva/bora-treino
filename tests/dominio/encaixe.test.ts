import { diasLivres, gruposPrincipais, treinoPerdido, type EntradaEncaixe } from '@/dominio/encaixe'
import { montarFichaPronta } from '@/dominio/fichasProntas'
import { FICHAS_PRONTAS } from '@/fichas/prontas'
import { montarFicha } from '@/importacao/tipos'
import type { DataISO, DiaSemana } from '@/tipos'

const [SEG, TER, QUA, QUI, SEX, SAB, DOM] = [7, 8, 9, 10, 11, 12, 13].map(
  (d) => `2026-12-${String(d).padStart(2, '0')}`,
)

function semana(id: string, dias: DiaSemana[], hoje: DataISO, feitos: [DataISO, number | null][]) {
  const pronta = FICHAS_PRONTAS.find((f) => f.id === id)!
  const { treinos, exercicios } = montarFicha(
    montarFichaPronta(pronta, dias, 'intermediario'),
    'pronta',
    SEG,
  )
  const entrada: EntradaEncaixe = {
    treinos,
    exercicios: Object.fromEntries(
      treinos.map((t) => [t.id, exercicios.filter((e) => e.treinoId === t.id)]),
    ),
    sessoes: feitos.map(([data, i]) => ({
      data,
      status: 'concluida' as const,
      treinoId: i === null ? null : treinos[i].id,
    })),
    diasPorSemana: dias.length,
    hoje,
  }
  return { entrada, treinos }
}

const abc = (hoje: DataISO, feitos: [DataISO, number | null][]) =>
  semana('abc-3', [1, 2, 3], hoje, feitos)

describe('músculos principais', () => {
  it('soma 3 séries ou mais e deixa de fora os secundários', () => {
    expect(
      gruposPrincipais([
        { grupo: 'peito', series: 2 },
        { grupo: 'peito', series: 1 },
        { grupo: 'triceps', series: 2 },
        { grupo: 'panturrilha', series: 4 },
      ]),
    ).toEqual(['peito'])
  })
})

describe('treino perdido', () => {
  it('pernas de quarta cabe na quinta', () => {
    const { entrada } = abc(QUI, [
      [SEG, 0],
      [TER, 1],
    ])
    const r = treinoPerdido(entrada)
    expect([r?.treino.letra, r?.de, r?.sugestao]).toEqual(['C', QUA, QUI])
  })

  it('superior de segunda vai para sábado: quarta fica ao lado da quinta', () => {
    const { entrada } = semana('superior-inferior-4', [1, 2, 4, 5], TER, [])
    const r = treinoPerdido(entrada)
    expect([r?.treino.letra, r?.sugestao]).toEqual(['A', SAB])
    expect(r?.candidatos.map((c) => c.data)).toEqual([QUA, SAB, DOM])
    expect(r?.candidatos.map((c) => c.conflito !== null)).toEqual([true, false, true])
  })

  it('corpo todo em dias alternados não tem onde caber', () => {
    const { entrada } = semana('corpo-todo-3', [1, 3, 5], QUI, [[SEG, 0]])
    expect(treinoPerdido(entrada)).toBeNull()
  })

  it('não sugere com a meta batida, com treino aberto ou com check-in no dia', () => {
    const feitos: [DataISO, number | null][] = [
      [SEG, 0],
      [TER, 1],
    ]
    const { entrada } = abc(QUI, feitos)
    expect(treinoPerdido({ ...entrada, diasPorSemana: 2 })).toBeNull()
    expect(
      treinoPerdido({
        ...entrada,
        sessoes: [...entrada.sessoes, { data: QUI, status: 'em_andamento', treinoId: null }],
      }),
    ).toBeNull()
    expect(treinoPerdido(abc(QUI, [...feitos, [QUA, null]]).entrada)).toBeNull()
  })

  it('treino feito em outro dia da semana não falta', () => {
    const { entrada } = abc(SEX, [
      [SEG, 0],
      [TER, 1],
      [QUI, 2],
    ])
    expect(treinoPerdido({ ...entrada, diasPorSemana: 4 })).toBeNull()
  })

  it('só conta a partir do dia em que a ficha foi criada', () => {
    const { entrada } = abc(QUI, [])
    expect(treinoPerdido({ ...entrada, desde: QUA })?.treino.letra).toBe('C')
    expect(treinoPerdido({ ...entrada, desde: QUI })).toBeNull()
  })

  it('dois perdidos: primeiro o mais antigo, depois o outro', () => {
    const { entrada, treinos } = abc(QUI, [[SEG, 0]])
    expect(treinoPerdido(entrada)?.treino.letra).toBe('B')
    const trocas = [{ de: TER, para: QUI, treinoId: treinos[1].id, em: '1' }]
    const r = treinoPerdido({ ...entrada, trocas })
    expect([r?.treino.letra, r?.sugestao]).toEqual(['C', SEX])
  })

  it('"deixar pra lá" some com a sugestão daquele dia, não dos outros', () => {
    const { entrada, treinos } = semana('superior-inferior-4', [1, 2, 4, 5], SAB, [
      [TER, 1],
      [SEX, 1],
    ])
    const trocas = [{ de: SEG, para: null, treinoId: treinos[0].id, em: '1' }]
    expect(treinoPerdido(entrada)?.de).toBe(SEG)
    expect(treinoPerdido({ ...entrada, trocas })?.de).toBe(QUI)
  })

  it('encaixei na sexta e não fiz: no sábado sugere de novo', () => {
    const { entrada, treinos } = abc(SAB, [
      [SEG, 0],
      [TER, 1],
    ])
    const trocas = [{ de: QUA, para: SEX, treinoId: treinos[2].id, em: '1' }]
    const r = treinoPerdido({ ...entrada, trocas })
    expect([r?.de, r?.planejado, r?.sugestao]).toEqual([QUA, SEX, SAB])
  })

  it('no domingo, só o próprio domingo é candidato', () => {
    const { entrada } = abc(DOM, [
      [SEG, 0],
      [TER, 1],
    ])
    expect(treinoPerdido(entrada)?.candidatos.map((c) => c.data)).toEqual([DOM])
  })
})

describe('dias livres', () => {
  it('ao mudar um treino de dia, ele não conta como vizinho de si mesmo', () => {
    const { entrada, treinos } = abc(TER, [[SEG, 0]])
    expect(diasLivres(entrada, treinos[2].id, QUA)).toEqual(
      [QUI, SEX, SAB, DOM].map((data) => ({ data, conflito: null })),
    )
  })
})
