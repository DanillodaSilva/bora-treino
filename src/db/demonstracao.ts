import { FICHA_EXEMPLO } from '@/importacao/exemplo'
import { montarFicha } from '@/importacao/tipos'
import type { ExercicioPlano, Pesagem, Serie, Sessao, Treino } from '@/tipos'
import { diaSemana, somarDias } from '@/dominio/datas'
import { db, novoId } from './banco'
import { apagarTudo } from './backup'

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
  if (cenario === 'meses') {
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
  if (cenario === 'andamento' || cenario === 'nivel') {
    blocos.push(sessaoDemo(a, exA, '2026-12-07', '09:16', null, REPS_A, {}, 2))
  }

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
        criadoEm: cenario === 'meses' ? '2026-10-01T08:00:00' : '2026-11-12T08:00:00',
        missoesDesde: '2026-12-07',
      })
      await db.fichas.add(ficha)
      await db.treinos.bulkAdd(treinos)
      await db.exercicios.bulkAdd(exercicios)
      await db.sessoes.bulkAdd([...blocos.map((x) => x.sessao), checkin])
      await db.series.bulkAdd(blocos.flatMap((x) => x.series))
      await db.pesagens.bulkAdd(pesagens)
    },
  )
}
