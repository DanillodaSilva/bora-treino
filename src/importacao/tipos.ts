import { z } from 'zod'
import { novoId } from '@/db/banco'
import type { FichaCompleta } from '@/db/consultas'
import { agora } from '@/dominio/datas'
import { noCatalogo } from '@/dominio/equivalentes'
import { FAIXA_PADRAO, SEGUNDOS_MAX, SEGUNDOS_MIN } from '@/dominio/formatoSerie'
import { normalizarNome } from '@/dominio/formatos'
import { GRUPOS, grupoAutomatico } from '@/dominio/grupos'
import { normalizarConjuntos } from '@/dominio/ordem'
import type {
  DataISO,
  DiaSemana,
  ExercicioPlano,
  Ficha,
  Grupo,
  OrigemFicha,
  TipoSerie,
  Treino,
} from '@/tipos'

export type Confianca = 'alta' | 'media' | 'baixa'

export const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'] as const
export const MAX_TREINOS = LETRAS.length

export interface ExercicioFonte {
  nome: string
  grupo?: Grupo
  series: number | null
  repsMin: number | null
  repsMax: number | null
  repsTexto?: string | null
  descansoSeg: number | null
  cargaKg: number | null
  observacao?: string | null
  confianca?: Confianca
  tipo?: TipoSerie
  segMin?: number | null
  segMax?: number | null
  juntaComAnterior?: boolean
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
  tipo?: TipoSerie
  segMin?: number | null
  segMax?: number | null
  conjunto?: string | null
  recomecarCom?: ExercicioPlano['recomecarCom']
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
    tipo: z.enum(['reps', 'tempo']).optional(),
    segMin: numeroOuNulo(SEGUNDOS_MIN, SEGUNDOS_MAX).optional(),
    segMax: numeroOuNulo(SEGUNDOS_MIN, SEGUNDOS_MAX).optional(),
  })
  .refine(
    (e) => e.tipo === 'tempo' || e.repsMin === null || e.repsMax === null || e.repsMin <= e.repsMax,
    { message: 'O mínimo de repetições passa do máximo', path: ['repsMin'] },
  )
  .refine((e) => e.tipo !== 'tempo' || !e.segMin || !e.segMax || e.segMin <= e.segMax, {
    message: 'O mínimo de segundos passa do máximo',
    path: ['segMin'],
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

export function faixaDoNome(nome: string): Pick<RascunhoExercicio, 'tipo' | 'segMin' | 'segMax'> {
  return noCatalogo(nome)?.porTempo ? { tipo: 'tempo', ...FAIXA_PADRAO } : { tipo: 'reps' }
}

export function exercicioVazio(nome = ''): RascunhoExercicio {
  return {
    ...faixaDoNome(nome),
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
        tipo: e.tipo ?? 'reps',
        segMin: e.segMin ?? null,
        segMax: e.segMax ?? null,
        conjunto: e.conjunto ?? null,
        ...(e.recomecarCom && { recomecarCom: e.recomecarCom }),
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
      normalizarConjuntos(t.exercicios).forEach((e, i) => {
        const nome = e.nome.trim()
        const tempo = e.tipo === 'tempo'
        const semReps = tempo || (e.repsMin === null && e.repsMax === null)
        exercicios.push({
          id: e.id,
          treinoId: t.id,
          ordem: i,
          nome,
          chave: normalizarNome(nome),
          grupo: e.grupo,
          series: e.series,
          repsMin: tempo ? null : e.repsMin,
          repsMax: tempo ? null : e.repsMax,
          repsTexto: semReps && !tempo ? e.repsTexto?.trim() || null : null,
          descansoSeg: e.descansoSeg,
          cargaInicialKg: e.cargaInicialKg,
          incrementoKg: e.incrementoKg,
          observacao: e.observacao?.trim() || null,
          ...(tempo && { tipo: 'tempo', segMin: e.segMin ?? null, segMax: e.segMax ?? null }),
          ...(e.conjunto && { conjunto: e.conjunto }),
          ...(e.recomecarCom &&
            !tempo &&
            e.chaveOriginal === normalizarNome(nome) && { recomecarCom: e.recomecarCom }),
        })
      })
    })
  return { ficha, treinos, exercicios }
}

export function renomeiaHistorico(e: RascunhoExercicio, nome: string): boolean {
  return e.chaveOriginal !== null && normalizarNome(nome) !== e.chaveOriginal
}

function faixaDaFonte(e: ExercicioFonte): Pick<RascunhoExercicio, 'tipo' | 'segMin' | 'segMax'> {
  if (e.tipo === 'tempo') return { tipo: 'tempo', segMin: e.segMin, segMax: e.segMax }
  const semFaixa = e.repsMin === null && e.repsMax === null && !e.repsTexto
  return semFaixa ? faixaDoNome(e.nome) : { tipo: 'reps' }
}

function comConjuntos(exercicios: ExercicioFonte[]) {
  const lista: { e: ExercicioFonte; conjunto: string | null }[] = []
  for (const e of exercicios) {
    const anterior = lista[lista.length - 1]
    if (e.juntaComAnterior && anterior) anterior.conjunto ??= novoId()
    lista.push({ e, conjunto: e.juntaComAnterior && anterior ? anterior.conjunto : null })
  }
  return normalizarConjuntos(lista)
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
      exercicios: comConjuntos(t.exercicios).map(({ e, conjunto }) => ({
        ...exercicioVazio(e.nome),
        ...(e.grupo && { grupo: e.grupo }),
        ...faixaDaFonte(e),
        conjunto,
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
