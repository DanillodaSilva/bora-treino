import type { DataISO, Grupo, Serie, Sessao } from '@/tipos'
import { linhaDe } from './linhaDeCarga'
import { diferencaDias, fimMes, inicioMes, somarMeses } from './datas'
import { diasTreinados } from './estatisticas'
import { estadoDoXp, ganhosPorDia } from './mascote'
import { fmtCarga, fmtTempo } from './formatos'
import { formatoDaSerie, type FormatoSerie } from './formatoSerie'
import type { EstadoMedalha } from './medalhas'
import {
  GRUPOS_MUSCULO,
  mediaPorSemana,
  seriesPorGrupo,
  type GrupoMusculo,
  type SerieMusculo,
} from './musculos'
import {
  arredondarMeio,
  e1rm,
  ehRecordeSobre,
  maximosAnteriores,
  melhorSerie,
  parDaSerie,
  textoDaMelhor,
  volume,
  type Par,
} from './progressao'
import { semanasSeguidas } from './semanas'

export type MesISO = string

export const TONELADAS_POR_ELEFANTE = 6
export const DIAS_DE_AVISO = 7

type SessaoResumo = Pick<Sessao, 'id' | 'data' | 'tipo' | 'status' | 'inicio' | 'fim'> & {
  cardioMin?: number | null
}
type SerieResumo = SerieMusculo &
  Pick<Serie, 'reps' | 'corpoKg' | 'ajusteKg' | 'segundos'> & { linha?: string }

export interface EntradaResumo {
  mes: MesISO
  sessoes: SessaoResumo[]
  series: SerieResumo[]
  diasPorSemana: number
  missoes?: { data: DataISO; xp: number }[]
  medalhas?: EstadoMedalha[]
}

export interface RecordeDoMes {
  chave: string
  nome: string
  texto: string
  alta: string
  formato: FormatoSerie
  cargaKg: number | null
  reps: number | null
  altaKg: number
  altaPct: number
}

export interface ResumoMes {
  mes: MesISO
  inicio: DataISO
  fim: DataISO
  treinos: number
  diasTreinados: DataISO[]
  volumeKg: number
  toneladas: number
  elefantes: number
  comparacao: number | null
  recordes: RecordeDoMes[]
  totalRecordes: number
  musculoTop: { grupo: GrupoMusculo; series: number } | null
  mapa: Record<Grupo, number>
  capi: {
    antes: ReturnType<typeof estadoDoXp>
    depois: ReturnType<typeof estadoDoXp>
    xp: number
    medalhas: string[]
  }
  semanas: number
  cardioMin: number
}

export function mesDe(data: DataISO): MesISO {
  return data.slice(0, 7)
}

export function elefantesDe(toneladas: number): number {
  return Math.round((toneladas / TONELADAS_POR_ELEFANTE) * 2) / 2
}

export function textoElefantes(n: number): string | null {
  if (n <= 0) return null
  if (n === 0.5) return 'meio elefante'
  const inteiros = Math.floor(n)
  const base = inteiros === 1 ? '1 elefante' : `${inteiros} elefantes`
  return n === inteiros ? base : `${base} e meio`
}

export function compararVolume(atual: number, anterior: number): number | null {
  return anterior > 0 ? Math.round(((atual - anterior) / anterior) * 100) : null
}

export function mesesComResumo(
  sessoes: Pick<Sessao, 'data' | 'status'>[],
  hoje: DataISO,
): MesISO[] {
  const atual = mesDe(hoje)
  const meses = new Set(sessoes.filter((s) => s.status === 'concluida').map((s) => mesDe(s.data)))
  return [...meses].filter((m) => m < atual).sort((a, b) => b.localeCompare(a))
}

export function resumoParaAvisar(
  sessoes: Pick<Sessao, 'data' | 'status'>[],
  vistos: MesISO[],
  hoje: DataISO,
): MesISO | null {
  if (Number(hoje.slice(8)) > DIAS_DE_AVISO) return null
  const anterior = mesDe(somarMeses(inicioMes(hoje), -1))
  const teveTreino = sessoes.some((s) => s.status === 'concluida' && mesDe(s.data) === anterior)
  return teveTreino && !vistos.includes(anterior) ? anterior : null
}

function porChaveEFormato(series: SerieResumo[]): Map<string, SerieResumo[]> {
  const mapa = new Map<string, SerieResumo[]>()
  for (const s of series) {
    const formato = formatoDaSerie(s)
    if (!s.feita || formato === 'carga') continue
    const id = `${formato}|${linhaDe(s)}`
    const lista = mapa.get(id)
    if (lista) lista.push(s)
    else mapa.set(id, [s])
  }
  return mapa
}

function altaDoPar(serie: SerieResumo, pares: Par[], formato: 'corpo' | 'tempo'): string {
  const { intensidade, quantidade } = parDaSerie(serie, formato)
  const igual = pares.find((p) => p.intensidade === intensidade)
  if (!igual) {
    const maior = Math.max(...pares.map((p) => p.intensidade))
    return `+${fmtCarga(intensidade - maior)}`
  }
  const alta = quantidade - igual.quantidade
  if (formato === 'tempo') return `+${fmtTempo(alta)}`
  return `+${alta} ${alta === 1 ? 'rep' : 'reps'}`
}

function recordesSemCarga(antes: SerieResumo[], doMes: SerieResumo[]): RecordeDoMes[] {
  const anteriores = porChaveEFormato(antes)
  return [...porChaveEFormato(doMes).entries()]
    .flatMap(([id, lista]) => {
      const max = maximosAnteriores(anteriores.get(id) ?? [])
      const melhor = melhorSerie(lista.filter((s) => ehRecordeSobre(s, max)))
      const formato = melhor && formatoDaSerie(melhor)
      if (!melhor || !formato || formato === 'carga') return []
      return [
        {
          chave: linhaDe(melhor),
          nome: melhor.nomeExercicio,
          texto: textoDaMelhor(melhor),
          alta: altaDoPar(melhor, max[formato] ?? [], formato),
          formato,
          cargaKg: melhor.cargaKg,
          reps: melhor.reps,
          altaKg: 0,
          altaPct: 0,
        },
      ]
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

function recordesDeCarga(antes: SerieResumo[], doMes: SerieResumo[]): RecordeDoMes[] {
  const melhores = new Map<string, number>()
  for (const s of antes) {
    const valor = s.feita ? e1rm(s.cargaKg, s.reps) : null
    if (valor !== null) melhores.set(linhaDe(s), Math.max(valor, melhores.get(linhaDe(s)) ?? 0))
  }
  const porChave = new Map<string, SerieResumo[]>()
  for (const s of doMes) {
    const lista = porChave.get(linhaDe(s))
    if (lista) lista.push(s)
    else porChave.set(linhaDe(s), [s])
  }
  return [...porChave.entries()]
    .flatMap(([chave, lista]) => {
      const anterior = melhores.get(chave)
      const melhor = melhorSerie(lista)
      const novo = melhor && e1rm(melhor.cargaKg, melhor.reps)
      if (!anterior || !melhor || !novo || novo <= anterior) return []
      return [
        {
          chave,
          nome: melhor.nomeExercicio,
          texto: textoDaMelhor(melhor),
          alta: `+${fmtCarga(arredondarMeio(novo - anterior))}`,
          formato: 'carga' as const,
          cargaKg: melhor.cargaKg,
          reps: melhor.reps,
          altaKg: arredondarMeio(novo - anterior),
          altaPct: Math.round(((novo - anterior) / anterior) * 1000) / 10,
        },
      ]
    })
    .sort((a, b) => b.altaPct - a.altaPct || a.nome.localeCompare(b.nome, 'pt-BR'))
}

function recordesDoMes(antes: SerieResumo[], doMes: SerieResumo[]): RecordeDoMes[] {
  const comCarga = (s: SerieResumo) => formatoDaSerie(s) === 'carga'
  return [
    ...recordesDeCarga(antes.filter(comCarga), doMes.filter(comCarga)),
    ...recordesSemCarga(antes, doMes),
  ]
}

export function recordesEntre(
  sessoes: Pick<SessaoResumo, 'id' | 'data' | 'status'>[],
  series: SerieResumo[],
  inicio: DataISO,
  fim: DataISO,
): RecordeDoMes[] {
  const datas = new Map(
    sessoes.filter((s) => s.status === 'concluida' && s.data <= fim).map((s) => [s.id, s.data]),
  )
  const antes = series.filter((s) => (datas.get(s.sessaoId) ?? fim) < inicio)
  return recordesDoMes(
    antes,
    series.filter((s) => (datas.get(s.sessaoId) ?? '') >= inicio),
  )
}

export function resumoMes(e: EntradaResumo): ResumoMes {
  const inicio = inicioMes(`${e.mes}-01`)
  const fim = fimMes(inicio)
  const inicioAnterior = somarMeses(inicio, -1)
  const concluidas = e.sessoes.filter((s) => s.status === 'concluida' && s.data <= fim)
  const doMes = concluidas.filter((s) => s.data >= inicio)

  const datas = new Map(concluidas.map((s) => [s.id, s.data]))
  const seriesEntre = (de: DataISO, antesDe: DataISO | null) =>
    e.series.filter((s) => {
      const data = datas.get(s.sessaoId)
      return data !== undefined && data >= de && (!antesDe || data < antesDe)
    })
  const seriesDoMes = seriesEntre(inicio, null)

  const volumeKg = volume(seriesDoMes).volumeKg
  const toneladas = Math.round(volumeKg / 100) / 10
  const recordes = recordesEntre(e.sessoes, e.series, inicio, fim)

  const porGrupo = seriesPorGrupo(e.series, e.sessoes, inicio, fim)
  const top = GRUPOS_MUSCULO.reduce((a, b) => (porGrupo[b] > porGrupo[a] ? b : a))
  const dias = diferencaDias(fim, inicio) + 1
  const mapa = { ...porGrupo }
  for (const g of GRUPOS_MUSCULO) mapa[g] = mediaPorSemana(porGrupo[g], dias)

  const ganhos = ganhosPorDia({
    sessoes: e.sessoes,
    series: e.series,
    diasPorSemana: e.diasPorSemana,
    missoes: e.missoes,
  })
  let antes = 0
  let xp = 0
  for (const g of ganhos) {
    if (g.data < inicio) antes += g.total
    else if (g.data <= fim) xp += g.total
  }

  return {
    mes: e.mes,
    inicio,
    fim,
    treinos: doMes.length,
    diasTreinados: [...diasTreinados(doMes)].sort(),
    volumeKg,
    toneladas,
    elefantes: elefantesDe(toneladas),
    comparacao: compararVolume(volumeKg, volume(seriesEntre(inicioAnterior, inicio)).volumeKg),
    recordes: recordes.slice(0, 3),
    totalRecordes: recordes.length,
    musculoTop: porGrupo[top] > 0 ? { grupo: top, series: porGrupo[top] } : null,
    mapa,
    capi: {
      antes: estadoDoXp(antes),
      depois: estadoDoXp(antes + xp),
      xp,
      medalhas: (e.medalhas ?? [])
        .filter((m) => m.conquistadaEm && m.conquistadaEm >= inicio && m.conquistadaEm <= fim)
        .map((m) => m.id),
    },
    semanas: semanasSeguidas(concluidas, e.diasPorSemana, fim).semanas,
    cardioMin: doMes.reduce((soma, s) => soma + (s.cardioMin ?? 0), 0),
  }
}
