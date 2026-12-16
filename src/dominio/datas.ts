import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  getISODay,
  parse,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { DataISO, DiaSemana } from '@/tipos'

const FORMATO = 'yyyy-MM-dd'

export function paraISO(data: Date): DataISO {
  return format(data, FORMATO)
}

export function deISO(data: DataISO): Date {
  return parse(data, FORMATO, new Date(2000, 0, 1))
}

function comoData(data: Date | DataISO): Date {
  return typeof data === 'string' ? deISO(data) : data
}

let deslocamentoMs = 0

export function definirRelogio(iso: string | null): void {
  deslocamentoMs = iso ? new Date(iso).getTime() - Date.now() : 0
}

export function agora(): Date {
  return new Date(Date.now() + deslocamentoMs)
}

export function hojeISO(data: Date = agora()): DataISO {
  return paraISO(data)
}

export function diaSemana(data: Date | DataISO): DiaSemana {
  return getISODay(comoData(data)) as DiaSemana
}

export function inicioSemana(data: Date | DataISO): DataISO {
  return paraISO(startOfWeek(comoData(data), { weekStartsOn: 1 }))
}

export function somarDias(data: DataISO, dias: number): DataISO {
  return paraISO(addDays(deISO(data), dias))
}

export function diferencaDias(a: DataISO, b: DataISO): number {
  return differenceInCalendarDays(deISO(a), deISO(b))
}

export function diasDaSemana(inicio: DataISO): DataISO[] {
  return Array.from({ length: 7 }, (_, i) => somarDias(inicio, i))
}

export function dataPorExtenso(data: Date | DataISO): string {
  const texto = format(comoData(data), "EEEE, d 'de' MMMM", { locale: ptBR })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function dataCurta(data: Date | DataISO): string {
  return format(comoData(data), 'dd/MM', { locale: ptBR })
}

export function dataCompleta(data: Date | DataISO): string {
  return format(comoData(data), 'dd/MM/yyyy', { locale: ptBR })
}

export function diaMes(data: Date | DataISO): string {
  return format(comoData(data), 'd/M', { locale: ptBR })
}

export function inicioMes(data: Date | DataISO): DataISO {
  return paraISO(startOfMonth(comoData(data)))
}

export function fimMes(data: Date | DataISO): DataISO {
  return paraISO(endOfMonth(comoData(data)))
}

export function somarMeses(data: DataISO, meses: number): DataISO {
  return paraISO(addMonths(deISO(data), meses))
}

export function gradeDoMes(mes: DataISO): DataISO[] {
  const primeiro = deISO(inicioMes(mes))
  const inicio = paraISO(startOfWeek(primeiro, { weekStartsOn: 1 }))
  const fim = paraISO(endOfWeek(endOfMonth(primeiro), { weekStartsOn: 1 }))
  return Array.from({ length: diferencaDias(fim, inicio) + 1 }, (_, i) => somarDias(inicio, i))
}

export function nomeMes(data: Date | DataISO): string {
  const texto = format(comoData(data), "MMMM 'de' yyyy", { locale: ptBR })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function nomeDoMes(data: Date | DataISO): string {
  return format(comoData(data), 'MMMM', { locale: ptBR })
}

export function diaDoMes(data: DataISO): number {
  return deISO(data).getDate()
}

export function diaEMes(data: DataISO): string {
  const dia = diaDoMes(data)
  return `${dia === 1 ? '1º' : dia} de ${nomeDoMes(data)}`
}

export const NOMES_DIAS: Record<DiaSemana, { curto: string; longo: string }> = {
  1: { curto: 'Seg', longo: 'Segunda' },
  2: { curto: 'Ter', longo: 'Terça' },
  3: { curto: 'Qua', longo: 'Quarta' },
  4: { curto: 'Qui', longo: 'Quinta' },
  5: { curto: 'Sex', longo: 'Sexta' },
  6: { curto: 'Sáb', longo: 'Sábado' },
  7: { curto: 'Dom', longo: 'Domingo' },
}

export function nomeDoDia(data: DataISO): string {
  return NOMES_DIAS[diaSemana(data)].longo.toLowerCase()
}

export function noDia(data: DataISO): string {
  return `${diaSemana(data) >= 6 ? 'no' : 'na'} ${nomeDoDia(data)}`
}
