import type { ConfigUnidade, DataISO, ExercicioPlano, Id, Perfil, SemanaLeve } from '@/tipos'
import { diferencaDias, somarDias } from './datas'
import { ehComposto } from './equivalentes'
import { linhaDeCarga, planoNaLinha, type PerfilDasLinhas } from './linhaDeCarga'
import { melhor1rm, pontosFirmes, type HistoricoDaMeta } from './metas'
import { historicoPorChave, type PontoExercicio } from './progressao'

export const DIAS_DE_SILENCIO = 28
export const DIAS_SEMANA_LEVE = 7
const SESSOES_NA_JANELA = 4
const SESSOES_ANTES = 2
const INCREMENTO = 2.5

export interface Estagnado {
  melhor: number
  recente: number
  cargaKg: number
  sessoes: number
}

interface Contexto {
  pontos: PontoExercicio[]
  hoje: DataISO
  ignoradaEm?: DataISO | null
  semanaLeve?: boolean
  mudouEm?: DataISO | null
}

export function exercicioParado(c: Contexto): Estagnado | null {
  const recente = (data?: DataISO | null) =>
    !!data && diferencaDias(c.hoje, data) < DIAS_DE_SILENCIO
  if (c.semanaLeve || recente(c.ignoradaEm) || recente(c.mudouEm)) return null
  const corte = somarDias(c.hoje, -27)
  const firmes = pontosFirmes(c.pontos, c.hoje)
  const janela = firmes.filter((p) => p.data >= corte)
  const antes = firmes.filter((p) => p.data < corte)
  if (janela.length < SESSOES_NA_JANELA || antes.length < SESSOES_ANTES) return null
  if (melhor1rm(janela) > melhor1rm(antes)) return null
  return {
    melhor: melhor1rm(antes),
    recente: melhor1rm(janela),
    cargaKg: janela.at(-1)!.cargaKg ?? 0,
    sessoes: janela.length,
  }
}

export interface ExercicioParado {
  plano: ExercicioPlano
  parado: Estagnado
}

export function exerciciosParados(
  planos: ExercicioPlano[],
  { sessoes, series }: HistoricoDaMeta,
  perfil:
    | (Pick<Perfil, 'estagnacaoIgnorada' | 'semanasLeves'> & Partial<NonNullable<PerfilDasLinhas>>)
    | null
    | undefined,
  hoje: DataISO,
  academiaId?: Id | null,
): ExercicioParado[] {
  const historico = historicoPorChave(sessoes, series)
  const porChave = new Map<string, ExercicioPlano[]>()
  for (const p of planos) porChave.set(p.chave, [...(porChave.get(p.chave) ?? []), p])
  return [...porChave]
    .flatMap(([chave, iguais]) => {
      const linha = linhaDeCarga(perfil, chave, academiaId)
      const pontos = historico.get(linha) ?? []
      if (iguais[0].tipo === 'tempo' || pontos.at(-1)?.formato) return []
      const parado = exercicioParado({
        pontos,
        hoje,
        ignoradaEm: perfil?.estagnacaoIgnorada?.[linha],
        semanaLeve: !!semanaLeveEm(perfil?.semanasLeves, chave, hoje),
        mudouEm: iguais
          .map((p) => planoNaLinha(perfil, p, linha).recomecarCom?.desde ?? '')
          .sort()
          .at(-1),
      })
      return parado ? [{ plano: iguais[0], parado }] : []
    })
    .sort((a, b) => b.parado.sessoes - a.parado.sessoes)
}

export function semanaLeveEm(
  semanas: SemanaLeve[] | undefined,
  chave: string,
  data: DataISO,
): SemanaLeve | null {
  return semanas?.find((s) => s.chave === chave && s.de <= data && data <= s.ate) ?? null
}

export interface Faixa {
  min: number
  max: number
}

export function faixaNova(nome: string, repsMax: number | null): Faixa | null {
  if (repsMax === null) return null
  if (repsMax <= 8) return { min: 10, max: 12 }
  if (ehComposto(nome)) return { min: 6, max: 8 }
  return repsMax < 15 ? { min: 12, max: 15 } : { min: 8, max: 10 }
}

const passoDe = (incrementoKg: number) => (incrementoKg > 0 ? incrementoKg : INCREMENTO)

function paraBaixo(valor: number, passo: number): number {
  return Math.floor(Math.round((valor / passo) * 1e6) / 1e6) * passo
}

export function cargaParaRecomecar(
  umRm: number,
  repsMax: number,
  incrementoKg: number,
  config: ConfigUnidade,
): number {
  const kg = umRm / (1 + repsMax / 30)
  if (config.unidade === 'placa') return Math.max(1, paraBaixo(kg / (config.kgPorPlaca ?? 1), 1))
  const passo = passoDe(incrementoKg)
  return Math.max(passo, paraBaixo(kg, passo))
}

export function cargaLeve(
  valor: number | null,
  unidade: ConfigUnidade['unidade'],
  incrementoKg: number,
): number | null {
  if (valor === null || valor <= 0) return valor
  if (unidade === 'placa') return Math.max(1, paraBaixo(valor * 0.9, 1))
  const passo = passoDe(incrementoKg)
  return Math.max(Math.min(valor, passo), paraBaixo(valor * 0.9, passo))
}

export function seriesLeves(series: number): number {
  return series <= 2 ? series : Math.max(2, series - 1)
}

type ComRecomeco = Pick<ExercicioPlano, 'recomecarCom'>

export function recomecoVigente(
  plano: ComRecomeco | null | undefined,
  ultimaData: DataISO | null,
): number | null {
  const r = plano?.recomecarCom
  if (!r || (ultimaData !== null && ultimaData >= r.desde)) return null
  return r.valor
}
