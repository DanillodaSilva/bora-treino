import type { Cardio, DataISO, Sessao, TipoCardio } from '@/tipos'
import { inicioSemana } from './datas'
import { semanasAnteriores } from './estatisticas'
import { numeroCarga, numeroPeso } from './formatos'

export const MAX_CARDIOS = 5
export const MAX_MINUTOS = 300
export const DISTANCIA = { min: 0.1, max: 200 }
export const NOME_SO_CARDIO = 'Cardio'

export const NOMES_CARDIO: Record<TipoCardio, string> = {
  esteira: 'Esteira',
  corrida: 'Corrida',
  caminhada: 'Caminhada',
  bike: 'Bike',
  eliptico: 'Elíptico',
  escada: 'Escada',
  remo: 'Remo',
  corda: 'Corda',
  outro: 'Outro',
}
export const TIPOS_CARDIO = Object.keys(NOMES_CARDIO) as TipoCardio[]

type UnidadeRitmo = 'min/km' | 'km/h' | '/500 m'
type Feito = Pick<Cardio, 'tipo' | 'minutos' | 'distanciaKm'>

const UNIDADES: Partial<Record<TipoCardio, UnidadeRitmo>> = {
  esteira: 'min/km',
  corrida: 'min/km',
  caminhada: 'min/km',
  bike: 'km/h',
  eliptico: 'km/h',
  remo: '/500 m',
}
const A_PE_MIN_SEG = 120
const KMH_MAX = 80

export function unidadeDoRitmo(tipo: TipoCardio): UnidadeRitmo | null {
  return UNIDADES[tipo] ?? null
}

export function ritmoDe({ tipo, minutos, distanciaKm }: Feito): number | null {
  const unidade = unidadeDoRitmo(tipo)
  if (!unidade || !distanciaKm || !minutos) return null
  if (unidade === 'km/h') return distanciaKm / (minutos / 60)
  return (minutos * 60) / (unidade === 'min/km' ? distanciaKm : distanciaKm * 2)
}

export function numeroDoRitmo(valor: number, tipo: TipoCardio): string {
  if (unidadeDoRitmo(tipo) === 'km/h') return numeroPeso(valor)
  const segundos = Math.round(valor)
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`
}

export function fmtRitmo(valor: number, tipo: TipoCardio): string {
  return `${numeroDoRitmo(valor, tipo)} ${unidadeDoRitmo(tipo)}`
}

export function fmtKm(km: number): string {
  return `${numeroCarga(km)} km`
}

export function textoDoRitmo(c: Feito): string | null {
  const ritmo = ritmoDe(c)
  return ritmo === null ? null : fmtRitmo(ritmo, c.tipo)
}

export function textoDoCardio(c: Feito): string {
  const km = unidadeDoRitmo(c.tipo) && c.distanciaKm ? fmtKm(c.distanciaKm) : null
  return [NOMES_CARDIO[c.tipo], `${c.minutos} min`, km, textoDoRitmo(c)].filter(Boolean).join(' · ')
}

export function textosDoCardio({ cardios, cardioMin }: Pick<Sessao, 'cardios' | 'cardioMin'>) {
  if (cardios?.length) return cardios.map(textoDoCardio)
  return cardioMin ? [`Cardio · ${cardioMin} min`] : []
}

export interface TotalDeCardio {
  tipo: TipoCardio | null
  minutos: number
  km: number
}

export function totalDeCardio(sessoes: Pick<Sessao, 'cardios' | 'cardioMin'>[]): TotalDeCardio[] {
  const feitos = sessoes.flatMap(({ cardios, cardioMin }): TotalDeCardio[] =>
    cardios?.length
      ? cardios.map(({ tipo, minutos, distanciaKm }) => ({
          tipo,
          minutos,
          km: unidadeDoRitmo(tipo) ? (distanciaKm ?? 0) : 0,
        }))
      : cardioMin
        ? [{ tipo: null, minutos: cardioMin, km: 0 }]
        : [],
  )
  return [...TIPOS_CARDIO, null].flatMap((tipo) => {
    const doTipo = feitos.filter((f) => f.tipo === tipo)
    if (!doTipo.length) return []
    const km = doTipo.reduce((soma, f) => soma + f.km, 0)
    return [{ tipo, minutos: minutosDeCardio(doTipo), km: Math.round(km * 100) / 100 }]
  })
}

export function distanciaEstranha(c: Feito): boolean {
  const ritmo = ritmoDe(c)
  if (ritmo === null) return false
  const unidade = unidadeDoRitmo(c.tipo)
  return unidade === 'min/km' ? ritmo < A_PE_MIN_SEG : unidade === 'km/h' && ritmo > KMH_MAX
}

export function minutosDeCardio(cardios: Pick<Cardio, 'minutos'>[]): number {
  return cardios.reduce((soma, c) => soma + c.minutos, 0)
}

export function comCardios(cardios: Cardio[]): Pick<Sessao, 'cardios' | 'cardioMin'> {
  return {
    cardios: cardios.length ? cardios : undefined,
    cardioMin: minutosDeCardio(cardios) || null,
  }
}

export type DadosSoCardio = Partial<Pick<Sessao, 'tipo' | 'treinoId' | 'nomeTreino'>>

export function soCardio(s: DadosSoCardio): boolean {
  return s.tipo === 'checkin' && s.treinoId === null && s.nomeTreino === NOME_SO_CARDIO
}

export const RITMO_MIN_KM = 1

export interface Marca {
  valor: number
  recorde: boolean
}

export interface CardioDoTipo {
  tipo: TipoCardio
  ultima: { data: DataISO; texto: string }
  distancia: Marca | null
  tempo: Marca | null
  ritmo: Marca | null
  pontos: { data: DataISO; ritmo: number; km: number }[]
}

function melhorMarca(valores: (number | null)[], menorVence = false): Marca | null {
  const validos = valores.filter((v) => v !== null)
  if (!validos.length) return null
  const valor = menorVence ? Math.min(...validos) : Math.max(...validos)
  return { valor, recorde: valor !== validos[0] }
}

export function cardioPorTipo(
  sessoes: Pick<Sessao, 'data' | 'inicio' | 'status' | 'cardios'>[],
): CardioDoTipo[] {
  const feitos = sessoes
    .filter((s) => s.status === 'concluida')
    .sort((a, b) => a.data.localeCompare(b.data) || (a.inicio ?? '').localeCompare(b.inicio ?? ''))
    .flatMap((s) => (s.cardios ?? []).map((cardio) => ({ data: s.data, cardio })))
  return TIPOS_CARDIO.flatMap((tipo) => {
    const lista = feitos.filter((f) => f.cardio.tipo === tipo)
    const ultima = lista.at(-1)
    if (!ultima) return []
    const longos = lista.filter((f) => (f.cardio.distanciaKm ?? 0) >= RITMO_MIN_KM)
    return [
      {
        tipo,
        ultima: { data: ultima.data, texto: textoDoCardio(ultima.cardio) },
        distancia: melhorMarca(lista.map((f) => f.cardio.distanciaKm)),
        tempo: melhorMarca(lista.map((f) => f.cardio.minutos)),
        ritmo: melhorMarca(
          longos.map((f) => ritmoDe(f.cardio)),
          unidadeDoRitmo(tipo) !== 'km/h',
        ),
        pontos: lista.flatMap(({ data, cardio }) => {
          const ritmo = ritmoDe(cardio)
          return ritmo && cardio.distanciaKm ? [{ data, ritmo, km: cardio.distanciaKm }] : []
        }),
      },
    ]
  }).sort((a, b) => b.ultima.data.localeCompare(a.ultima.data))
}

export function cardioPorSemana(
  sessoes: Pick<Sessao, 'data' | 'status' | 'cardioMin'>[],
  hoje: DataISO,
  quantidade: number,
): { inicio: DataISO; minutos: number }[] {
  const porSemana = new Map<DataISO, number>()
  for (const s of sessoes) {
    if (s.status !== 'concluida' || !s.cardioMin) continue
    const inicio = inicioSemana(s.data)
    porSemana.set(inicio, (porSemana.get(inicio) ?? 0) + s.cardioMin)
  }
  return [...semanasAnteriores(hoje, quantidade - 1), inicioSemana(hoje)].map((inicio) => ({
    inicio,
    minutos: porSemana.get(inicio) ?? 0,
  }))
}
