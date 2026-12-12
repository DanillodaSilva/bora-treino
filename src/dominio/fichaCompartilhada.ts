import { z } from 'zod'
import type { DiaSemana, ExercicioPlano, Ficha, Grupo, Treino } from '@/tipos'
import { SEGUNDOS_MAX, SEGUNDOS_MIN } from './formatoSerie'
import { GRUPOS, grupoAutomatico } from './grupos'

export const NOME_MAX = 60
export const BYTES_MAX = 32 * 1024

// eslint-disable-next-line no-control-regex
const INVISIVEIS = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\s]+/g
const limpo = z.string().transform((s) => s.replace(INVISIVEIS, ' ').trim())
const nome = limpo.pipe(z.string().min(1).max(NOME_MAX))
const numero = (min: number, max: number) => z.number().int().min(min).max(max).nullable()
const emOrdem = (min: number | null, max: number | null) =>
  min === null || max === null || min <= max

const esquemaExercicio = z
  .object({
    nome,
    grupo: z
      .enum(GRUPOS as [Grupo, ...Grupo[]])
      .nullable()
      .catch(null),
    series: z.number().int().min(1).max(10),
    tipo: z.enum(['reps', 'tempo']),
    repsMin: numero(1, 100),
    repsMax: numero(1, 100),
    repsTexto: limpo.pipe(z.string().max(30)).nullable(),
    segMin: numero(SEGUNDOS_MIN, SEGUNDOS_MAX),
    segMax: numero(SEGUNDOS_MIN, SEGUNDOS_MAX),
    descansoSeg: numero(0, 600),
    conjunto: numero(0, 29),
  })
  .refine((e) => emOrdem(e.repsMin, e.repsMax) && emOrdem(e.segMin, e.segMax))
  .transform((e) => ({ ...e, grupo: e.grupo ?? grupoAutomatico(e.nome) }))

const esquemaFicha = z.object({
  v: z.literal(1),
  nome,
  treinos: z
    .array(
      z.object({
        nome,
        dias: z
          .array(z.number().int().min(1).max(7))
          .max(7)
          .transform((dias) => [...new Set(dias)].sort((a, b) => a - b) as DiaSemana[]),
        exercicios: z.array(esquemaExercicio).min(1).max(30),
      }),
    )
    .min(1)
    .max(6),
})

export type FichaCompartilhada = z.output<typeof esquemaFicha>

const bytes = (dado: unknown) => new TextEncoder().encode(JSON.stringify(dado) ?? '').length

export function lerFichaCompartilhada(dado: unknown): FichaCompartilhada | null {
  if (bytes(dado) > BYTES_MAX) return null
  return esquemaFicha.safeParse(dado).data ?? null
}

interface Completa {
  ficha: Pick<Ficha, 'nome'>
  treinos: Treino[]
  exercicios: Record<string, ExercicioPlano[]>
}

export function prepararFicha(completa: Completa, nomeDaFicha: string): FichaCompartilhada | null {
  return lerFichaCompartilhada({
    v: 1,
    nome: nomeDaFicha,
    treinos: completa.treinos
      .map((t) => ({ t, lista: completa.exercicios[t.id] ?? [] }))
      .filter(({ lista }) => lista.length > 0)
      .map(({ t, lista }) => {
        const conjuntos = [...new Set(lista.flatMap((e) => e.conjunto ?? []))]
        return {
          nome: t.nome,
          dias: t.dias,
          exercicios: lista.map((e) => ({
            nome: e.nome,
            grupo: e.grupo,
            series: e.series,
            tipo: e.tipo ?? 'reps',
            repsMin: e.repsMin,
            repsMax: e.repsMax,
            repsTexto: e.repsTexto,
            segMin: e.segMin ?? null,
            segMax: e.segMax ?? null,
            descansoSeg: e.descansoSeg,
            conjunto: e.conjunto ? conjuntos.indexOf(e.conjunto) : null,
          })),
        }
      }),
  })
}
