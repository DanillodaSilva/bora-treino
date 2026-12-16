import type { ConfigUnidade, DataISO, MetaCarga, Serie, TipoMeta } from '@/tipos'
import { linhaDe } from './linhaDeCarga'
import { deISO, diferencaDias, nomeDoMes, somarDias } from './datas'
import { fmtAjuste, fmtCarga, fmtPlacas, fmtTempo } from './formatos'
import { ajusteDaSerie, formatoDaSerie } from './formatoSerie'
import {
  e1rm,
  historicoPorChave,
  noPeriodo,
  type PontoExercicio,
  type SessaoHistorico,
} from './progressao'

export const MAX_METAS = 5
export const DIAS_MINIMOS = 7
export const ANOS_MAXIMOS = 2
const SESSOES_MINIMAS = 4
const DIAS_DE_HISTORICO = 21
const DIAS_LONGE = 365
const RITMO_MINIMO = 0.01

export const LIMITES_REPS: Record<Exclude<TipoMeta, 'tempo'>, number> = {
  carga: 12,
  placa: 30,
  corpo: 50,
}

const seisCasas = (n: number) => Math.round(n * 1e6) / 1e6

export function tipoDaMeta(config: ConfigUnidade, tempo: boolean): TipoMeta {
  if (tempo) return 'tempo'
  if (config.unidade === 'corpo') return 'corpo'
  return config.unidade === 'placa' && !config.kgPorPlaca ? 'placa' : 'carga'
}

export function alvoEm1rm(alvo: number, reps: number | null): number {
  return e1rm(alvo, reps ?? 1) ?? alvo
}

export function metasAtivas(metas: MetaCarga[] = []): MetaCarga[] {
  return metas.filter((m) => !m.apagada && !m.batidaEm)
}

export function metasBatidas(metas: MetaCarga[] = []): MetaCarga[] {
  return metas
    .filter((m) => !m.apagada && m.batidaEm)
    .sort((a, b) => b.batidaEm!.localeCompare(a.batidaEm!))
}

type Alvo = Pick<MetaCarga, 'tipo' | 'alvo' | 'reps'>

export function serieBateMeta(serie: Serie, meta: Alvo): boolean {
  if (!serie.feita || serie.leve) return false
  const formato = formatoDaSerie(serie)
  const reps = serie.reps ?? 0
  if (meta.tipo === 'tempo') return formato === 'tempo' && (serie.segundos ?? 0) >= meta.alvo
  if (reps < (meta.reps ?? 1)) return false
  if (meta.tipo === 'corpo') return formato === 'corpo' && ajusteDaSerie(serie)! >= meta.alvo
  if (formato !== 'carga') return false
  return (meta.tipo === 'placa' ? (serie.placas ?? 0) : (serie.cargaKg ?? 0)) >= meta.alvo
}

export function pontosFirmes(pontos: PontoExercicio[], hoje: DataISO): PontoExercicio[] {
  return noPeriodo(pontos, '12s', hoje).filter((p) => !p.leve && p.e1rm !== null)
}

export function melhor1rm(pontos: PontoExercicio[]): number {
  return pontos.reduce((m, p) => Math.max(m, p.e1rm ?? 0), 0)
}

export interface HistoricoDaMeta {
  sessoes: SessaoHistorico[]
  series: (Serie & { linha?: string })[]
}

export function seriesFirmes({ sessoes, series }: HistoricoDaMeta, linha: string): Serie[] {
  const concluidas = new Set(sessoes.filter((s) => s.status === 'concluida').map((s) => s.id))
  return series.filter(
    (s) => linhaDe(s) === linha && s.feita && !s.leve && concluidas.has(s.sessaoId),
  )
}

export function marcaAtual(
  historico: HistoricoDaMeta,
  meta: Alvo & Pick<MetaCarga, 'chave'>,
  hoje: DataISO,
): number {
  if (meta.tipo === 'carga') {
    const pontos = historicoPorChave(historico.sessoes, historico.series).get(meta.chave) ?? []
    return melhor1rm(pontosFirmes(pontos, hoje))
  }
  const maior = (valores: number[]) => Math.max(0, ...valores)
  const series = seriesFirmes(historico, meta.chave)
  if (meta.tipo === 'tempo') return maior(series.map((s) => s.segundos ?? 0))
  if (meta.tipo === 'placa') {
    return maior(series.filter((s) => (s.reps ?? 0) >= (meta.reps ?? 1)).map((s) => s.placas ?? 0))
  }
  return maior(
    series
      .filter((s) => formatoDaSerie(s) === 'corpo' && ajusteDaSerie(s)! >= meta.alvo)
      .map((s) => s.reps ?? 0),
  )
}

function alvoDaBarra(meta: Alvo): number {
  if (meta.tipo === 'carga') return alvoEm1rm(meta.alvo, meta.reps)
  return meta.tipo === 'corpo' ? (meta.reps ?? 1) : meta.alvo
}

export function progressoDaMeta(meta: Alvo & Pick<MetaCarga, 'inicio'>, atual: number): number {
  const alvo = alvoDaBarra(meta)
  if (atual >= alvo) return 100
  const pct = ((atual - meta.inicio) / (alvo - meta.inicio)) * 100
  return Math.min(100, Math.max(0, Math.floor(seisCasas(pct))))
}

export type EstadoPrevisao =
  'sem-dados' | 'pronta' | 'parada' | 'longe' | 'sem-data' | 'no-ritmo' | 'atrasada'

export interface Previsao {
  estado: EstadoPrevisao
  data: DataISO | null
  dias: number | null
}

export function preverMeta(
  pontos: PontoExercicio[],
  alvo1rm: number,
  hoje: DataISO,
  ate: DataISO | null = null,
): Previsao {
  const so = (estado: EstadoPrevisao, dias: number | null = null): Previsao => ({
    estado,
    data: null,
    dias,
  })
  const firmes = pontosFirmes(pontos, hoje)
  const primeiro = firmes[0]
  const ultimo = firmes.at(-1)
  if (
    !primeiro ||
    !ultimo ||
    firmes.length < SESSOES_MINIMAS ||
    diferencaDias(ultimo.data, primeiro.data) < DIAS_DE_HISTORICO
  ) {
    return so('sem-dados')
  }
  const xs = firmes.map((p) => diferencaDias(p.data, primeiro.data))
  const ys = firmes.map((p) => p.e1rm!)
  const media = (v: number[]) => v.reduce((s, n) => s + n, 0) / v.length
  const mx = media(xs)
  const my = media(ys)
  const b =
    xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) /
    xs.reduce((s, x) => s + (x - mx) ** 2, 0)
  const hojeEstimado = my - b * mx + b * diferencaDias(hoje, primeiro.data)
  const falta = seisCasas(alvo1rm - hojeEstimado)
  if (falta <= 0) return so('pronta')
  if (seisCasas(b) <= RITMO_MINIMO) return so('parada')
  const dias = Math.ceil(seisCasas(falta / b))
  if (dias > DIAS_LONGE) return so('longe', dias)
  const data = somarDias(hoje, dias)
  const estado = !ate ? 'sem-data' : data <= ate ? 'no-ritmo' : 'atrasada'
  return { estado, data, dias }
}

export function textoDaPrevisao(p: Previsao, ate: DataISO | null, hoje: DataISO): string {
  const ano = (data: DataISO) => deISO(data).getFullYear()
  const anoSeLonge = (data: DataISO) => (diferencaDias(data, hoje) > 330 ? ` de ${ano(data)}` : '')
  switch (p.estado) {
    case 'sem-dados':
      return 'Registre mais alguns treinos para ver a previsão.'
    case 'parada':
      return 'Sua carga está estável. No ritmo de agora, não dá para prever.'
    case 'longe':
      return 'No ritmo de agora, leva mais de um ano.'
    case 'pronta':
      return 'Você já pode tentar!'
    case 'sem-data':
      return `No ritmo de agora, por volta de ${nomeDoMes(p.data!)} de ${ano(p.data!)}.`
    case 'no-ritmo': {
      const dia = deISO(ate!).getDate()
      return `No ritmo para chegar antes de ${dia === 1 ? '1º' : dia} de ${nomeDoMes(ate!)}${anoSeLonge(ate!)}.`
    }
    case 'atrasada':
      return `No ritmo de agora, chega em ${nomeDoMes(p.data!)}${anoSeLonge(p.data!)}, depois da data que você marcou.`
  }
}

const valorNoTipo: Record<TipoMeta, (valor: number) => string> = {
  carga: fmtCarga,
  placa: fmtPlacas,
  corpo: fmtAjuste,
  tempo: fmtTempo,
}

export function textoDaMeta({ tipo, alvo, reps }: Alvo): string {
  const valor = valorNoTipo[tipo](alvo)
  return tipo === 'tempo' ? valor : `${valor} × ${reps ?? 1}`
}

export function textoDoAlvo(meta: Alvo): string {
  const curto = meta.reps === 1 && meta.tipo !== 'corpo'
  return curto ? valorNoTipo[meta.tipo](meta.alvo) : textoDaMeta(meta)
}

export function textoDeHoje({ tipo, reps }: Alvo, atual: number): string | null {
  if (atual <= 0) return null
  if (tipo === 'tempo') return `Hoje: ${fmtTempo(atual)}`
  if (tipo === 'placa') return `Hoje: ${fmtPlacas(atual)}`
  if (tipo === 'corpo') return `Hoje: ${atual} ${atual === 1 ? 'repetição' : 'repetições'}`
  if (!reps || reps === 1) return `Hoje: cerca de ${fmtCarga(Math.round(atual))}`
  return `Hoje: cerca de ${fmtCarga(Math.round(atual / (1 + reps / 30)))} × ${reps}`
}

const ONDE: Record<TipoMeta, string> = {
  carga: 'kg',
  placa: 'placas',
  corpo: 'peso do corpo',
  tempo: 'tempo',
}

export function avisoDeMetaPausada(meta: Pick<MetaCarga, 'tipo'>, tipo: TipoMeta): string | null {
  return meta.tipo === tipo ? null : `Este exercício agora é em ${ONDE[tipo]}. Refaça a meta.`
}

export interface SituacaoDaMeta {
  aviso: string | null
  atual: number
  pct: number
  hoje: string | null
  previsao: string | null
}

interface ContextoDaMeta {
  tipo: TipoMeta
  hoje: DataISO
  naFicha: boolean
}

export function situacaoDaMeta(
  historico: HistoricoDaMeta,
  meta: MetaCarga,
  { tipo, hoje, naFicha }: ContextoDaMeta,
): SituacaoDaMeta {
  const aviso = avisoDeMetaPausada(meta, tipo)
  if (aviso) return { aviso, atual: 0, pct: 0, hoje: null, previsao: null }
  const atual = marcaAtual(historico, meta, hoje)
  const ate = naFicha ? meta.ate : null
  const pontos = historicoPorChave(historico.sessoes, historico.series).get(meta.chave) ?? []
  return {
    aviso,
    atual,
    pct: progressoDaMeta(meta, atual),
    hoje: textoDeHoje(meta, atual),
    previsao:
      meta.tipo === 'carga'
        ? textoDaPrevisao(preverMeta(pontos, alvoEm1rm(meta.alvo, meta.reps), hoje, ate), ate, hoje)
        : null,
  }
}

export function metaSugerida(
  tipo: TipoMeta,
  atual: number,
  incrementoKg = 2.5,
  ajusteKg = 0,
): Alvo {
  if (tipo === 'tempo') return { tipo, alvo: atual + 15, reps: null }
  if (tipo === 'placa') return { tipo, alvo: atual + 2, reps: 1 }
  if (tipo === 'corpo') return { tipo, alvo: ajusteKg, reps: Math.min(50, atual + 2) }
  const passo = incrementoKg > 0 ? incrementoKg : 2.5
  const alvo = Math.round(seisCasas((atual * 1.1) / passo)) * passo
  return { tipo, alvo: Math.max(alvo, (Math.floor(atual / passo) + 1) * passo), reps: 1 }
}

export function unirMetas(...listas: (MetaCarga[] | undefined)[]): MetaCarga[] {
  const porId = new Map<string, MetaCarga>()
  for (const meta of listas.flatMap((l) => l ?? [])) {
    const outra = porId.get(meta.id)
    if (!outra) {
      porId.set(meta.id, meta)
      continue
    }
    const nova = meta.atualizadaEm > outra.atualizadaEm ? meta : outra
    const velha = nova === meta ? outra : meta
    const mesmoAlvo = nova.alvo === velha.alvo && nova.reps === velha.reps
    const datas = [nova.batidaEm, mesmoAlvo ? velha.batidaEm : null].filter((d) => d !== null)
    porId.set(meta.id, { ...nova, batidaEm: datas.sort()[0] ?? null })
  }
  return [...porId.values()].sort((a, b) => a.id.localeCompare(b.id))
}

export function acrescentaMeta(base: MetaCarga[] | undefined, unidas: MetaCarga[]): boolean {
  const marca = (m: MetaCarga) => `${m.atualizadaEm}|${m.batidaEm ?? ''}`
  const tem = new Map((base ?? []).map((m) => [m.id, marca(m)]))
  return unidas.some((m) => tem.get(m.id) !== marca(m))
}
