import { describe, expect, it } from 'vitest'
import { academiaDeAgora, academiaDoTreino, erroDoNome, unirAcademias } from '@/dominio/academias'
import {
  comLinhas,
  linhaDaMeta,
  linhaDeCarga,
  nomeNaLinha,
  partesDaLinha,
  planoNaLinha,
  separa,
} from '@/dominio/linhaDeCarga'
import { recordesDaSessao, sessoesComRecorde, xpDaSessao } from '@/dominio/mascote'
import { historicoPorChave } from '@/dominio/progressao'
import { configDaChave } from '@/dominio/unidades'
import { acrescentaAlgo, mesclarPerfil } from '@/nuvem/mesclarPerfil'
import type { Academia, Serie, Sessao } from '@/tipos'

const SMART = '11111111-1111-4111-8111-111111111111'
const BLUEFIT = '22222222-2222-4222-8222-222222222222'
const LEG = 'leg press 45'

const academia = (id: string, nome: string, extra: Partial<Academia> = {}): Academia => ({
  id,
  nome,
  principal: id === SMART,
  criadaEm: id === SMART ? '2026-12-01T10:00:00.000Z' : '2026-12-02T10:00:00.000Z',
  atualizadaEm: '2026-12-02T10:00:00.000Z',
  ...extra,
})

const PERFIL = { academias: [academia(SMART, 'Smart Fit'), academia(BLUEFIT, 'Bluefit')] }

const sessao = (id: string, data: string, academiaId?: string): Sessao => ({
  id,
  data,
  treinoId: null,
  nomeTreino: 'Pernas',
  tipo: 'completa',
  status: 'concluida',
  inicio: `${data}T21:00:00.000Z`,
  fim: `${data}T22:00:00.000Z`,
  sensacao: null,
  notas: null,
  ...(academiaId && { academiaId }),
})

const serie = (sessaoId: string, cargaKg: number, chave = LEG): Serie => ({
  id: `${sessaoId}-${chave}`,
  sessaoId,
  exercicioId: null,
  nomeExercicio: chave,
  chave,
  grupo: 'quadriceps',
  ordemExercicio: 0,
  ordem: 0,
  cargaKg,
  reps: 10,
  feita: true,
  feitaEm: null,
})

describe('quais exercícios separam', () => {
  it('separa máquina, polia e smith; não separa barra, halter e peso do corpo', () => {
    for (const c of ['leg press 45', 'supino maquina', 'crucifixo na polia', 'supino no smith'])
      expect(separa(PERFIL, c), c).toBe(true)
    for (const c of ['supino reto com barra', 'supino reto com halteres', 'flexao de braco'])
      expect(separa(PERFIL, c), c).toBe(false)
  })

  it('fora do catálogo vale o nome ou o registro em placas', () => {
    expect(separa(PERFIL, 'remada articulada da sala')).toBe(true)
    expect(separa(PERFIL, 'exercicio novo')).toBe(false)
    const emPlacas = {
      unidades: { 'exercicio novo': { unidade: 'placa' as const, kgPorPlaca: 5 } },
    }
    expect(separa(emPlacas, 'exercicio novo')).toBe(true)
  })

  it('a minha escolha vence a regra', () => {
    expect(separa({ ...PERFIL, cargaPorAcademia: { [LEG]: false } }, LEG)).toBe(false)
    expect(
      separa(
        { ...PERFIL, cargaPorAcademia: { 'supino reto com barra': true } },
        'supino reto com barra',
      ),
    ).toBe(true)
  })
})

describe('linha de carga', () => {
  it('a principal e o treino sem academia ficam na chave', () => {
    expect(linhaDeCarga(PERFIL, LEG, null)).toBe(LEG)
    expect(linhaDeCarga(PERFIL, LEG, SMART)).toBe(LEG)
    expect(linhaDeCarga(PERFIL, LEG, BLUEFIT)).toBe(`${LEG}@${BLUEFIT}`)
    expect(linhaDeCarga(PERFIL, 'supino reto com barra', BLUEFIT)).toBe('supino reto com barra')
    expect(linhaDeCarga({}, LEG, BLUEFIT)).toBe(LEG)
  })

  it('desmonta a linha sem confundir com nomes que têm arroba', () => {
    expect(partesDaLinha(`${LEG}@${BLUEFIT}`)).toEqual({ chave: LEG, academiaId: BLUEFIT })
    expect(partesDaLinha('supino @70kg')).toEqual({ chave: 'supino @70kg', academiaId: null })
  })

  it('a academia nova herda a unidade, mas não o peso da placa', () => {
    const perfil = { ...PERFIL, unidades: { [LEG]: { unidade: 'placa' as const, kgPorPlaca: 10 } } }
    const linha = `${LEG}@${BLUEFIT}`
    expect(configDaChave(perfil, LEG).kgPorPlaca).toBe(10)
    expect(configDaChave(perfil, linha)).toEqual({ unidade: 'placa', kgPorPlaca: null })
    const propria = { unidade: 'kg' as const, kgPorPlaca: null }
    const comPropria = { ...perfil, unidades: { ...perfil.unidades, [linha]: propria } }
    expect(configDaChave(comPropria, linha)).toEqual(propria)
  })

  it('meta antiga é da principal e o recomeço só vale na mesma linha', () => {
    expect(linhaDaMeta(PERFIL, { chave: LEG })).toBe(LEG)
    expect(linhaDaMeta(PERFIL, { chave: LEG, academiaId: BLUEFIT })).toBe(`${LEG}@${BLUEFIT}`)
    const plano = { chave: LEG, recomecarCom: { valor: 60, desde: '2026-12-01' } }
    expect(planoNaLinha(PERFIL, plano, LEG).recomecarCom).toEqual(plano.recomecarCom)
    expect(planoNaLinha(PERFIL, plano, `${LEG}@${BLUEFIT}`).recomecarCom).toBeNull()
  })

  it('mostra o nome da academia só nos exercícios que separam', () => {
    expect(nomeNaLinha(PERFIL, 'Leg press', `${LEG}@${BLUEFIT}`)).toBe('Leg press · Bluefit')
    expect(nomeNaLinha(PERFIL, 'Leg press', LEG)).toBe('Leg press · Smart Fit')
    expect(nomeNaLinha(PERFIL, 'Supino', 'supino reto com barra')).toBe('Supino')
    expect(nomeNaLinha({ academias: [PERFIL.academias[0]] }, 'Leg press', LEG)).toBe('Leg press')
  })
})

describe('contas por academia', () => {
  const sessoes = [
    sessao('a1', '2026-12-01'),
    sessao('b1', '2026-12-03', BLUEFIT),
    sessao('a2', '2026-12-05', SMART),
    sessao('b2', '2026-12-07', BLUEFIT),
  ]
  const series = [serie('a1', 70), serie('b1', 130), serie('a2', 75), serie('b2', 125)]
  const separadas = comLinhas(sessoes, series, PERFIL)

  it('a primeira vez não é recorde e cada academia tem o seu', () => {
    expect([...sessoesComRecorde(sessoes, separadas)]).toEqual(['a2'])
    expect([...sessoesComRecorde(sessoes, series)]).toEqual(['b1'])
    expect(recordesDaSessao('b1', sessoes, separadas)).toEqual([])
    expect(recordesDaSessao('a2', sessoes, separadas)[0].cargaKg).toBe(75)
  })

  it('o gráfico tem uma linha por academia', () => {
    const historico = historicoPorChave(sessoes, separadas)
    expect(historico.get(LEG)?.map((p) => p.cargaKg)).toEqual([70, 75])
    expect(historico.get(`${LEG}@${BLUEFIT}`)?.map((p) => p.cargaKg)).toEqual([130, 125])
  })

  it('sem outra academia nada muda, nem o XP', () => {
    const semAcademia = sessoes.map((s) => ({ ...s, academiaId: undefined }))
    expect(comLinhas(semAcademia, series, PERFIL)).toBe(series)
    expect(comLinhas(sessoes, series, {})).toBe(series)
    const antes = xpDaSessao({ sessoes: semAcademia, series, diasPorSemana: 3 }, 'a2')
    const depois = xpDaSessao(
      { sessoes: semAcademia, series: comLinhas(semAcademia, series, PERFIL), diasPorSemana: 3 },
      'a2',
    )
    expect(depois).toEqual(antes)
  })
})

describe('lista de academias', () => {
  it('escolhe a atual, a última usada ou a mais antiga', () => {
    expect(academiaDeAgora({ ...PERFIL, academiaAtual: BLUEFIT })?.nome).toBe('Bluefit')
    expect(academiaDeAgora(PERFIL)?.nome).toBe('Smart Fit')
    const escondida = {
      academias: [academia(SMART, 'Smart Fit', { apagada: true }), academia(BLUEFIT, 'Bluefit')],
      academiaAtual: SMART,
    }
    expect(academiaDeAgora(escondida)?.nome).toBe('Bluefit')
    expect(academiaDoTreino(escondida, null)?.nome).toBe('Smart Fit')
    const tres = {
      academias: [...PERFIL.academias, academia('c', 'Garagem', { criadaEm: '2026-12-03' })],
      academiaAtual: 'x',
    }
    const usadas = [sessao('1', '2026-12-05', 'c'), sessao('2', '2026-12-04', BLUEFIT)]
    expect(academiaDeAgora(tres, usadas)?.nome).toBe('Garagem')
  })

  it('confere o nome', () => {
    expect(erroDoNome('a', [])).toMatch(/2 letras/)
    expect(erroDoNome('x'.repeat(31), [])).toMatch(/30/)
    expect(erroDoNome(' SMART  fit ', PERFIL.academias)).toMatch(/já tem/)
    expect(erroDoNome('Garagem', PERFIL.academias)).toBeNull()
  })

  it('junta dois celulares: vence a mudança mais nova e sobra uma principal', () => {
    const doOutro = [
      academia(BLUEFIT, 'Bluefit Centro', {
        principal: true,
        atualizadaEm: '2026-12-09T10:00:00.000Z',
      }),
    ]
    const a = { academias: PERFIL.academias }
    const b = { academias: doOutro }
    const unidas = mesclarPerfil(a, b).academias!
    expect(unidas).toEqual(mesclarPerfil(b, a).academias)
    expect(unidas.map((x) => [x.nome, x.principal])).toEqual([
      ['Smart Fit', true],
      ['Bluefit Centro', false],
    ])
    expect(acrescentaAlgo(b, { academias: unidas })).toBe(true)
    expect(acrescentaAlgo({ academias: unidas }, mesclarPerfil(b, { academias: unidas }))).toBe(
      false,
    )
    expect(unirAcademias(undefined, undefined)).toEqual([])
  })
})
