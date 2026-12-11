import { somarDias } from '@/dominio/datas'
import { ganhosPorDia } from '@/dominio/mascote'
import {
  estadoMissoes,
  IDS_MISSAO,
  MISSAO,
  progressoMissoes,
  recompensasMissoes,
  sortearMissoes,
  type DadosMissoes,
  type SemanaMissoes,
  type SerieMissao,
  type SessaoMissao,
} from '@/dominio/missoes'
import { moedasPorDia } from '@/dominio/moedas'
import type { Grupo } from '@/tipos'

const SEGUNDA = '2026-12-07'

const sessao = (id: string, data: string, extra: Partial<SessaoMissao> = {}): SessaoMissao => ({
  id,
  data,
  tipo: 'completa',
  status: 'concluida',
  inicio: `${data}T10:00:00`,
  fim: `${data}T11:00:00`,
  ...extra,
})

const series = (sessaoId: string, grupo: Grupo, n: number, cargaKg = 50): SerieMissao[] =>
  Array.from({ length: n }, (_, i) => ({
    sessaoId,
    chave: `${grupo}-${i % 2}`,
    grupo,
    cargaKg,
    reps: 10,
    feita: true,
  }))

function dados(sessoes: SessaoMissao[], lista: SerieMissao[] = []): DadosMissoes {
  return { sessoes, series: lista, pesagens: [], treinos: [], diasPorSemana: 3 }
}

describe('sorteio das missões', () => {
  const comVolume = dados([sessao('a', somarDias(SEGUNDA, -7))], series('a', 'peito', 3))

  it('a mesma semana e a mesma semente dão as mesmas 3', () => {
    expect(sortearMissoes('conta-1', SEGUNDA, comVolume)).toEqual(
      sortearMissoes('conta-1', SEGUNDA, comVolume),
    )
  })

  it('sempre sorteia 3 missões diferentes', () => {
    for (let i = 0; i < 40; i++) {
      const ids = sortearMissoes(`conta-${i}`, somarDias(SEGUNDA, 7 * i), comVolume)
      expect(ids).toHaveLength(3)
      expect(new Set(ids).size).toBe(3)
      for (const id of ids) expect(IDS_MISSAO).toContain(id)
    }
  })

  it('sem volume na semana anterior nunca sorteia volume-mais', () => {
    for (let i = 0; i < 200; i++) {
      expect(sortearMissoes(`semente-${i}`, SEGUNDA, dados([]))).not.toContain('volume-mais')
    }
  })

  it('contas diferentes podem ter missões diferentes', () => {
    const sorteios = new Set(
      Array.from({ length: 20 }, (_, i) => sortearMissoes(`c${i}`, SEGUNDA, comVolume).join()),
    )
    expect(sorteios.size).toBeGreaterThan(1)
  })
})

describe('progresso das missões', () => {
  it('pernas: 7 de quadríceps e 5 de glúteos fecham 12/12 no dia da 12ª', () => {
    const quarta = somarDias(SEGUNDA, 2)
    const d = dados(
      [sessao('a', SEGUNDA), sessao('b', quarta)],
      [...series('a', 'quadriceps', 7), ...series('b', 'gluteos', 5)],
    )
    expect(progressoMissoes(SEGUNDA, ['pernas'], d)[0]).toMatchObject({
      atual: 12,
      alvo: 12,
      concluida: true,
      concluidaEm: quarta,
    })
  })

  it('meta 3 com 2 sessões no mesmo dia e 1 em outro fica em 2/3', () => {
    const d = dados([
      sessao('a', SEGUNDA),
      sessao('b', SEGUNDA),
      sessao('c', somarDias(SEGUNDA, 1)),
    ])
    expect(progressoMissoes(SEGUNDA, ['meta'], d)[0]).toMatchObject({
      atual: 2,
      alvo: 3,
      concluida: false,
      texto: 'Treinar 3 vezes',
    })
  })

  it('cedo vale com fim às 08:59 e não às 09:00', () => {
    const fim = (h: number, m: number) => new Date(2026, 11, 8, h, m).toISOString()
    const antes = dados([sessao('a', '2026-12-08', { fim: fim(8, 59) })])
    const depois = dados([sessao('a', '2026-12-08', { fim: fim(9, 0) })])
    expect(progressoMissoes(SEGUNDA, ['cedo'], antes)[0].concluida).toBe(true)
    expect(progressoMissoes(SEGUNDA, ['cedo'], depois)[0].concluida).toBe(false)
  })

  it('volume-mais precisa passar o volume da semana anterior', () => {
    const d = dados(
      [
        sessao('a', somarDias(SEGUNDA, -7)),
        sessao('b', SEGUNDA),
        sessao('c', somarDias(SEGUNDA, 2)),
      ],
      [...series('a', 'peito', 4), ...series('b', 'peito', 2), ...series('c', 'peito', 3)],
    )
    expect(progressoMissoes(SEGUNDA, ['volume-mais'], d)[0]).toMatchObject({
      atual: 2500,
      alvo: 2000,
      concluidaEm: somarDias(SEGUNDA, 2),
    })
  })

  it('pesar conta a pesagem da semana', () => {
    const d = { ...dados([]), pesagens: [{ data: somarDias(SEGUNDA, 3) }] }
    expect(progressoMissoes(SEGUNDA, ['pesar'], d)[0].concluidaEm).toBe(somarDias(SEGUNDA, 3))
  })
})

describe('recompensas das missões', () => {
  const semana = (concluidas: (string | null)[]): SemanaMissoes => {
    const missoes = concluidas.map((data, i) => ({
      id: IDS_MISSAO[i],
      texto: '',
      atual: 0,
      alvo: 1,
      concluida: data !== null,
      concluidaEm: data,
    }))
    const todas = missoes.every((m) => m.concluida)
    return {
      inicio: SEGUNDA,
      missoes,
      todas,
      todasEm: todas ? concluidas.filter(Boolean).sort().at(-1)! : null,
    }
  }

  it('2 missões em dias diferentes dão +15 XP e +20 moedas em cada dia', () => {
    expect(recompensasMissoes([semana([SEGUNDA, '2026-12-09', null])])).toEqual([
      { data: SEGUNDA, xp: MISSAO.xp, moedas: MISSAO.moedas },
      { data: '2026-12-09', xp: MISSAO.xp, moedas: MISSAO.moedas },
    ])
  })

  it('as 3 na mesma semana dão +30 moedas no dia da terceira', () => {
    const r = recompensasMissoes([semana([SEGUNDA, '2026-12-08', '2026-12-10'])])
    expect(r.at(-1)).toEqual({ data: '2026-12-10', xp: 15, moedas: 50 })
  })

  it('missão cumprida antes de missoesDesde não dá nada', () => {
    const d = dados([sessao('a', SEGUNDA)], series('a', 'quadriceps', 12))
    expect(estadoMissoes('c', undefined, '2026-12-09', d).recompensas).toEqual([])
    expect(estadoMissoes('c', '2026-12-14', '2026-12-16', d).recompensas).toEqual([])
  })

  it('o XP das missões entra no dia, mesmo sem treino', () => {
    const ganhos = ganhosPorDia({
      sessoes: [],
      series: [],
      diasPorSemana: 3,
      missoes: [{ data: SEGUNDA, xp: 15 }],
    })
    expect(ganhos).toEqual([
      { data: SEGUNDA, treino: 0, registro: 0, recorde: 0, meta: 0, missao: 15, total: 15 },
    ])
  })

  it('as moedas das missões somam no dia', () => {
    const r = moedasPorDia([{ id: 'a', data: SEGUNDA, status: 'concluida' }], 6, [
      { data: SEGUNDA, moedas: 50 },
    ])
    expect(r[0]).toMatchObject({ treino: 10, missoes: 50, total: 60 })
  })
})
