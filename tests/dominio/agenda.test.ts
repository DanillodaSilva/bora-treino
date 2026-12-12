import { estadoDoDia, mapaConstancia, resumoDoMes } from '@/dominio/estatisticas'
import { agendaDeLembretes } from '@/dominio/lembretes'
import { humorDa } from '@/dominio/mascote'
import { progressoMissoes } from '@/dominio/missoes'
import { agendaDaData, criarAgenda, temTreinoNaData, treinosDoDia } from '@/dominio/plano'
import { acrescentaTroca, anteciparTroca, unirTrocas } from '@/dominio/trocas'
import { diaSemana, somarDias } from '@/dominio/datas'
import { acrescentaAlgo, mesclarPerfil } from '@/nuvem/mesclarPerfil'
import type { DiaSemana, TrocaDeDia } from '@/tipos'

const SEG = '2026-12-07'
const QUA = '2026-12-09'
const QUI = '2026-12-10'
const SEX = '2026-12-11'
const SAB = '2026-12-12'

const treinos = [
  { id: 'a', letra: 'A', nome: 'Empurrar', dias: [1] as DiaSemana[], ordem: 0 },
  { id: 'b', letra: 'B', nome: 'Puxar', dias: [2] as DiaSemana[], ordem: 1 },
  { id: 'c', letra: 'C', nome: 'Pernas', dias: [3] as DiaSemana[], ordem: 2 },
]
const troca = (para: string | null, em = '2026-12-09T20:00:00.000Z'): TrocaDeDia => ({
  de: QUA,
  para,
  treinoId: 'c',
  em,
})
const letras = (trocas: TrocaDeDia[], data: string) =>
  agendaDaData(treinos, trocas, data).map((t) => t.letra)

describe('agendaDaData', () => {
  it('sem trocas é igual ao dia da semana', () => {
    for (let i = 0; i < 14; i++) {
      const data = somarDias(SEG, i)
      expect(agendaDaData(treinos, undefined, data)).toEqual(treinosDoDia(treinos, diaSemana(data)))
    }
  })

  it('C de quarta passa para sexta, e só nesta semana', () => {
    const trocas = [troca(SEX)]
    expect(letras(trocas, QUA)).toEqual([])
    expect(letras(trocas, SEX)).toEqual(['C'])
    expect(letras(trocas, somarDias(QUA, 7))).toEqual(['C'])
    expect(letras(trocas, somarDias(SEX, 7))).toEqual([])
    expect(criarAgenda(treinos, trocas)(SEX)[0].troca?.de).toBe(QUA)
  })

  it('deixar pra lá não tira o treino do dia', () => {
    expect(letras([troca(null)], QUA)).toEqual(['C'])
  })

  it('a troca mais nova vale, e voltar ao dia original desfaz', () => {
    const trocas = [troca(SEX), troca(QUA, '2026-12-09T21:00:00.000Z')]
    expect(letras(trocas, QUA)).toEqual(['C'])
    expect(letras(trocas, SEX)).toEqual([])
    expect(criarAgenda(treinos, trocas)(QUA)[0].troca).toBeNull()
  })

  it('ignora troca de treino de outra ficha e de dia que saiu da ficha', () => {
    expect(letras([{ ...troca(SEX), treinoId: 'x' }], SEX)).toEqual([])
    const mudou = treinos.map((t) => (t.id === 'c' ? { ...t, dias: [4] as DiaSemana[] } : t))
    expect(agendaDaData(mudou, [troca(SEX)], SEX)).toEqual([])
    expect(agendaDaData(mudou, [troca(SEX)], QUI)).toHaveLength(1)
  })
})

describe('a mesma resposta em todo lugar', () => {
  const trocas = [troca(SEX)]

  it('calendário e mapa: quarta vira descanso e sexta vira planejado', () => {
    const tem = temTreinoNaData(treinos, trocas)
    expect(estadoDoDia(QUA, QUI, new Set(), tem)).toBe('descanso')
    expect(estadoDoDia(SEX, QUI, new Set(), tem)).toBe('futuro')
    expect(estadoDoDia(SEX, SAB, new Set(), tem)).toBe('perdido')
    const mapa = mapaConstancia([], treinos, SAB, 1, undefined, trocas)
    expect(mapa.find((d) => d.data === QUA)?.estado).toBe('descanso')
    expect(mapa.find((d) => d.data === SEX)?.estado).toBe('perdido')
  })

  it('aderência do mês: a troca não cria treino a mais', () => {
    const feita = {
      id: 's',
      data: SEX,
      tipo: 'completa' as const,
      status: 'concluida' as const,
      inicio: null,
      fim: null,
    }
    expect(resumoDoMes([feita], treinos, SEG, SEX, SEG, trocas).aderencia).toBe(33)
  })

  it('lembrete sai da quarta e aparece na sexta', () => {
    const lista = agendaDeLembretes({
      hora: '18:00',
      dias: [3],
      treinos,
      trocas,
      sessoes: [],
      nome: 'Dan',
      nomeCapi: 'Capi',
      agora: new Date(2026, 11, 9, 9, 0),
    })
    expect(lista.map((l) => l.em.getDate())).toEqual([11, 16])
    expect(lista[0].corpo).toContain('Treino C · Pernas')
  })

  it('humor: quarta vira descanso depois da troca', () => {
    const base = {
      sessoes: [],
      series: [],
      diasPorSemana: 3,
      treinos,
      agora: new Date(2026, 11, 9, 15, 0),
    }
    expect(humorDa(base)).toBe('feliz')
    expect(humorDa({ ...base, trocas })).toBe('descanso')
  })

  it('missão "dia certo" conta o treino no dia novo', () => {
    const dados = {
      sessoes: [
        {
          id: 's',
          data: SEX,
          tipo: 'completa' as const,
          status: 'concluida' as const,
          inicio: `${SEX}T10:00:00`,
          fim: `${SEX}T11:00:00`,
        },
      ],
      series: [],
      pesagens: [],
      treinos,
      diasPorSemana: 3,
    }
    const atual = (d: typeof dados & { trocas?: TrocaDeDia[] }) =>
      progressoMissoes(SEG, ['dia-certo'], d)[0].atual
    expect(atual(dados)).toBe(0)
    expect(atual({ ...dados, trocas })).toBe(1)
  })
})

describe('guardar e juntar trocas', () => {
  it('guarda uma por dia e treino, a mais nova, por 400 dias', () => {
    const velha = { ...troca(SEX), de: '2025-01-01' }
    const nova = troca(SAB, '2026-12-10T08:00:00.000Z')
    expect(unirTrocas([velha, troca(SEX)], [nova])).toEqual([nova])
  })

  it('a mesma troca em dois celulares: fica a mais nova, dos dois lados', () => {
    const nova = troca(SAB, '2026-12-10T08:00:00.000Z')
    const a = { trocasDeDia: [troca(SEX)] }
    const b = { trocasDeDia: [nova] }
    expect(mesclarPerfil(a, b).trocasDeDia).toEqual([nova])
    expect(mesclarPerfil(b, a).trocasDeDia).toEqual([nova])
    expect(acrescentaAlgo(a, mesclarPerfil(a, b))).toBe(true)
    expect(acrescentaAlgo(b, mesclarPerfil(a, b))).toBe(false)
    expect(acrescentaTroca(undefined, [nova])).toBe(true)
  })

  it('treinei antes do dia encaixado: a troca vem para o dia do treino', () => {
    expect(anteciparTroca([troca(SEX)], 'c', QUI, 'x')).toEqual({ ...troca(QUI), em: 'x' })
    expect(anteciparTroca([troca(SEX)], 'c', SEX, 'x')).toBeNull()
    expect(anteciparTroca([troca(SEX)], 'a', QUI, 'x')).toBeNull()
    expect(anteciparTroca([troca(null)], 'c', QUI, 'x')).toBeNull()
    expect(anteciparTroca([troca(SEX)], 'c', somarDias(QUI, -7), 'x')).toBeNull()
  })
})
