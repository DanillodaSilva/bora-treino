import type { Cardio, Sessao, TipoCardio } from '@/tipos'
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

export function fmtRitmo(valor: number, tipo: TipoCardio): string {
  const unidade = unidadeDoRitmo(tipo)
  if (unidade === 'km/h') return `${numeroPeso(valor)} km/h`
  const segundos = Math.round(valor)
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')} ${unidade}`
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
