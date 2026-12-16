import type { DataISO, EstadoMascote, Humor, Serie, Sessao, TrocaDeDia } from '@/tipos'
import { linhaDe } from './linhaDeCarga'
import { diferencaDias, hojeISO, inicioSemana, somarDias } from './datas'
import { diasPlanejados, temTreinoNaData, type TreinoDaAgenda } from './plano'
import { semanasSeguidas } from './semanas'
import { ehRecordeSobre, melhorDeDuas, somarMaximos, type Maximos } from './progressao'

export const LIMITES = [0, 30, 80, 160, 280, 450, 700, 1000, 1400, 2000]

export const NOMES_ESTAGIO = [
  'Filhote',
  'Iniciante',
  'Animada',
  'Em forma',
  'Definida',
  'Forte',
  'Atleta',
  'Fera',
  'Lenda',
  'Titã',
]

export const XP = { treino: 10, registro: 5, recorde: 5, meta: 20 }
export const JANELA_COMEMORACAO_MIN = 30

type SessaoBase = Pick<Sessao, 'id' | 'data' | 'tipo' | 'status' | 'inicio' | 'fim'>
type SerieBaseXp = Pick<
  Serie,
  | 'sessaoId'
  | 'chave'
  | 'cargaKg'
  | 'reps'
  | 'feita'
  | 'corpoKg'
  | 'ajusteKg'
  | 'segundos'
  | 'quedas'
> & { linha?: string }

export interface EntradaMascote {
  sessoes: SessaoBase[]
  series: SerieBaseXp[]
  diasPorSemana: number
  treinos: TreinoDaAgenda[]
  trocas?: TrocaDeDia[]
  agora: Date
  semanasSeguidas?: number
  missoes?: { data: DataISO; xp: number }[]
}

export interface GanhoDia {
  data: DataISO
  total: number
  treino: number
  registro: number
  recorde: number
  meta: number
  missao: number
}

export function ordemSessao(a: SessaoBase, b: SessaoBase): number {
  return (
    a.data.localeCompare(b.data) || (a.inicio ?? a.fim ?? '').localeCompare(b.inicio ?? b.fim ?? '')
  )
}

export function sessoesComRecorde(sessoes: SessaoBase[], series: SerieBaseXp[]): Set<string> {
  const porSessao = new Map<string, SerieBaseXp[]>()
  for (const s of series) {
    if (!s.feita) continue
    const lista = porSessao.get(s.sessaoId) ?? []
    lista.push(s)
    porSessao.set(s.sessaoId, lista)
  }
  const maximos = new Map<string, Maximos>()
  const comRecorde = new Set<string>()
  const concluidas = sessoes.filter((s) => s.status === 'concluida').sort(ordemSessao)
  for (const sessao of concluidas) {
    const feitas = porSessao.get(sessao.id) ?? []
    if (feitas.some((s) => ehRecordeSobre(s, maximos.get(linhaDe(s))))) comRecorde.add(sessao.id)
    for (const s of feitas) maximos.set(linhaDe(s), somarMaximos(maximos.get(linhaDe(s)), s))
  }
  return comRecorde
}

export function registroCompleto(sessao: SessaoBase, series: SerieBaseXp[]): boolean {
  if (sessao.tipo !== 'completa') return false
  const daSessao = series.filter((s) => s.sessaoId === sessao.id)
  if (!daSessao.length) return false
  const preenchidas = daSessao.filter(
    (s) => s.feita && (s.cargaKg !== null || s.reps !== null || !!s.segundos),
  )
  return preenchidas.length / daSessao.length >= 0.8
}

const memoGanhos = new WeakMap<object, WeakMap<object, Map<number, GanhoDia[]>>>()

export function ganhosPorDia(entrada: Omit<EntradaMascote, 'agora' | 'treinos'>): GanhoDia[] {
  const base = ganhosDasSessoes(entrada)
  if (!entrada.missoes?.length) return base
  const porDia = new Map(base.map((g) => [g.data, g]))
  for (const m of entrada.missoes) {
    const g = porDia.get(m.data) ?? {
      data: m.data,
      treino: 0,
      registro: 0,
      recorde: 0,
      meta: 0,
      missao: 0,
      total: 0,
    }
    porDia.set(m.data, { ...g, missao: g.missao + m.xp, total: g.total + m.xp })
  }
  return [...porDia.values()].sort((a, b) => a.data.localeCompare(b.data))
}

function ganhosDasSessoes(entrada: Omit<EntradaMascote, 'agora' | 'treinos'>): GanhoDia[] {
  let porSessoes = memoGanhos.get(entrada.series)
  if (!porSessoes) memoGanhos.set(entrada.series, (porSessoes = new WeakMap()))
  let porMeta = porSessoes.get(entrada.sessoes)
  if (!porMeta) porSessoes.set(entrada.sessoes, (porMeta = new Map()))
  const salvo = porMeta.get(entrada.diasPorSemana)
  if (salvo) return salvo
  const ganhos = calcularGanhos(entrada)
  porMeta.set(entrada.diasPorSemana, ganhos)
  return ganhos
}

function calcularGanhos(entrada: Omit<EntradaMascote, 'agora' | 'treinos'>): GanhoDia[] {
  const concluidas = entrada.sessoes.filter((s) => s.status === 'concluida')
  const recordes = sessoesComRecorde(concluidas, entrada.series)
  const seriesPorSessao = new Map<string, SerieBaseXp[]>()
  for (const s of entrada.series) {
    const lista = seriesPorSessao.get(s.sessaoId)
    if (lista) lista.push(s)
    else seriesPorSessao.set(s.sessaoId, [s])
  }
  const porDia = new Map<DataISO, SessaoBase[]>()
  for (const s of concluidas) {
    const lista = porDia.get(s.data)
    if (lista) lista.push(s)
    else porDia.set(s.data, [s])
  }

  const dias = [...porDia.keys()].sort()
  const contagemSemana = new Map<DataISO, number>()
  return dias.map((data) => {
    const doDia = porDia.get(data)!
    const semana = inicioSemana(data)
    const n = (contagemSemana.get(semana) ?? 0) + 1
    contagemSemana.set(semana, n)
    const ganho = {
      data,
      treino: XP.treino,
      registro: doDia.some((s) => registroCompleto(s, seriesPorSessao.get(s.id) ?? []))
        ? XP.registro
        : 0,
      recorde: doDia.some((s) => recordes.has(s.id)) ? XP.recorde : 0,
      meta: n === entrada.diasPorSemana ? XP.meta : 0,
      missao: 0,
    }
    return { ...ganho, total: ganho.treino + ganho.registro + ganho.recorde + ganho.meta }
  })
}

export function estagioDoXp(xp: number): number {
  let estagio = 0
  for (let i = 0; i < LIMITES.length; i++) if (xp >= LIMITES[i]) estagio = i
  return estagio
}

export const SEMANAS_EMBALADA = 3

function emSaudade(
  datas: Set<DataISO>,
  temTreino: (data: DataISO) => boolean,
  hoje: DataISO,
): boolean {
  const ultimo = [...datas]
    .filter((d) => d < hoje)
    .sort()
    .at(-1)
  if (!ultimo || diferencaDias(hoje, ultimo) < 4) return false
  for (let d = somarDias(ultimo, 1); d < hoje; d = somarDias(d, 1)) {
    if (temTreino(d)) return true
  }
  return false
}

export function humorDa(entrada: EntradaMascote): Humor {
  const { agora } = entrada
  const hoje = hojeISO(agora)
  const concluidas = entrada.sessoes.filter((s) => s.status === 'concluida')
  const naJanela = concluidas.filter((s) => {
    if (!s.fim) return false
    const minutos = (agora.getTime() - new Date(s.fim).getTime()) / 60000
    return minutos >= 0 && minutos <= JANELA_COMEMORACAO_MIN
  })
  if (naJanela.length) {
    const recordes = sessoesComRecorde(concluidas, entrada.series)
    return naJanela.some((s) => recordes.has(s.id)) ? 'recorde' : 'comemorando'
  }
  const hora = agora.getHours()
  if (hora >= 22 || hora < 6) return 'dormindo'
  const datas = new Set(concluidas.map((s) => s.data))
  const temTreino = temTreinoNaData(entrada.treinos, entrada.trocas)
  if (datas.has(hoje)) return emSaudade(datas, temTreino, hoje) ? 'voltou' : 'orgulhosa'
  if (emSaudade(datas, temTreino, hoje)) return 'saudade'
  if (diasPlanejados(entrada.treinos).size && !temTreino(hoje)) return 'descanso'
  const semanas =
    entrada.semanasSeguidas ?? semanasSeguidas(entrada.sessoes, entrada.diasPorSemana, hoje).semanas
  return semanas >= SEMANAS_EMBALADA ? 'embalada' : 'feliz'
}

export function estadoDoXp(xp: number) {
  const estagio = estagioDoXp(xp)
  const proximo = LIMITES[estagio + 1]
  return {
    xp,
    estagio,
    nomeEstagio: NOMES_ESTAGIO[estagio],
    xpNoEstagio: xp - LIMITES[estagio],
    xpParaProximo: proximo === undefined ? null : proximo - xp,
    tamanhoEstagio: proximo === undefined ? null : proximo - LIMITES[estagio],
  }
}

export function calcularMascote(entrada: EntradaMascote): EstadoMascote {
  const ganhos = ganhosPorDia(entrada)
  const xp = ganhos.reduce((s, g) => s + g.total, 0)
  const e = estadoDoXp(xp)
  return {
    xp,
    estagio: e.estagio,
    nomeEstagio: e.nomeEstagio,
    xpNoEstagio: e.xpNoEstagio,
    xpParaProximo: e.xpParaProximo,
    humor: humorDa(entrada),
    ultimoGanho: ganhos.at(-1)?.total ?? 0,
  }
}

export function recordesDaSessao<T extends SerieBaseXp>(
  sessaoId: string,
  sessoes: SessaoBase[],
  series: T[],
): T[] {
  const alvo = sessoes.find((s) => s.id === sessaoId)
  if (!alvo) return []
  const anteriores = new Set(
    sessoes
      .filter((s) => s.status === 'concluida' && s.id !== sessaoId && ordemSessao(s, alvo) < 0)
      .map((s) => s.id),
  )
  const maximos = new Map<string, Maximos>()
  for (const s of series) {
    if (!s.feita || !anteriores.has(s.sessaoId)) continue
    maximos.set(linhaDe(s), somarMaximos(maximos.get(linhaDe(s)), s))
  }
  const resultado: T[] = []
  const melhorPorChave = new Map<string, T>()
  for (const s of series) {
    if (s.sessaoId !== sessaoId || !s.feita) continue
    if (!ehRecordeSobre(s, maximos.get(linhaDe(s)))) continue
    const atual = melhorPorChave.get(linhaDe(s))
    melhorPorChave.set(linhaDe(s), atual ? melhorDeDuas(atual, s) : s)
  }
  resultado.push(...melhorPorChave.values())
  return resultado
}

export function xpDaSessao(entrada: Omit<EntradaMascote, 'agora' | 'treinos'>, sessaoId: string) {
  const total = (e: Omit<EntradaMascote, 'agora' | 'treinos'>) =>
    ganhosPorDia(e).reduce((s, g) => s + g.total, 0)
  const depois = total(entrada)
  const antes = total({
    ...entrada,
    sessoes: entrada.sessoes.filter((s) => s.id !== sessaoId),
    series: entrada.series.filter((s) => s.sessaoId !== sessaoId),
  })
  return { antes: estadoDoXp(antes), depois: estadoDoXp(depois), ganho: depois - antes }
}
