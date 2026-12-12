import { describe, expect, it } from 'vitest'
import { somarDias } from '@/dominio/datas'
import {
  alvoEm1rm,
  avisoDeMetaPausada,
  marcaAtual,
  metasAtivas,
  metaSugerida,
  preverMeta,
  progressoDaMeta,
  serieBateMeta,
  textoDaMeta,
  textoDaPrevisao,
  textoDeHoje,
  unirMetas,
} from '@/dominio/metas'
import type { PontoExercicio } from '@/dominio/progressao'
import { acrescentaAlgo, mesclarPerfil } from '@/nuvem/mesclarPerfil'
import type { MetaCarga, Serie } from '@/tipos'

const HOJE = '2026-12-12'
const ZERO = somarDias(HOJE, -21)

function pontos(lista: [dia: number, e1rm: number][]): PontoExercicio[] {
  return lista.map(([dia, e1rm]) => ({
    sessaoId: `s${dia}`,
    data: somarDias(ZERO, dia),
    e1rm,
    cargaKg: e1rm,
    volumeKg: 0,
    series: [],
    recorde: null,
  }))
}

function serie(extra: Partial<Serie>): Serie {
  return {
    id: 'x',
    sessaoId: 's',
    exercicioId: null,
    nomeExercicio: 'Supino',
    chave: 'supino',
    grupo: 'peito',
    ordemExercicio: 0,
    ordem: 0,
    cargaKg: null,
    reps: null,
    feita: true,
    feitaEm: null,
    ...extra,
  }
}

const meta: MetaCarga = {
  id: 'm1',
  chave: 'supino',
  nome: 'Supino',
  tipo: 'carga',
  alvo: 100,
  reps: 1,
  ate: null,
  inicio: 80,
  criadaEm: '2026-12-01T10:00:00.000Z',
  batidaEm: null,
  atualizadaEm: '2026-12-01T10:00:00.000Z',
}

describe('alvo, barra e meta batida', () => {
  it('converte o alvo em 1RM', () => {
    expect(alvoEm1rm(100, 1)).toBe(100)
    expect(alvoEm1rm(80, 8)).toBe(101.5)
  })

  it('a barra vai de 0 a 100, arredondada para baixo', () => {
    expect(progressoDaMeta(meta, 90)).toBe(50)
    expect(progressoDaMeta(meta, 89.9)).toBe(49)
    expect(progressoDaMeta(meta, 70)).toBe(0)
    expect(progressoDaMeta(meta, 130)).toBe(100)
  })

  it('só a série feita bate a meta, nunca o 1RM estimado', () => {
    expect(serieBateMeta(serie({ cargaKg: 100, reps: 1 }), meta)).toBe(true)
    expect(serieBateMeta(serie({ cargaKg: 90, reps: 5 }), meta)).toBe(false)
    expect(serieBateMeta(serie({ cargaKg: 100, reps: 1, feita: false }), meta)).toBe(false)
    expect(serieBateMeta(serie({ cargaKg: 100, reps: 1, leve: true }), meta)).toBe(false)
  })

  it('peso do corpo, tempo e placas', () => {
    const corpo = { tipo: 'corpo' as const, alvo: 0, reps: 12 }
    expect(serieBateMeta(serie({ ajusteKg: 5, reps: 12 }), corpo)).toBe(true)
    expect(serieBateMeta(serie({ ajusteKg: -5, reps: 12 }), corpo)).toBe(false)
    expect(serieBateMeta(serie({ ajusteKg: 5, reps: 11 }), corpo)).toBe(false)
    const tempo = { tipo: 'tempo' as const, alvo: 60, reps: null }
    expect(serieBateMeta(serie({ segundos: 60 }), tempo)).toBe(true)
    expect(serieBateMeta(serie({ segundos: 59 }), tempo)).toBe(false)
    const placa = { tipo: 'placa' as const, alvo: 10, reps: 8 }
    expect(serieBateMeta(serie({ placas: 10, reps: 8 }), placa)).toBe(true)
    expect(serieBateMeta(serie({ placas: 9, reps: 8 }), placa)).toBe(false)
  })

  it('a marca atual ignora semana leve, treino aberto e treino antigo', () => {
    const sessoes = [
      { id: 'a', data: HOJE, status: 'concluida', inicio: null },
      { id: 'b', data: HOJE, status: 'em_andamento', inicio: null },
      { id: 'velha', data: '2026-01-01', status: 'concluida', inicio: null },
    ]
    const series = [
      serie({ sessaoId: 'a', cargaKg: 90, reps: 1 }),
      serie({ sessaoId: 'b', cargaKg: 120, reps: 1 }),
      serie({ sessaoId: 'velha', cargaKg: 130, reps: 1 }),
      serie({ sessaoId: 'a', segundos: 40 }),
      serie({ sessaoId: 'a', segundos: 90, leve: true }),
    ]
    const historico = (de: number, ate: number) =>
      ({ sessoes, series: series.slice(de, ate) }) as Parameters<typeof marcaAtual>[0]
    expect(marcaAtual(historico(0, 3), meta, HOJE)).toBe(90)
    const tempo = { chave: 'supino', tipo: 'tempo' as const, alvo: 60, reps: null }
    expect(marcaAtual(historico(3, 5), tempo, HOJE)).toBe(40)
  })
})

describe('previsão', () => {
  const subindo = pontos([
    [0, 80],
    [7, 81],
    [14, 82],
    [21, 83],
  ])

  it('calcula a data pelo ritmo dos treinos', () => {
    expect(preverMeta(subindo, 100, HOJE)).toEqual({
      estado: 'sem-data',
      data: '2027-04-10',
      dias: 119,
    })
    expect(preverMeta(subindo, 100, HOJE, '2027-04-30').estado).toBe('no-ritmo')
    expect(preverMeta(subindo, 100, HOJE, '2027-03-31').estado).toBe('atrasada')
  })

  it('com poucos dados diz que não sabe', () => {
    expect(preverMeta(subindo.slice(1), 100, HOJE).estado).toBe('sem-dados')
    const perto = pontos([
      [7, 80],
      [11, 81],
      [16, 82],
      [21, 83],
    ])
    expect(preverMeta(perto, 100, HOJE).estado).toBe('sem-dados')
    expect(preverMeta([], 100, HOJE).estado).toBe('sem-dados')
    const leves = subindo.map((p, i) => (i === 3 ? { ...p, leve: true as const } : p))
    expect(preverMeta(leves, 100, HOJE).estado).toBe('sem-dados')
  })

  it('parada, pronta e longe', () => {
    const igual = subindo.map((p) => ({ ...p, e1rm: 80 }))
    expect(preverMeta(igual, 100, HOJE).estado).toBe('parada')
    expect(preverMeta(subindo, 83, HOJE).estado).toBe('pronta')
    expect(preverMeta(subindo, 140, HOJE)).toEqual({ estado: 'longe', data: null, dias: 399 })
  })

  it('usa os textos combinados', () => {
    const texto = (alvo: number, ate: string | null = null) =>
      textoDaPrevisao(preverMeta(subindo, alvo, HOJE, ate), ate, HOJE)
    expect(texto(100)).toBe('No ritmo de agora, por volta de abril de 2027.')
    expect(texto(100, '2027-06-30')).toBe('No ritmo para chegar antes de 30 de junho.')
    expect(texto(100, '2027-03-31')).toBe(
      'No ritmo de agora, chega em abril, depois da data que você marcou.',
    )
    expect(texto(100, '2028-06-01')).toBe('No ritmo para chegar antes de 1º de junho de 2028.')
    expect(texto(83)).toBe('Você já pode tentar!')
    expect(texto(140)).toBe('No ritmo de agora, leva mais de um ano.')
  })
})

describe('textos e sugestão', () => {
  it('escreve a meta e a marca de hoje no jeito de cada exercício', () => {
    expect(textoDaMeta(meta)).toBe('100 kg × 1')
    expect(textoDaMeta({ tipo: 'corpo', alvo: 10, reps: 5 })).toBe('Corpo +10 kg × 5')
    expect(textoDaMeta({ tipo: 'tempo', alvo: 90, reps: null })).toBe('1:30')
    expect(textoDeHoje(meta, 83.2)).toBe('Hoje: cerca de 83 kg')
    expect(textoDeHoje({ tipo: 'carga', alvo: 80, reps: 8 }, 95)).toBe('Hoje: cerca de 75 kg × 8')
    expect(textoDeHoje(meta, 0)).toBeNull()
  })

  it('sugere sempre um alvo maior que a marca', () => {
    expect(metaSugerida('carga', 80, 2.5)).toEqual({ tipo: 'carga', alvo: 87.5, reps: 1 })
    expect(metaSugerida('carga', 10, 5)).toEqual({ tipo: 'carga', alvo: 15, reps: 1 })
    expect(metaSugerida('tempo', 45).alvo).toBe(60)
    expect(metaSugerida('corpo', 8).reps).toBe(10)
    expect(metaSugerida('placa', 9).alvo).toBe(11)
  })

  it('pausa a meta quando o jeito de registrar muda', () => {
    expect(avisoDeMetaPausada(meta, 'carga')).toBeNull()
    expect(avisoDeMetaPausada(meta, 'placa')).toBe(
      'Este exercício agora é em placas. Refaça a meta.',
    )
  })
})

describe('metas em dois celulares', () => {
  const nova = { ...meta, alvo: 110, atualizadaEm: '2026-12-05T10:00:00.000Z' }

  it('fica a edição mais nova, nos dois sentidos', () => {
    const a = { metasCarga: [meta] }
    const b = { metasCarga: [nova] }
    expect(mesclarPerfil(a, b).metasCarga).toEqual([nova])
    expect(mesclarPerfil(b, a).metasCarga).toEqual([nova])
    expect(acrescentaAlgo(a, mesclarPerfil(a, b))).toBe(true)
    expect(acrescentaAlgo(b, mesclarPerfil(a, b))).toBe(false)
  })

  it('batida nos dois: fica a data mais antiga', () => {
    const cedo = { ...meta, batidaEm: '2026-12-10', atualizadaEm: '2026-12-10T10:00:00.000Z' }
    const tarde = { ...meta, batidaEm: '2026-12-11', atualizadaEm: '2026-12-11T10:00:00.000Z' }
    expect(unirMetas([cedo], [tarde])[0].batidaEm).toBe('2026-12-10')
    expect(unirMetas([tarde], [cedo])[0].batidaEm).toBe('2026-12-10')
    const outroAlvo = { ...nova, atualizadaEm: '2026-12-12T10:00:00.000Z' }
    expect(unirMetas([cedo], [outroAlvo])[0]).toEqual(outroAlvo)
  })

  it('apagar vence a versão antiga e some das ativas', () => {
    expect(metasAtivas(unirMetas([meta], [{ ...nova, apagada: true }]))).toEqual([])
  })

  it('compras feitas em celulares diferentes ficam todas', () => {
    expect(mesclarPerfil({ compras: ['coroa'] }, { compras: ['fone'] }).compras?.sort()).toEqual([
      'coroa',
      'fone',
    ])
  })
})
