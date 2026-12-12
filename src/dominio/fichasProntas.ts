import {
  FICHAS_PRONTAS,
  TREINOS_PRONTOS,
  type FichaPronta,
  type LocalTreino,
} from '@/fichas/prontas'
import { lerSintaxe } from '@/importacao/parserSintaxe'
import { LETRAS, type FichaFonte } from '@/importacao/tipos'
import type { DiaSemana, Experiencia, ExercicioPlano, Grupo, Objetivo } from '@/tipos'

export const TEXTO_CUIDADO =
  'Ficha geral, feita para começar. Ela não substitui um profissional de educação física. Se sentir dor, pare e procure orientação.'

export const MIN_DIAS = 2
export const MAX_DIAS = 6
const MAX_SUGESTOES = 3
const MAX_MUSCULOS = 4
const SERIES_INICIANTE = 3
const SERIES_AVANCADO = 5
const REFORCADOS = 2

const DIAS_SUGERIDOS: Record<number, DiaSemana[]> = {
  2: [1, 4],
  3: [1, 3, 5],
  4: [1, 2, 4, 5],
  5: [1, 2, 3, 4, 5],
  6: [1, 2, 3, 4, 5, 6],
}

export function diasSugeridos(porSemana: number): DiaSemana[] {
  return [...DIAS_SUGERIDOS[Math.min(MAX_DIAS, Math.max(MIN_DIAS, Math.round(porSemana)))]]
}

export interface Preferencias {
  local: LocalTreino
  dias: DiaSemana[]
  objetivo: Objetivo
  experiencia: Experiencia
}

export interface Sugestao {
  ficha: FichaPronta
  pontos: number
}

function pontosDa(ficha: FichaPronta, p: Preferencias): number {
  return (
    100 -
    20 * Math.abs(p.dias.length - ficha.diasIdeais) +
    (ficha.objetivos.includes(p.objetivo) ? 10 : 0) +
    (ficha.experiencias.includes(p.experiencia) ? 10 : 0)
  )
}

export function sugerirFichas(p: Preferencias): Sugestao[] {
  return FICHAS_PRONTAS.filter(
    (f) => f.local === p.local && !(f.id === 'forca-3' && p.experiencia === 'iniciante'),
  )
    .map((ficha) => ({ ficha, pontos: pontosDa(ficha, p) }))
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, MAX_SUGESTOES)
}

export function musculosDoTreino(exercicios: Pick<ExercicioPlano, 'grupo' | 'series'>[]): Grupo[] {
  const series = new Map<Grupo, number>()
  for (const e of exercicios) series.set(e.grupo, (series.get(e.grupo) ?? 0) + e.series)
  return [...series]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_MUSCULOS)
    .map(([grupo]) => grupo)
}

export function distribuirDias(treinos: number, dias: DiaSemana[]): DiaSemana[][] {
  const lista: DiaSemana[][] = Array.from({ length: treinos }, () => [])
  if (treinos > 0) [...dias].sort((a, b) => a - b).forEach((dia, i) => lista[i % treinos].push(dia))
  return lista
}

function seriesPara(series: number, posicao: number, experiencia: Experiencia): number {
  if (experiencia === 'iniciante') return Math.min(series, SERIES_INICIANTE)
  if (experiencia === 'avancado' && posicao < REFORCADOS)
    return Math.max(series, Math.min(series + 1, SERIES_AVANCADO))
  return series
}

export function montarFichaPronta(
  ficha: FichaPronta,
  dias: DiaSemana[],
  experiencia: Experiencia,
): FichaFonte {
  const porTreino = distribuirDias(ficha.treinos.length, dias)
  return {
    nome: ficha.nome,
    treinos: ficha.treinos.map((codigo, i) => {
      const { nome, texto } = TREINOS_PRONTOS[codigo]
      const { fonte } = lerSintaxe([`Treino ${LETRAS[i]}: ${nome}`, ...texto.split('\n')])
      return {
        letra: LETRAS[i],
        nome,
        dias: porTreino[i],
        exercicios: fonte.treinos[0].exercicios.map((e, j) => ({
          ...e,
          series: seriesPara(e.series ?? SERIES_INICIANTE, j, experiencia),
        })),
      }
    }),
  }
}
