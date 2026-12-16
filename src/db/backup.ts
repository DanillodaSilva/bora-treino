import { z } from 'zod'
import { db, tabelasSemFotos } from '@/db/banco'
import { TABELAS_SINCRONIZADAS, transacaoSemMarcas } from '@/db/marcarAlteracoes'
import { TIPOS_CARDIO } from '@/dominio/cardio'
import type { ExercicioPlano, Ficha, Perfil, Pesagem, Serie, Sessao, Treino } from '@/tipos'

export interface DadosBackup {
  app: 'bora'
  versao: 1
  exportadoEm: string
  perfil: Perfil | null
  fichas: Ficha[]
  treinos: Treino[]
  exercicios: ExercicioPlano[]
  sessoes: Sessao[]
  series: Serie[]
  pesagens: Pesagem[]
}

const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const id = z.string().min(1)
const grupo = z.enum([
  'peito',
  'costas',
  'ombros',
  'biceps',
  'triceps',
  'antebraco',
  'quadriceps',
  'posterior',
  'gluteos',
  'panturrilha',
  'abdomen',
  'cardio',
  'outro',
])
const numNulo = z.number().nullable()
const textoNulo = z.string().nullable()

const perfil = z.object({
  atualizadoEm: z.string().optional(),
  id: z.literal('perfil'),
  nome: z.string(),
  nascimento: data.nullable(),
  alturaCm: z.number(),
  pesoMetaKg: numNulo,
  objetivo: z.enum(['hipertrofia', 'forca', 'emagrecimento', 'condicionamento', 'saude']),
  diasPorSemana: z.number(),
  experiencia: z.enum(['iniciante', 'intermediario', 'avancado']),
  nomeMascote: z.string(),
  criadoEm: z.string(),
  unidades: z
    .record(
      z.string(),
      z.object({
        unidade: z.enum(['kg', 'placa', 'corpo']),
        kgPorPlaca: numNulo,
        pctCorpo: numNulo.optional(),
      }),
    )
    .optional(),
  compras: z.array(z.string()).optional(),
  desafiosCumpridos: z.array(z.string()).optional(),
  bonusJuntos: z.array(z.object({ id: z.string(), data, moedas: z.literal(20) })).optional(),
  missoesDesde: data.optional(),
  medalhasVistas: z.array(z.string()).optional(),
  resumosVistos: z.array(z.string()).optional(),
  saudeIgnorados: z.array(z.string()).optional(),
  corpoIgnorados: z.array(z.string()).optional(),
  trocasDeDia: z
    .array(z.object({ de: data, para: data.nullable(), treinoId: id, em: z.string() }))
    .optional(),
  metaSeries: z.object({ min: z.number(), max: z.number() }).nullable().optional(),
  metasCarga: z
    .array(
      z.object({
        id,
        chave: z.string(),
        nome: z.string(),
        tipo: z.enum(['carga', 'placa', 'corpo', 'tempo']),
        alvo: z.number(),
        reps: numNulo,
        ate: data.nullable(),
        inicio: z.number(),
        criadaEm: z.string(),
        batidaEm: data.nullable(),
        atualizadaEm: z.string(),
        apagada: z.boolean().optional(),
        academiaId: textoNulo.optional(),
      }),
    )
    .optional(),
  academias: z
    .array(
      z.object({
        id,
        nome: z.string(),
        principal: z.boolean(),
        criadaEm: z.string(),
        atualizadaEm: z.string(),
        apagada: z.boolean().optional(),
      }),
    )
    .optional(),
  academiaAtual: textoNulo.optional(),
  cargaPorAcademia: z.record(z.string(), z.boolean()).optional(),
  semanasLeves: z.array(z.object({ chave: z.string(), de: data, ate: data })).optional(),
  estagnacaoIgnorada: z.record(z.string(), data).optional(),
  visual: z
    .object({
      cabeca: z.string().optional(),
      rosto: z.string().optional(),
      pescoco: z.string().optional(),
      corpo: z.string().optional(),
      costas: z.string().optional(),
      mao: z.string().optional(),
      cenario: z.string().optional(),
    })
    .optional(),
})

const ficha = z.object({
  atualizadoEm: z.string().optional(),
  id,
  nome: z.string(),
  inicio: data,
  ativa: z.boolean(),
  origem: z.enum(['modelo', 'sintaxe', 'livre', 'manual', 'exemplo', 'pronta', 'amigo']),
  observacoes: textoNulo,
  criadaEm: z.string(),
})

const treino = z.object({
  atualizadoEm: z.string().optional(),
  id,
  fichaId: id,
  letra: z.string(),
  nome: z.string(),
  dias: z.array(
    z.union([
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
      z.literal(5),
      z.literal(6),
      z.literal(7),
    ]),
  ),
  ordem: z.number(),
})

const exercicio = z.object({
  atualizadoEm: z.string().optional(),
  id,
  treinoId: id,
  ordem: z.number(),
  nome: z.string(),
  chave: z.string(),
  grupo,
  series: z.number(),
  repsMin: numNulo,
  repsMax: numNulo,
  repsTexto: textoNulo,
  descansoSeg: numNulo,
  cargaInicialKg: numNulo,
  incrementoKg: z.number(),
  observacao: textoNulo,
  tipo: z.enum(['reps', 'tempo']).optional(),
  segMin: numNulo.optional(),
  segMax: numNulo.optional(),
  conjunto: textoNulo.optional(),
  recomecarCom: z
    .object({ valor: z.number(), desde: data, academiaId: textoNulo.optional() })
    .nullable()
    .optional(),
})

const sessao = z.object({
  atualizadoEm: z.string().optional(),
  id,
  data,
  treinoId: id.nullable(),
  nomeTreino: z.string(),
  tipo: z.enum(['completa', 'checkin']),
  status: z.enum(['em_andamento', 'concluida']),
  inicio: textoNulo,
  fim: textoNulo,
  sensacao: z
    .union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)])
    .nullable(),
  notas: textoNulo,
  cardioMin: numNulo.optional(),
  cardios: z
    .array(
      z.object({
        id,
        tipo: z.enum(TIPOS_CARDIO),
        minutos: z.number(),
        distanciaKm: numNulo,
      }),
    )
    .optional(),
  encurtada: z
    .object({
      minutos: z.union([z.literal(20), z.literal(30), z.literal(45)]),
      seriesOriginais: z.number(),
    })
    .nullable()
    .optional(),
  academiaId: textoNulo.optional(),
  corrigidaEm: z.string().optional(),
})

const serie = z.object({
  atualizadoEm: z.string().optional(),
  id,
  sessaoId: id,
  exercicioId: id.nullable(),
  nomeExercicio: z.string(),
  chave: z.string(),
  grupo,
  ordemExercicio: z.number(),
  ordem: z.number(),
  cargaKg: numNulo,
  placas: numNulo.optional(),
  reps: numNulo,
  feita: z.boolean(),
  feitaEm: textoNulo,
  origemId: textoNulo.optional(),
  trocadoDe: textoNulo.optional(),
  corpoKg: numNulo.optional(),
  ajusteKg: numNulo.optional(),
  segundos: numNulo.optional(),
  conjunto: textoNulo.optional(),
  quedas: z
    .array(
      z.object({
        cargaKg: numNulo,
        placas: numNulo.optional(),
        ajusteKg: numNulo.optional(),
        reps: numNulo,
      }),
    )
    .optional(),
  leve: z.boolean().optional(),
  editada: z.boolean().optional(),
})

const pesagem = z.object({
  atualizadoEm: z.string().optional(),
  id,
  data,
  pesoKg: z.number(),
  cinturaCm: numNulo,
  nota: textoNulo,
  origem: z.enum(['manual', 'health_connect']).optional(),
  origemId: z.string().optional(),
})

export const esquemaBackup = z.object({
  app: z.literal('bora'),
  versao: z.literal(1),
  exportadoEm: z.string(),
  perfil: perfil.nullable(),
  fichas: z.array(ficha),
  treinos: z.array(treino),
  exercicios: z.array(exercicio),
  sessoes: z.array(sessao),
  series: z.array(serie),
  pesagens: z.array(pesagem),
})

function semMarca<T extends object>(linhas: T[]): T[] {
  return linhas.map((linha) => {
    const copia = { ...linha } as T & { sincronizadoEm?: string }
    delete copia.sincronizadoEm
    return copia
  })
}

export async function exportarBackup(): Promise<DadosBackup> {
  return db.transaction(
    'r',
    [db.perfil, db.fichas, db.treinos, db.exercicios, db.sessoes, db.series, db.pesagens],
    async () => ({
      app: 'bora' as const,
      versao: 1 as const,
      exportadoEm: new Date().toISOString(),
      perfil: semMarca(await db.perfil.toArray())[0] ?? null,
      fichas: semMarca(await db.fichas.toArray()),
      treinos: semMarca(await db.treinos.toArray()),
      exercicios: semMarca(await db.exercicios.toArray()),
      sessoes: semMarca(await db.sessoes.toArray()),
      series: semMarca(await db.series.toArray()),
      pesagens: semMarca(await db.pesagens.toArray()),
    }),
  )
}

export async function importarBackup(json: unknown): Promise<void> {
  const resultado = esquemaBackup.safeParse(json)
  if (!resultado.success) throw new Error('Arquivo de backup inválido.')
  const d = resultado.data
  if (d.fichas.filter((f) => f.ativa).length > 1) {
    throw new Error('Backup inválido: mais de uma ficha ativa.')
  }
  if (d.sessoes.filter((s) => s.status === 'em_andamento').length > 1) {
    throw new Error('Backup inválido: mais de um treino em andamento.')
  }
  await db.transaction('rw', tabelasDeDados(), async () => {
    for (const t of tabelasDeDados()) await t.clear()
    if (d.perfil) await db.perfil.add(d.perfil)
    await db.fichas.bulkAdd(d.fichas)
    await db.treinos.bulkAdd(d.treinos)
    await db.exercicios.bulkAdd(d.exercicios)
    await db.sessoes.bulkAdd(d.sessoes)
    await db.series.bulkAdd(d.series)
    await db.pesagens.bulkAdd(d.pesagens)
  })
}

function tabelasDeDados() {
  return [...TABELAS_SINCRONIZADAS.map((n) => db.table(n)), db.pacotes]
}

export async function apagarTudo(): Promise<void> {
  const tabelas = tabelasSemFotos(db)
  await db.transaction('rw', tabelas, async (tx) => {
    transacaoSemMarcas(tx)
    for (const t of tabelas) await t.clear()
  })
}
