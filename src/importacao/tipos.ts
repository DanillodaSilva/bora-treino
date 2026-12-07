import { z } from 'zod'
import { novoId } from '@/db/banco'
import type { FichaCompleta } from '@/db/consultas'
import { agora } from '@/dominio/datas'
import { normalizarNome } from '@/dominio/formatos'
import { GRUPOS, grupoAutomatico } from '@/dominio/grupos'
import type { DataISO, DiaSemana, ExercicioPlano, Ficha, Grupo, OrigemFicha, Treino } from '@/tipos'

export type Confianca = 'alta' | 'media' | 'baixa'

export const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'] as const
export const MAX_TREINOS = LETRAS.length

export interface ExercicioFonte {
  nome: string
  series: number | null
  repsMin: number | null
  repsMax: number | null
  repsTexto?: string | null
  descansoSeg: number | null
  cargaKg: number | null
  observacao?: string | null
  confianca?: Confianca
}

export interface TreinoFonte {
  letra?: string
  nome: string
  dias: DiaSemana[]
  exercicios: ExercicioFonte[]
}

export interface FichaFonte {
  nome: string
  inicio?: DataISO | null
  observacoes?: string | null
  treinos: TreinoFonte[]
}

export interface Leitura {
  origem: OrigemFicha
  fonte: FichaFonte
  naoReconhecidas: string[]
  avisos: string[]
}

export interface RascunhoExercicio {
  id: string
  nome: string
  grupo: Grupo
  series: number
  repsMin: number | null
  repsMax: number | null
  repsTexto: string | null
  descansoSeg: number | null
  cargaInicialKg: number | null
  incrementoKg: number
  observacao: string | null
  chaveOriginal: string | null
  confianca?: Confianca
}

export interface RascunhoTreino {
  id: string
  nome: string
  dias: DiaSemana[]
  exercicios: RascunhoExercicio[]
}

export interface RascunhoFicha {
  nome: string
  inicio: DataISO
  observacoes: string | null
  treinos: RascunhoTreino[]
}

const numeroOuNulo = (min: number, max: number) => z.number().min(min).max(max).nullable()

export const esquemaExercicio = z
  .object({
    nome: z.string().trim().min(1, 'Dê um nome ao exercício').max(60, 'Use até 60 letras'),
    grupo: z.enum(GRUPOS as [Grupo, ...Grupo[]]),
    series: z.number().int().min(1, 'De 1 a 10 séries').max(10, 'De 1 a 10 séries'),
    repsMin: numeroOuNulo(1, 100),
    repsMax: numeroOuNulo(1, 100),
    repsTexto: z.string().trim().max(30).nullable(),
    descansoSeg: numeroOuNulo(0, 600),
    cargaInicialKg: numeroOuNulo(0, 500),
    incrementoKg: z.number().min(0.25, 'Mínimo de 0,25 kg').max(20, 'Até 20 kg'),
    observacao: z.string().trim().max(120, 'Use até 120 letras').nullable(),
  })
  .refine((e) => e.repsMin === null || e.repsMax === null || e.repsMin <= e.repsMax, {
    message: 'O mínimo de repetições passa do máximo',
    path: ['repsMin'],
  })

export const esquemaRascunho = z.object({
  nome: z.string().trim().min(1, 'Dê um nome à ficha').max(60),
  inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  treinos: z
    .array(
      z.object({
        nome: z.string().trim().min(1, 'Dê um nome ao treino').max(60),
        dias: z.array(z.number().int().min(1).max(7)),
        exercicios: z.array(esquemaExercicio),
      }),
    )
    .max(MAX_TREINOS, `No máximo ${MAX_TREINOS} treinos`)
    .refine((ts) => ts.some((t) => t.exercicios.length > 0), {
      message: 'Adicione pelo menos um exercício',
    }),
})

export function exercicioVazio(nome = ''): RascunhoExercicio {
  return {
    id: novoId(),
    nome,
    grupo: nome ? grupoAutomatico(nome) : 'outro',
    series: 3,
    repsMin: 8,
    repsMax: 12,
    repsTexto: null,
    descansoSeg: 90,
    cargaInicialKg: null,
    incrementoKg: 2.5,
    observacao: null,
    chaveOriginal: null,
  }
}

export function treinoVazio(indice: number): RascunhoTreino {
  return { id: novoId(), nome: `Treino ${LETRAS[indice] ?? ''}`.trim(), dias: [], exercicios: [] }
}

export function rascunhoVazio(inicio: DataISO): RascunhoFicha {
  return { nome: 'Minha ficha', inicio, observacoes: null, treinos: [treinoVazio(0)] }
}

export function rascunhoDeFicha(completa: FichaCompleta): RascunhoFicha {
  return {
    nome: completa.ficha.nome,
    inicio: completa.ficha.inicio,
    observacoes: completa.ficha.observacoes,
    treinos: completa.treinos.map((t) => ({
      id: t.id,
      nome: t.nome,
      dias: [...t.dias],
      exercicios: (completa.exercicios[t.id] ?? []).map((e) => ({
        id: e.id,
        nome: e.nome,
        grupo: e.grupo,
        series: e.series,
        repsMin: e.repsMin,
        repsMax: e.repsMax,
        repsTexto: e.repsTexto,
        descansoSeg: e.descansoSeg,
        cargaInicialKg: e.cargaInicialKg,
        incrementoKg: e.incrementoKg,
        observacao: e.observacao,
        chaveOriginal: e.chave,
      })),
    })),
  }
}

export function fichaDoRascunho(
  r: RascunhoFicha,
  base: Ficha | null,
  origem: OrigemFicha,
): { ficha: Ficha; treinos: Treino[]; exercicios: ExercicioPlano[] } {
  const ficha: Ficha = {
    id: base?.id ?? novoId(),
    nome: r.nome.trim(),
    inicio: r.inicio,
    ativa: base?.ativa ?? true,
    origem: base?.origem ?? origem,
    observacoes: r.observacoes?.trim() || null,
    criadaEm: base?.criadaEm ?? agora().toISOString(),
  }
  const treinos: Treino[] = []
  const exercicios: ExercicioPlano[] = []
  r.treinos
    .filter((t) => t.exercicios.length > 0)
    .forEach((t, ordem) => {
      treinos.push({
        id: t.id,
        fichaId: ficha.id,
        letra: LETRAS[ordem],
        nome: t.nome.trim(),
        dias: [...new Set(t.dias)].sort((a, b) => a - b),
        ordem,
      })
      t.exercicios.forEach((e, i) => {
        const nome = e.nome.trim()
        exercicios.push({
          id: e.id,
          treinoId: t.id,
          ordem: i,
          nome,
          chave: normalizarNome(nome),
          grupo: e.grupo,
          series: e.series,
          repsMin: e.repsMin,
          repsMax: e.repsMax,
          repsTexto: e.repsMin === null && e.repsMax === null ? e.repsTexto?.trim() || null : null,
          descansoSeg: e.descansoSeg,
          cargaInicialKg: e.cargaInicialKg,
          incrementoKg: e.incrementoKg,
          observacao: e.observacao?.trim() || null,
        })
      })
    })
  return { ficha, treinos, exercicios }
}

export function renomeiaHistorico(e: RascunhoExercicio, nome: string): boolean {
  return e.chaveOriginal !== null && normalizarNome(nome) !== e.chaveOriginal
}

export function rascunhoDeFonte(fonte: FichaFonte, inicio: DataISO): RascunhoFicha {
  return {
    nome: fonte.nome,
    inicio: fonte.inicio ?? inicio,
    observacoes: fonte.observacoes ?? null,
    treinos: fonte.treinos.slice(0, MAX_TREINOS).map((t) => ({
      id: novoId(),
      nome: t.nome,
      dias: [...t.dias],
      exercicios: t.exercicios.map((e) => ({
        ...exercicioVazio(e.nome),
        series: e.series ?? 3,
        repsMin: e.repsMin,
        repsMax: e.repsMax,
        repsTexto: e.repsTexto ?? null,
        descansoSeg: e.descansoSeg,
        cargaInicialKg: e.cargaKg,
        observacao: e.observacao ?? null,
        confianca: e.confianca,
      })),
    })),
  }
}

export function montarFicha(fonte: FichaFonte, origem: OrigemFicha, inicio: DataISO) {
  return fichaDoRascunho(rascunhoDeFonte(fonte, inicio), null, origem)
}
