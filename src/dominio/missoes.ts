import type { DataISO, Grupo, Pesagem, Serie, Sessao, TrocaDeDia } from '@/tipos'
import { diferencaDias, inicioSemana, somarDias } from './datas'
import { ordemSessao, sessoesComRecorde } from './mascote'
import { temTreinoNaData, type TreinoDaAgenda } from './plano'
import { volumeDaSerie } from './progressao'

export type IdMissao =
  | 'meta'
  | 'recorde'
  | 'pesar'
  | 'cardio'
  | 'completo'
  | 'volume-mais'
  | 'pernas'
  | 'dia-certo'
  | 'cedo'
  | 'grupos'
  | 'popup'
  | 'abdomen'

export const IDS_MISSAO: IdMissao[] = [
  'meta',
  'recorde',
  'pesar',
  'cardio',
  'completo',
  'volume-mais',
  'pernas',
  'dia-certo',
  'cedo',
  'grupos',
  'popup',
  'abdomen',
]

export const MISSOES_POR_SEMANA = 3
export const MISSAO = { xp: 15, moedas: 20, bonusTodas: 30 }

const GRUPOS_PERNA: Grupo[] = ['quadriceps', 'posterior', 'gluteos', 'panturrilha']

export type SessaoMissao = Pick<Sessao, 'id' | 'data' | 'status' | 'tipo' | 'inicio' | 'fim'> & {
  cardioMin?: number | null
}
export type SerieMissao = Pick<
  Serie,
  | 'sessaoId'
  | 'chave'
  | 'grupo'
  | 'cargaKg'
  | 'reps'
  | 'feita'
  | 'corpoKg'
  | 'ajusteKg'
  | 'segundos'
  | 'quedas'
> & { origemId?: string | null }

export interface DadosMissoes {
  sessoes: SessaoMissao[]
  series: SerieMissao[]
  pesagens: Pick<Pesagem, 'data'>[]
  treinos: TreinoDaAgenda[]
  trocas?: TrocaDeDia[]
  diasPorSemana: number
}

export interface ProgressoMissao {
  id: IdMissao
  texto: string
  atual: number
  alvo: number
  concluida: boolean
  concluidaEm: DataISO | null
}

export interface SemanaMissoes {
  inicio: DataISO
  missoes: ProgressoMissao[]
  todas: boolean
  todasEm: DataISO | null
}

export function textoMissao(id: IdMissao, diasPorSemana: number): string {
  switch (id) {
    case 'meta':
      return `Treinar ${diasPorSemana} ${diasPorSemana === 1 ? 'vez' : 'vezes'}`
    case 'recorde':
      return 'Bater 1 recorde'
    case 'pesar':
      return 'Registrar seu peso'
    case 'cardio':
      return 'Fazer cardio em 2 treinos'
    case 'completo':
      return 'Completar todas as séries de 2 treinos'
    case 'volume-mais':
      return 'Levantar mais que na semana passada'
    case 'pernas':
      return 'Fazer 12 séries de perna'
    case 'dia-certo':
      return 'Treinar 2 vezes no dia da ficha'
    case 'cedo':
      return 'Concluir 1 treino antes das 9h'
    case 'grupos':
      return 'Treinar 5 músculos diferentes'
    case 'popup':
      return 'Anotar 5 séries pelo popup'
    case 'abdomen':
      return 'Fazer 6 séries de abdômen'
  }
}

export function hashTexto(texto: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

export function mulberry32(semente: number): () => number {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Indice {
  concluidas: SessaoMissao[]
  feitasPorSessao: Map<string, SerieMissao[]>
  todasPorSessao: Map<string, SerieMissao[]>
  recordes: Set<string>
}

const memoIndice = new WeakMap<object, WeakMap<object, Indice>>()

function indiceDe(dados: DadosMissoes): Indice {
  let porSeries = memoIndice.get(dados.sessoes)
  if (!porSeries) memoIndice.set(dados.sessoes, (porSeries = new WeakMap()))
  const salvo = porSeries.get(dados.series)
  if (salvo) return salvo
  const concluidas = dados.sessoes.filter((s) => s.status === 'concluida').sort(ordemSessao)
  const feitasPorSessao = new Map<string, SerieMissao[]>()
  const todasPorSessao = new Map<string, SerieMissao[]>()
  for (const s of dados.series) {
    const todas = todasPorSessao.get(s.sessaoId)
    if (todas) todas.push(s)
    else todasPorSessao.set(s.sessaoId, [s])
    if (!s.feita) continue
    const feitas = feitasPorSessao.get(s.sessaoId)
    if (feitas) feitas.push(s)
    else feitasPorSessao.set(s.sessaoId, [s])
  }
  const indice = {
    concluidas,
    feitasPorSessao,
    todasPorSessao,
    recordes: sessoesComRecorde(concluidas, dados.series),
  }
  porSeries.set(dados.series, indice)
  return indice
}

function naSemana(data: DataISO, inicio: DataISO): boolean {
  const d = diferencaDias(data, inicio)
  return d >= 0 && d < 7
}

function volumeDe(series: SerieMissao[]): number {
  return series.reduce((soma, s) => soma + volumeDaSerie(s), 0)
}

export function volumeDaSemana(inicio: DataISO, dados: DadosMissoes): number {
  const indice = indiceDe(dados)
  return Math.round(
    indice.concluidas
      .filter((s) => naSemana(s.data, inicio))
      .reduce((soma, s) => soma + volumeDe(indice.feitasPorSessao.get(s.id) ?? []), 0),
  )
}

export function sortearMissoes(semente: string, inicio: DataISO, dados: DadosMissoes): IdMissao[] {
  const semVolume = volumeDaSemana(somarDias(inicio, -7), dados) <= 0
  const candidatos = IDS_MISSAO.filter((id) => !(id === 'volume-mais' && semVolume))
  const aleatorio = mulberry32(hashTexto(semente + inicio))
  for (let i = candidatos.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1))
    ;[candidatos[i], candidatos[j]] = [candidatos[j], candidatos[i]]
  }
  return candidatos.slice(0, MISSOES_POR_SEMANA)
}

function acumular(eventos: { data: DataISO; valor: number }[], alvo: number, maiorQue = false) {
  let atual = 0
  let concluidaEm: DataISO | null = null
  for (const e of eventos) {
    atual += e.valor
    if (concluidaEm === null && (maiorQue ? atual > alvo : atual >= alvo)) concluidaEm = e.data
  }
  return { atual, concluidaEm }
}

function progressoDe(id: IdMissao, inicio: DataISO, dados: DadosMissoes): ProgressoMissao {
  const indice = indiceDe(dados)
  const daSemana = indice.concluidas.filter((s) => naSemana(s.data, inicio))
  const feitas = (s: SessaoMissao) => indice.feitasPorSessao.get(s.id) ?? []
  const contarSeries = (filtro: (s: SerieMissao) => boolean) =>
    daSemana.map((s) => ({ data: s.data, valor: feitas(s).filter(filtro).length }))
  const porSessao = (filtro: (s: SessaoMissao) => boolean) =>
    daSemana.filter(filtro).map((s) => ({ data: s.data, valor: 1 }))

  let alvo = 1
  let maiorQue = false
  let eventos: { data: DataISO; valor: number }[] = []
  switch (id) {
    case 'meta': {
      alvo = dados.diasPorSemana
      const vistos = new Set<DataISO>()
      eventos = daSemana.flatMap((s) => {
        if (vistos.has(s.data)) return []
        vistos.add(s.data)
        return [{ data: s.data, valor: 1 }]
      })
      break
    }
    case 'recorde':
      eventos = porSessao((s) => indice.recordes.has(s.id))
      break
    case 'pesar':
      eventos = dados.pesagens
        .filter((p) => naSemana(p.data, inicio))
        .map((p) => p.data)
        .sort()
        .map((data) => ({ data, valor: 1 }))
      break
    case 'cardio':
      alvo = 2
      eventos = porSessao((s) => (s.cardioMin ?? 0) > 0)
      break
    case 'completo':
      alvo = 2
      eventos = porSessao((s) => {
        const todas = indice.todasPorSessao.get(s.id) ?? []
        return s.tipo === 'completa' && todas.length > 0 && todas.every((x) => x.feita)
      })
      break
    case 'volume-mais':
      alvo = volumeDaSemana(somarDias(inicio, -7), dados)
      maiorQue = true
      eventos = daSemana.map((s) => ({ data: s.data, valor: volumeDe(feitas(s)) }))
      break
    case 'pernas':
      alvo = 12
      eventos = contarSeries((s) => GRUPOS_PERNA.includes(s.grupo))
      break
    case 'dia-certo': {
      alvo = 2
      const temTreino = temTreinoNaData(dados.treinos, dados.trocas)
      eventos = porSessao((s) => temTreino(s.data))
      break
    }
    case 'cedo':
      eventos = porSessao((s) => !!s.fim && new Date(s.fim).getHours() < 9)
      break
    case 'grupos': {
      alvo = 5
      const vistos = new Set<Grupo>()
      eventos = daSemana.map((s) => {
        let novos = 0
        for (const x of feitas(s)) {
          if (x.grupo === 'cardio' || x.grupo === 'outro' || vistos.has(x.grupo)) continue
          vistos.add(x.grupo)
          novos++
        }
        return { data: s.data, valor: novos }
      })
      break
    }
    case 'popup':
      alvo = 5
      eventos = contarSeries((s) => !!s.origemId)
      break
    case 'abdomen':
      alvo = 6
      eventos = contarSeries((s) => s.grupo === 'abdomen')
      break
  }
  const { atual, concluidaEm } = acumular(eventos, alvo, maiorQue)
  return {
    id,
    texto: textoMissao(id, dados.diasPorSemana),
    atual: maiorQue ? Math.round(atual) : Math.min(atual, alvo),
    alvo,
    concluida: concluidaEm !== null,
    concluidaEm,
  }
}

export function progressoMissoes(
  inicio: DataISO,
  ids: IdMissao[],
  dados: DadosMissoes,
): ProgressoMissao[] {
  return ids.map((id) => progressoDe(id, inicio, dados))
}

export function missoesDaSemana(
  semente: string,
  data: DataISO,
  dados: DadosMissoes,
): SemanaMissoes {
  const inicio = inicioSemana(data)
  const missoes = progressoMissoes(inicio, sortearMissoes(semente, inicio, dados), dados)
  const todas = missoes.every((m) => m.concluida)
  return {
    inicio,
    missoes,
    todas,
    todasEm: todas
      ? missoes
          .map((m) => m.concluidaEm!)
          .sort()
          .at(-1)!
      : null,
  }
}

export function historicoMissoes(
  semente: string,
  desde: DataISO | undefined,
  hoje: DataISO,
  dados: DadosMissoes,
): SemanaMissoes[] {
  if (!desde) return []
  const atual = inicioSemana(hoje)
  const lista: SemanaMissoes[] = []
  for (let s = inicioSemana(desde); diferencaDias(s, atual) <= 0; s = somarDias(s, 7)) {
    lista.push(missoesDaSemana(semente, s, dados))
  }
  return lista
}

export interface RecompensaMissao {
  data: DataISO
  xp: number
  moedas: number
}

export function recompensasMissoes(semanas: SemanaMissoes[]): RecompensaMissao[] {
  const porDia = new Map<DataISO, RecompensaMissao>()
  const somar = (data: DataISO, xp: number, moedas: number) => {
    const atual = porDia.get(data) ?? { data, xp: 0, moedas: 0 }
    porDia.set(data, { data, xp: atual.xp + xp, moedas: atual.moedas + moedas })
  }
  for (const semana of semanas) {
    for (const m of semana.missoes)
      if (m.concluidaEm) somar(m.concluidaEm, MISSAO.xp, MISSAO.moedas)
    if (semana.todasEm) somar(semana.todasEm, 0, MISSAO.bonusTodas)
  }
  return [...porDia.values()].sort((a, b) => a.data.localeCompare(b.data))
}

export interface EstadoMissoes {
  semana: SemanaMissoes
  historico: SemanaMissoes[]
  recompensas: RecompensaMissao[]
}

export function sementeMissoes(uid: string | null | undefined, criadoEm: string): string {
  return uid || criadoEm
}

export function estadoMissoes(
  semente: string,
  desde: DataISO | undefined,
  hoje: DataISO,
  dados: DadosMissoes,
): EstadoMissoes {
  const historico = historicoMissoes(semente, desde, hoje, dados)
  return {
    semana: historico.at(-1) ?? missoesDaSemana(semente, hoje, dados),
    historico,
    recompensas: recompensasMissoes(historico),
  }
}
