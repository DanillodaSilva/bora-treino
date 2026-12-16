import { FICHA_EXEMPLO } from '@/importacao/exemplo'
import { montarFicha } from '@/importacao/tipos'
import type {
  Academia,
  Cardio,
  ExercicioPlano,
  Ficha,
  MetaCarga,
  Perfil,
  Pesagem,
  Serie,
  Sessao,
  Treino,
} from '@/tipos'
import { comCardios } from '@/dominio/cardio'
import { diaSemana, somarDias } from '@/dominio/datas'
import { normalizarNome } from '@/dominio/formatos'
import { grupoAutomatico } from '@/dominio/grupos'
import { db, novoId } from './banco'
import { apagarTudo } from './backup'
import { demonstrarRelatorio } from './demonstracaoRelatorio'

export type CenarioDemo =
  | 'treino'
  | 'feito'
  | 'descanso'
  | 'andamento'
  | 'nivel'
  | 'vazio'
  | 'voltou'
  | 'embalada'
  | 'meses'
  | 'ano'
  | 'atualizacao'
  | 'formatos'
  | 'perdeu'
  | 'meta'
  | 'parado'
  | 'academias'
  | 'relatorio'
  | 'fotos'
  | 'juntos'

type RepsPorChave = Record<string, number[]>

function sessaoDemo(
  treino: Treino,
  exercicios: ExercicioPlano[],
  data: string,
  inicio: string,
  fim: string | null,
  reps: RepsPorChave,
  cargas: Record<string, number> = {},
  feitasAte = Infinity,
): { sessao: Sessao; series: Serie[] } {
  const sessao: Sessao = {
    id: novoId(),
    data,
    treinoId: treino.id,
    nomeTreino: treino.nome,
    tipo: 'completa',
    status: fim ? 'concluida' : 'em_andamento',
    inicio: `${data}T${inicio}:00`,
    fim: fim ? `${data}T${fim}:00` : null,
    sensacao: fim ? 4 : null,
    notas: null,
  }
  let contador = 0
  const series = exercicios.flatMap((ex, idx) =>
    Array.from({ length: ex.series }, (_, i) => {
      const r = reps[ex.chave]?.[i] ?? ex.repsMax
      const feita = contador++ < feitasAte
      return {
        id: novoId(),
        sessaoId: sessao.id,
        exercicioId: ex.id,
        nomeExercicio: ex.nome,
        chave: ex.chave,
        grupo: ex.grupo,
        ordemExercicio: idx,
        ordem: i,
        cargaKg: cargas[ex.chave] ?? ex.cargaInicialKg,
        reps: r,
        feita,
        feitaEm: feita ? sessao.inicio : null,
      } satisfies Serie
    }),
  )
  return { sessao, series }
}

const REPS_A: RepsPorChave = {
  'supino reto com barra': [10, 10, 10, 10],
  'supino inclinado com halteres': [12, 11, 10],
  'desenvolvimento com halteres': [12, 12, 10],
  'elevacao lateral': [15, 13, 11],
  'triceps na corda': [12, 12, 12],
}

type PlanoDemo = [nome: string, series: number, extra: Partial<ExercicioPlano>]
type SerieDemo = Partial<Serie>[]

const PLANO_FORMATOS: PlanoDemo[] = [
  ['Barra fixa', 3, { repsMin: 6, repsMax: 8, cargaInicialKg: 5, descansoSeg: 120 }],
  ['Supino reto com barra', 3, { cargaInicialKg: 40, descansoSeg: 60, conjunto: 'demo' }],
  ['Remada curvada com barra', 3, { cargaInicialKg: 35, conjunto: 'demo' }],
  ['Rosca direta com barra', 3, { repsMin: 10, repsMax: 12, cargaInicialKg: 25, descansoSeg: 60 }],
  ['Cadeira extensora', 3, { repsMin: 12, repsMax: 15, descansoSeg: 60 }],
  ['Prancha', 3, { tipo: 'tempo', segMin: 30, segMax: 45, descansoSeg: 45 }],
  ['Flexão de braço', 3, { repsMin: 10, repsMax: 15, descansoSeg: 60 }],
]

const corpoDemo = (ajusteKg: number, reps: number) => ({
  corpoKg: 82.5,
  ajusteKg,
  cargaKg: 82.5 + ajusteKg,
  reps,
})

function seriesFormatos(semana: number): SerieDemo[] {
  const kg = (cargaKg: number, ...reps: number[]) => reps.map((r) => ({ cargaKg, reps: r }))
  return [
    [corpoDemo(semana * 2.5, 8), corpoDemo(semana * 2.5, 7), corpoDemo(semana * 2.5, 6)],
    kg(37.5 + semana * 2.5, 12, 11, 10),
    kg(32.5 + semana * 2.5, 12, 12, 10),
    [...kg(25, 12, 11), { cargaKg: 25, reps: 10, quedas: [{ cargaKg: 20, reps: 8 }] }],
    [15, 14, 12].map((reps) => ({ placas: 6 + semana, cargaKg: (6 + semana) * 5, reps })),
    [40, 35, 30].map((s) => ({ segundos: s + semana * 5, reps: null })),
    [15, 13, 12].map((reps) => ({ reps })),
  ]
}

function demonstrarFormatos() {
  const ficha: Ficha = {
    id: novoId(),
    nome: 'Ficha dos formatos',
    inicio: '2026-11-18',
    ativa: true,
    origem: 'manual',
    criadaEm: '2026-11-18T08:00:00',
    observacoes: null,
  }
  const treino: Treino = {
    id: novoId(),
    fichaId: ficha.id,
    letra: 'A',
    nome: 'Treino completo',
    dias: [1, 3, 5],
    ordem: 0,
  }
  const exercicios = PLANO_FORMATOS.map(([nome, series, extra], ordem): ExercicioPlano => ({
    id: novoId(),
    treinoId: treino.id,
    ordem,
    nome,
    chave: normalizarNome(nome),
    grupo: grupoAutomatico(nome),
    series,
    repsMin: extra.tipo === 'tempo' ? null : 8,
    repsMax: extra.tipo === 'tempo' ? null : 12,
    repsTexto: null,
    descansoSeg: 90,
    cargaInicialKg: null,
    incrementoKg: 2.5,
    observacao: null,
    ...extra,
  }))
  const blocos = ['2026-11-25', '2026-12-02', '2026-12-07'].map((data, semana) => {
    const bloco = sessaoDemo(treino, exercicios, data, '07:00', '07:58', {})
    const feitas = seriesFormatos(semana)
    const series = bloco.series.map((s): Serie => ({
      ...s,
      cargaKg: null,
      ...feitas[s.ordemExercicio][s.ordem],
    }))
    return { ...bloco, series }
  })
  const unidades: Perfil['unidades'] = {
    'barra fixa': { unidade: 'corpo', kgPorPlaca: null, pctCorpo: 100 },
    'cadeira extensora': { unidade: 'placa', kgPorPlaca: 5 },
  }
  return { ficha, treinos: [treino], exercicios, blocos, unidades }
}

const SUPINO_SUBINDO = [50, 50, 52.5, 52.5, 55, 55, 57.5, 57.5, 60, 62.5]
const AGACHAMENTO_PARADO = [62.5, 65, 67.5, 70, 70, 70, 70, 70, 70, 70]

function dezSemanas(
  treino: Treino,
  exercicios: ExercicioPlano[],
  primeira: string,
  destaque: string,
  cargas: number[],
  reps: RepsPorChave,
) {
  return cargas.map((carga, semana) => {
    const subindo = Object.fromEntries(
      exercicios.map((e) => [e.chave, (e.cargaInicialKg ?? 0) + semana * 0.5]),
    )
    const data = somarDias(primeira, semana * 7)
    return sessaoDemo(treino, exercicios, data, '07:00', '07:56', reps, {
      ...subindo,
      [destaque]: carga,
    })
  })
}

const INICIOS: Partial<Record<CenarioDemo, string>> = {
  meses: '2026-10-01T08:00:00',
  ano: '2026-01-05T08:00:00',
}
const SEMANAS_DO_ANO = 50
const FOLGAS_DO_ANO = [7, 8, 22, 29, 30, 31, 58, 85, 103, 128]

function cardioDoAno(n: number): Cardio[] {
  if (n % 4 === 1) {
    const km = Math.round((2.5 + n * 0.018) * 10) / 10
    return [
      { id: novoId(), tipo: 'corrida', minutos: Math.round(km * (7 - n * 0.008)), distanciaKm: km },
    ]
  }
  if (n % 6 === 2)
    return [{ id: novoId(), tipo: 'bike', minutos: 20, distanciaKm: 7 + Math.floor(n / 24) / 2 }]
  return []
}

function blocosDoAno(rodizio: (readonly [Treino, ExercicioPlano[]])[]) {
  return Array.from({ length: SEMANAS_DO_ANO * 3 }, (_, n) => n).flatMap((n) => {
    if (FOLGAS_DO_ANO.includes(n)) return []
    const [treino, exercicios] = rodizio[n % 3]
    const data = somarDias('2026-01-05', Math.floor(n / 3) * 7 + (n % 3) * 2)
    const cargas = Object.fromEntries(
      exercicios.flatMap((e, i) =>
        e.cargaInicialKg
          ? [[e.chave, Math.round(e.cargaInicialKg * (1 + (n / 150) * (0.5 - i * 0.06)) * 2) / 2]]
          : [],
      ),
    )
    const bloco = sessaoDemo(treino, exercicios, data, '07:00', '07:58', {}, cargas)
    return [{ ...bloco, sessao: { ...bloco.sessao, ...comCardios(cardioDoAno(n)) } }]
  })
}

const ACADEMIAS_DEMO: Academia[] = [
  ['5a000000-0000-4000-8000-000000000001', 'Smart Fit', '2026-11-12T08:00:00.000Z'],
  ['5a000000-0000-4000-8000-000000000002', 'Bluefit', '2026-11-20T08:00:00.000Z'],
].map(([id, nome, em], i) => ({ id, nome, principal: !i, criadaEm: em, atualizadaEm: em }))

function blocosDasAcademias(treino: Treino, exercicios: ExercicioPlano[]) {
  const [smart, bluefit] = ACADEMIAS_DEMO
  return (
    [
      ['2026-11-11', smart.id, 60],
      ['2026-11-18', smart.id, 65],
      ['2026-11-21', bluefit.id, 120],
      ['2026-11-25', smart.id, 70],
      ['2026-11-28', bluefit.id, 125],
      ['2026-12-02', smart.id, 70],
      ['2026-12-05', bluefit.id, 130],
    ] as const
  ).map(([data, academiaId, carga]) => {
    const naBluefit = academiaId === bluefit.id
    const aqui = naBluefit ? exercicios.filter((e) => e.chave !== 'mesa flexora') : exercicios
    const bloco = sessaoDemo(
      treino,
      aqui,
      data,
      '07:00',
      '07:56',
      { 'leg press 45': [10, 10, 10, 10] },
      {
        'leg press 45': carga,
        'cadeira extensora': naBluefit ? 50 : 35,
      },
    )
    return { ...bloco, sessao: { ...bloco.sessao, academiaId } }
  })
}

const METAS_DEMO: MetaCarga[] = [
  {
    id: 'meta-demo-supino',
    chave: 'supino reto com barra',
    nome: 'Supino reto com barra',
    tipo: 'carga',
    alvo: 100,
    reps: 1,
    ate: null,
    inicio: 66.7,
    criadaEm: '2026-10-01T11:00:00.000Z',
    batidaEm: null,
    atualizadaEm: '2026-10-01T11:00:00.000Z',
  },
  {
    id: 'meta-demo-triceps',
    chave: 'triceps na corda',
    nome: 'Tríceps na corda',
    tipo: 'carga',
    alvo: 22.5,
    reps: 12,
    ate: null,
    inicio: 28,
    criadaEm: '2026-10-01T11:05:00.000Z',
    batidaEm: '2026-11-05',
    atualizadaEm: '2026-11-05T11:00:00.000Z',
  },
]

export async function carregarDemonstracao(cenario: CenarioDemo): Promise<void> {
  await apagarTudo()
  if (cenario === 'vazio') return
  const { ficha, treinos, exercicios } = montarFicha(FICHA_EXEMPLO, 'exemplo', '2026-11-23')
  const porTreino = (letra: string) => {
    const t = treinos.find((x) => x.letra === letra)!
    return [
      t,
      exercicios.filter((e) => e.treinoId === t.id).sort((a, b) => a.ordem - b.ordem),
    ] as const
  }
  const [a, exA] = porTreino('A')
  const [b, exB] = porTreino('B')
  const [c, exC] = porTreino('C')

  const blocos = [
    sessaoDemo(a, exA, '2026-11-23', '07:10', '08:02', REPS_A),
    sessaoDemo(c, exC, '2026-11-25', '07:05', '08:01', {}),
    sessaoDemo(b, exB, '2026-11-27', '18:30', '19:20', {}),
    sessaoDemo(a, exA, '2026-12-03', '07:12', '08:00', REPS_A),
  ]
  if (cenario === 'feito') {
    blocos.push(
      sessaoDemo(
        a,
        exA,
        '2026-12-07',
        '09:00',
        '09:52',
        { ...REPS_A, 'supino reto com barra': [10, 10, 9, 9] },
        {
          'supino reto com barra': 42.5,
        },
      ),
    )
  }
  if (cenario === 'perdeu') {
    ficha.criadaEm = '2026-11-23T08:00:00'
    a.dias = [1]
    b.dias = [2]
    c.dias = [3]
    blocos.push(
      sessaoDemo(a, exA, '2026-12-07', '07:05', '07:58', REPS_A),
      sessaoDemo(b, exB, '2026-12-08', '07:00', '07:50', {}),
    )
  }
  if (cenario === 'nivel') {
    blocos.unshift(
      sessaoDemo(b, exB, '2026-11-16', '07:00', '07:50', {}),
      sessaoDemo(c, exC, '2026-11-18', '07:00', '07:52', {}),
      sessaoDemo(a, exA, '2026-11-20', '07:00', '07:55', REPS_A),
    )
  }
  if (cenario === 'voltou') {
    blocos.push(sessaoDemo(b, exB, '2026-12-09', '07:00', '07:50', {}))
  }
  if (cenario === 'embalada') {
    const rodizio = [
      [a, exA],
      [b, exB],
      [c, exC],
    ] as const
    for (let semana = 0; semana < 7; semana++) {
      const segunda = somarDias('2026-10-05', semana * 7)
      const dias = semana === 4 ? [0] : [0, 2, 4]
      for (const [i, d] of dias.entries()) {
        const [t, ex] = rodizio[i]
        blocos.unshift(sessaoDemo(t, ex, somarDias(segunda, d), '07:00', '07:50', {}))
      }
    }
    blocos.push(
      sessaoDemo(c, exC, '2026-12-04', '07:00', '07:52', {}),
      sessaoDemo(a, exA, '2026-12-07', '07:05', '07:58', REPS_A),
    )
  }
  if (cenario === 'meses' || cenario === 'juntos') {
    const rodizio = [porTreino('A'), porTreino('B'), porTreino('C')]
    blocos.length = 0
    for (let dia = 0, n = 0; dia <= 68; dia++) {
      const data = somarDias('2026-10-01', dia)
      if (![1, 3, 5].includes(diaSemana(data))) continue
      const [t, ex] = rodizio[n % 3]
      const progresso = 1 + Math.floor(n / 6) * 0.025
      const cargas = Object.fromEntries(
        ex.flatMap((e) =>
          e.cargaInicialKg ? [[e.chave, Math.round(e.cargaInicialKg * progresso * 2) / 2]] : [],
        ),
      )
      blocos.push(sessaoDemo(t, ex, data, '07:00', '07:55', {}, cargas))
      n++
    }
  }
  if (cenario === 'descanso') {
    blocos.push(
      sessaoDemo(b, exB, '2026-12-05', '09:00', '09:50', {}),
      sessaoDemo(a, exA, '2026-12-06', '18:00', '18:55', REPS_A),
    )
  }
  if (cenario === 'ano') {
    blocos.length = 0
    blocos.push(...blocosDoAno([porTreino('A'), porTreino('B'), porTreino('C')]))
  }
  if (cenario === 'meta' || cenario === 'parado') {
    blocos.length = 0
    blocos.push(
      ...(cenario === 'meta'
        ? dezSemanas(a, exA, '2026-10-01', 'supino reto com barra', SUPINO_SUBINDO, REPS_A)
        : dezSemanas(c, exC, '2026-09-30', 'agachamento livre', AGACHAMENTO_PARADO, {
            'agachamento livre': [9, 8, 8, 7],
          })),
    )
  }
  if (cenario === 'academias') {
    blocos.length = 0
    blocos.push(...blocosDasAcademias(c, exC))
  }
  if (cenario === 'andamento' || cenario === 'nivel') {
    blocos.push(sessaoDemo(a, exA, '2026-12-07', '09:16', null, REPS_A, {}, 2))
  }

  const formatos = cenario === 'formatos' ? demonstrarFormatos() : null
  const relatorio =
    cenario === 'relatorio' || cenario === 'fotos'
      ? demonstrarRelatorio({ ficha, treinos, exercicios, academias: ACADEMIAS_DEMO })
      : null

  const checkin: Sessao = {
    id: novoId(),
    data: '2026-12-01',
    treinoId: b.id,
    nomeTreino: b.nome,
    tipo: 'checkin',
    status: 'concluida',
    inicio: '2026-12-01T19:00:00',
    fim: '2026-12-01T19:00:00',
    sensacao: null,
    notas: null,
  }

  const ultimaPesagem = cenario === 'treino' ? '2026-11-26' : '2026-12-05'
  const pesagens: Pesagem[] = [
    ['2026-11-12', 83.4],
    ['2026-11-19', 82.9],
    [ultimaPesagem, 82.4],
  ].map(([data, pesoKg]) => ({
    id: novoId(),
    data: data as string,
    pesoKg: pesoKg as number,
    cinturaCm: null,
    nota: null,
  }))

  await db.transaction(
    'rw',
    [db.perfil, db.fichas, db.treinos, db.exercicios, db.sessoes, db.series, db.pesagens],
    async () => {
      await db.perfil.put({
        id: 'perfil',
        nome: 'Dani',
        nascimento: null,
        alturaCm: 178,
        pesoMetaKg: 78,
        objetivo: 'hipertrofia',
        diasPorSemana: 3,
        experiencia: 'intermediario',
        nomeMascote: 'Capi',
        criadoEm: INICIOS[cenario] ?? '2026-11-12T08:00:00',
        missoesDesde: '2026-12-07',
        ...(cenario === 'meta' && { metasCarga: METAS_DEMO }),
        ...(cenario === 'academias' && {
          academias: ACADEMIAS_DEMO,
          academiaAtual: ACADEMIAS_DEMO[0].id,
        }),
        ...(formatos && { unidades: formatos.unidades }),
        ...relatorio?.perfil,
      })
      const dados = formatos ?? relatorio ?? { ficha, treinos, exercicios, blocos }
      await db.fichas.add(dados.ficha)
      await db.treinos.bulkAdd(dados.treinos)
      await db.exercicios.bulkAdd(dados.exercicios)
      await db.sessoes.bulkAdd([
        ...dados.blocos.map((x) => x.sessao),
        ...(formatos || relatorio ? [] : [checkin]),
      ])
      await db.series.bulkAdd(dados.blocos.flatMap((x) => x.series))
      await db.pesagens.bulkAdd(relatorio?.pesagens ?? pesagens)
    },
  )
}
