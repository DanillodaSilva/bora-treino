import type { DataISO, Serie, Sessao } from '@/tipos'
import { diferencaDias, inicioSemana, somarDias } from './datas'
import { contarNaSemana, diasTreinados, minutosDoTreino } from './estatisticas'
import { formatoDaSerie } from './formatoSerie'
import { linhaDe } from './linhaDeCarga'
import { estadoDoXp, ganhosPorDia } from './mascote'
import type { EstadoMedalha } from './medalhas'
import { GRUPOS_MUSCULO, mediaPorSemana, seriesPorGrupo } from './musculos'
import { arredondarMeio, e1rm, volume } from './progressao'
import { elefantesDe, mesDe, type EntradaResumo } from './resumoMes'
import { percorrerSemanas } from './semanas'

export const TREINOS_MINIMOS = 10
export const HORAS_MAX = 4
export const CARDIO_MINIMO = 60
const EVOLUCAO = { treinos: 6, dias: 56, janela: 28 }
const DIA_DE_AVISO = 15

type SessaoDoAno = EntradaResumo['sessoes'][number] & Pick<Sessao, 'cardios'>
type SerieDoAno = EntradaResumo['series'][number] & Pick<Serie, 'leve'>

export interface EntradaRetrospectiva {
  ano: number
  hoje: DataISO
  sessoes: SessaoDoAno[]
  series: SerieDoAno[]
  diasPorSemana: number
  missoes?: EntradaResumo['missoes']
  medalhas?: EstadoMedalha[]
}

export interface Evolucao {
  linha: string
  nome: string
  deKg: number
  paraKg: number
  pct: number
}

export type Retrospectiva = ReturnType<typeof retrospectiva>

const anoDe = (data: DataISO) => Number(data.slice(0, 4))

export function anosComRetrospectiva(
  sessoes: Pick<Sessao, 'data' | 'status'>[],
): { ano: number; treinos: number }[] {
  const porAno = new Map<number, number>()
  for (const s of sessoes)
    if (s.status === 'concluida') porAno.set(anoDe(s.data), (porAno.get(anoDe(s.data)) ?? 0) + 1)
  return [...porAno]
    .filter(([, treinos]) => treinos >= TREINOS_MINIMOS)
    .map(([ano, treinos]) => ({ ano, treinos }))
    .sort((a, b) => b.ano - a.ano)
}

export function retrospectivaParaAvisar(
  sessoes: Pick<Sessao, 'data' | 'status'>[],
  vistos: string[],
  hoje: DataISO,
): number | null {
  const mesDia = hoje.slice(5)
  const ano = mesDia >= `12-${DIA_DE_AVISO}` ? anoDe(hoje) : mesDia < '02' ? anoDe(hoje) - 1 : null
  if (!ano || vistos.includes(String(ano))) return null
  return anosComRetrospectiva(sessoes).some((a) => a.ano === ano) ? ano : null
}

function mesCampeao(dias: DataISO[]): { mes: string; dias: number } | null {
  const porMes = new Map<string, number>()
  for (const d of dias) porMes.set(mesDe(d), (porMes.get(mesDe(d)) ?? 0) + 1)
  const [melhor] = [...porMes].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))
  return melhor ? { mes: melhor[0], dias: melhor[1] } : null
}

function favorito(series: SerieDoAno[]): { nome: string; series: number } | null {
  const porChave = new Map<string, { nome: string; series: number; treinos: Set<string> }>()
  for (const s of series) {
    if (!s.feita) continue
    const item = porChave.get(s.chave) ?? { nome: s.nomeExercicio, series: 0, treinos: new Set() }
    item.series++
    item.treinos.add(s.sessaoId)
    porChave.set(s.chave, item)
  }
  const [melhor] = [...porChave.values()].sort(
    (a, b) =>
      b.series - a.series ||
      b.treinos.size - a.treinos.size ||
      a.nome.localeCompare(b.nome, 'pt-BR'),
  )
  return melhor ? { nome: melhor.nome, series: melhor.series } : null
}

export function maiorEvolucao(series: (SerieDoAno & { data: DataISO })[]): Evolucao | null {
  const porLinha = new Map<string, { nome: string; pontos: [DataISO, string, number][] }>()
  for (const s of series) {
    const valor =
      s.feita && !s.leve && formatoDaSerie(s) === 'carga' ? e1rm(s.cargaKg, s.reps) : null
    if (valor === null) continue
    const item = porLinha.get(linhaDe(s)) ?? { nome: s.nomeExercicio, pontos: [] }
    item.pontos.push([s.data, s.sessaoId, valor])
    porLinha.set(linhaDe(s), item)
  }
  const evolucoes = [...porLinha].flatMap(([linha, { nome, pontos }]) => {
    const datas = pontos.map(([data]) => data).sort()
    const [primeira, ultima] = [datas[0], datas[datas.length - 1]]
    if (new Set(pontos.map(([, id]) => id)).size < EVOLUCAO.treinos) return []
    if (diferencaDias(ultima, primeira) < EVOLUCAO.dias) return []
    const melhor = (vale: (data: DataISO) => boolean) =>
      Math.max(...pontos.filter(([data]) => vale(data)).map(([, , v]) => v))
    const de = melhor((d) => diferencaDias(d, primeira) < EVOLUCAO.janela)
    const para = melhor((d) => diferencaDias(ultima, d) < EVOLUCAO.janela)
    const [deKg, paraKg] = [arredondarMeio(de), arredondarMeio(para)]
    if (paraKg <= deKg) return []
    return [{ linha, nome, deKg, paraKg, pct: ((para - de) / de) * 100 }]
  })
  const [maior] = evolucoes.sort((a, b) => b.pct - a.pct || a.nome.localeCompare(b.nome, 'pt-BR'))
  return maior ? { ...maior, pct: Math.round(maior.pct) } : null
}

function maiorSequencia(
  dias: Set<DataISO>,
  meta: number,
  inicio: DataISO,
  fim: DataISO,
  hoje: DataISO,
): number {
  const contagens: number[] = []
  const primeira = inicioSemana(inicio)
  for (
    let s = primeira < inicio ? somarDias(primeira, 7) : primeira;
    s <= fim;
    s = somarDias(s, 7)
  ) {
    const feitos = contarNaSemana(dias, s)
    if (hoje > somarDias(s, 6) || feitos >= meta) contagens.push(feitos)
  }
  return percorrerSemanas(contagens, meta).maior
}

export function retrospectiva(e: EntradaRetrospectiva) {
  const inicio = `${e.ano}-01-01`
  const ultimoDia = `${e.ano}-12-31`
  const fim = e.hoje < ultimoDia ? e.hoje : ultimoDia
  const concluidas = e.sessoes.filter((s) => s.status === 'concluida')
  const doAno = concluidas.filter((s) => s.data >= inicio && s.data <= ultimoDia)
  const datas = new Map(doAno.map((s) => [s.id, s.data]))
  const series = e.series.flatMap((s) => {
    const data = datas.get(s.sessaoId)
    return data ? [{ ...s, data }] : []
  })

  const dias = [...diasTreinados(doAno)].sort()
  const minutos = doAno.reduce((soma, s) => soma + Math.min(minutosDoTreino(s), HORAS_MAX * 60), 0)
  const toneladas = Math.round(volume(series).volumeKg / 100) / 10

  const porGrupo = seriesPorGrupo(e.series, e.sessoes, inicio, ultimoDia)
  const top = GRUPOS_MUSCULO.reduce((a, b) => (porGrupo[b] > porGrupo[a] ? b : a))
  const mapa = { ...porGrupo }
  const decorridos = diferencaDias(fim, dias[0] ?? inicio) + 1
  for (const g of GRUPOS_MUSCULO) mapa[g] = mediaPorSemana(porGrupo[g], Math.max(7, decorridos))

  let antes = 0
  let xp = 0
  for (const g of ganhosPorDia(e)) {
    if (g.data < inicio) antes += g.total
    else if (g.data <= ultimoDia) xp += g.total
  }

  const cardioMin = doAno.reduce((soma, s) => soma + (s.cardioMin ?? 0), 0)
  const km = doAno
    .flatMap((s) => s.cardios ?? [])
    .reduce((soma, c) => soma + (c.distanciaKm ?? 0), 0)

  return {
    ano: e.ano,
    emAndamento: e.hoje <= ultimoDia,
    treinos: doAno.length,
    dias: dias.length,
    mes: mesCampeao(dias),
    horas: Math.round(minutos / 60),
    toneladas,
    elefantes: elefantesDe(toneladas),
    favorito: favorito(series),
    evolucao: maiorEvolucao(series),
    musculoTop: porGrupo[top] > 0 ? { grupo: top, series: porGrupo[top] } : null,
    mapa,
    semanas: maiorSequencia(new Set(dias), e.diasPorSemana, inicio, ultimoDia, e.hoje),
    cardio:
      cardioMin >= CARDIO_MINIMO ? { minutos: cardioMin, km: Math.round(km * 10) / 10 } : null,
    capi: {
      antes: estadoDoXp(antes),
      depois: estadoDoXp(antes + xp),
      medalhas: (e.medalhas ?? [])
        .filter((m) => m.conquistadaEm && m.conquistadaEm >= inicio && m.conquistadaEm <= ultimoDia)
        .map((m) => m.id),
    },
  }
}
