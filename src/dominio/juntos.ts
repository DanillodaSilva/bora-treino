import type { BonusJuntos, DataISO } from '@/tipos'
import type { Amigo } from './amigos'
import {
  deISO,
  diaEMes,
  diferencaDias,
  hojeISO,
  inicioSemana,
  nomeDoDia,
  paraISO,
  somarDias,
} from './datas'
import { type Lembrete, lerHora } from './lembretes'

export const SEMANAS_DESAFIO = [1, 2, 3, 4] as const
export const ONDE_MAX = 30
export const DIAS_PARA_COMBINAR = 14
export const ID_PRIMEIRO_COMBINADO = 1100
export const ID_ULTIMO_COMBINADO = 1119
const META_MINIMA = 2
const DIAS_PARA_LANCAR = 2
const DIAS_DO_BONUS = 7
const BONUS_POR_SEMANA = 2
const BONUS_MOEDAS = 20

export interface Desafio {
  id: string
  uid: string
  meu: boolean
  semanas: number
  inicio: DataISO
  aceito: boolean
  minhaMeta: number | null
  metaAmigo: number | null
  meusDias: number[]
  diasAmigo: number[]
}

export interface Combinado {
  id: string
  uid: string
  meu: boolean
  data: DataISO
  hora: string
  onde: string | null
  aceito: boolean
  osDoisTreinaram: boolean
}

export interface Juntos {
  desafios: Desafio[]
  combinados: Combinado[]
}

export interface NovoCombinado {
  data: DataISO
  hora: string
  onde: string | null
}

export type FaseDesafio = 'recebido' | 'enviado' | 'marcado' | 'andamento' | 'terminado' | 'vencido'
export type FaseCombinado = 'recebido' | 'enviado' | 'marcado' | 'feito' | 'passou'

export const IDS_COMBINADOS: number[] = Array.from(
  { length: ID_ULTIMO_COMBINADO - ID_PRIMEIRO_COMBINADO + 1 },
  (_, i) => ID_PRIMEIRO_COMBINADO + i,
)

const noPlural = (n: number, um: string, varios: string) => (n === 1 ? um : varios)

export const proximaSegunda = (hoje: DataISO): DataISO => somarDias(inicioSemana(hoje), 7)
export const metaNoDesafio = (meta: number): number => Math.max(META_MINIMA, meta)
export const fimDoDesafio = (d: Pick<Desafio, 'inicio' | 'semanas'>): DataISO =>
  somarDias(d.inicio, 7 * d.semanas - 1)
export const desafioFechado = (d: Desafio, hoje: DataISO): boolean =>
  diferencaDias(hoje, fimDoDesafio(d)) > DIAS_PARA_LANCAR

export function faseDoDesafio(d: Desafio, hoje: DataISO): FaseDesafio {
  if (!d.aceito) return hoje >= d.inicio ? 'vencido' : d.meu ? 'enviado' : 'recebido'
  if (hoje < d.inicio) return 'marcado'
  return hoje > fimDoDesafio(d) ? 'terminado' : 'andamento'
}

export function diasPorSemana(
  d: Pick<Desafio, 'inicio' | 'semanas'>,
  treinados: ReadonlySet<DataISO>,
): number[] {
  return Array.from({ length: d.semanas }, (_, semana) =>
    Array.from({ length: 7 }, (_, dia) => somarDias(d.inicio, 7 * semana + dia)),
  ).map((dias) => dias.filter((dia) => treinados.has(dia)).length)
}

export const semanasCumpridas = (dias: readonly number[], meta: number | null): number =>
  meta === null ? 0 : dias.filter((n) => n >= meta).length

export function cumpriDesafio(d: Desafio, dias: readonly number[]): boolean {
  return d.aceito && semanasCumpridas(dias, d.minhaMeta) === d.semanas
}

export const semanaDoDesafio = (d: Desafio, hoje: DataISO): number =>
  Math.min(d.semanas, Math.max(1, Math.floor(diferencaDias(hoje, d.inicio) / 7) + 1))

export function textoFaltam(feitos: number, meta: number): string {
  const faltam = meta - feitos
  if (faltam <= 0) return 'Semana fechada!'
  return `${noPlural(faltam, 'falta 1 treino', `faltam ${faltam} treinos`)} nesta semana`
}

export function linhaDoDesafio(apelido: string, feitos: number, meta: number): string {
  return feitos >= meta
    ? `Desafio com ${apelido}: semana fechada!`
    : `Desafio com ${apelido}: ${textoFaltam(feitos, meta)}.`
}

export function textoResultado(d: Desafio, meusDias: readonly number[], apelido: string): string {
  const minhas = semanasCumpridas(meusDias, d.minhaMeta)
  const dela = semanasCumpridas(d.diasAmigo, d.metaAmigo)
  const semanas = `${d.semanas} ${noPlural(d.semanas, 'semana', 'semanas')}`
  const eu = minhas === d.semanas
  const ela = dela === d.semanas
  if (eu && ela)
    return `Vocês dois cumpriram! ${semanas} ${noPlural(d.semanas, 'firme', 'firmes')}.`
  if (eu) return d.semanas === 1 ? 'Você cumpriu a semana!' : `Você cumpriu as ${semanas}!`
  if (ela) return `${apelido} cumpriu. Você fechou ${minhas} de ${semanas}.`
  return `Vocês fecharam ${minhas} e ${dela} de ${semanas}. Bora de novo?`
}

export function faseDoCombinado(c: Combinado, hoje: DataISO): FaseCombinado {
  if (c.aceito && c.osDoisTreinaram) return 'feito'
  if (c.data < hoje) return 'passou'
  return c.aceito ? 'marcado' : c.meu ? 'enviado' : 'recebido'
}

export function horaCurta(hora: string): string {
  const { h, m } = lerHora(hora)
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`
}

export const asHoras = (hora: string): string =>
  `${lerHora(hora).h < 2 ? 'à' : 'às'} ${horaCurta(hora)}`

export function diaDoCombinado(data: DataISO, hoje: DataISO): string {
  const faltam = diferencaDias(data, hoje)
  if (faltam === 0) return 'hoje'
  if (faltam === 1) return 'amanhã'
  return faltam < 7 ? nomeDoDia(data) : `${nomeDoDia(data)}, ${diaEMes(data)}`
}

const LUGAR_MASCULINO =
  /^(parque|clube|ginásio|ginasio|centro|estúdio|estudio|studio|box|ct|sesc|sesi|condomínio|condominio|prédio|predio|bosque|campo|estádio|estadio)\b/i

export const noLugar = (onde: string): string =>
  `${LUGAR_MASCULINO.test(onde) ? 'no' : 'na'} ${onde}`

const soPermitidos = /[^A-Za-zÀ-ÖØ-öø-ÿ0-9 .,'º-]/

export function erroDoOnde(texto: string): string | null {
  const onde = texto.trim()
  if (onde.length > ONDE_MAX) return `Use até ${ONDE_MAX} letras.`
  return soPermitidos.test(onde) ? 'Use só letras, números e espaço.' : null
}

export const ondeSugerido = (academia: string | undefined): string =>
  academia && !erroDoOnde(academia) ? academia.trim() : ''

export function horarioDe(c: Pick<Combinado, 'data' | 'hora'>): Date {
  const { h, m } = lerHora(c.hora)
  const dia = deISO(c.data)
  dia.setHours(h, m, 0, 0)
  return dia
}

export function horasPara(data: DataISO, agora: Date): string[] {
  return Array.from({ length: 96 }, (_, i) => {
    const h = String(Math.floor(i / 4)).padStart(2, '0')
    return `${h}:${String((i % 4) * 15).padStart(2, '0')}`
  }).filter((hora) => horarioDe({ data, hora }) > agora)
}

export function horaSugerida(preferida: string, opcoes: string[]): string | undefined {
  const { h, m } = lerHora(preferida)
  const minutos = h * 60 + m
  const distancia = (hora: string) => {
    const o = lerHora(hora)
    return Math.abs(o.h * 60 + o.m - minutos)
  }
  return [...opcoes].sort((a, b) => distancia(a) - distancia(b))[0]
}

export function bonusQueValem(lista: readonly BonusJuntos[] = []): BonusJuntos[] {
  const unicos = [...new Map(lista.map((b) => [b.id, b])).values()].sort(
    (a, b) => a.data.localeCompare(b.data) || a.id.localeCompare(b.id),
  )
  const dias = new Set<DataISO>()
  const porSemana = new Map<DataISO, number>()
  return unicos.filter(({ data }) => {
    const semana = inicioSemana(data)
    const n = porSemana.get(semana) ?? 0
    if (dias.has(data) || n >= BONUS_POR_SEMANA) return false
    dias.add(data)
    porSemana.set(semana, n + 1)
    return true
  })
}

export function novosBonus(
  combinados: readonly Combinado[],
  guardados: readonly BonusJuntos[] = [],
  hoje: DataISO,
): BonusJuntos[] {
  const lista = [...guardados]
  for (const c of [...combinados].sort((a, b) => a.data.localeCompare(b.data))) {
    const ha = diferencaDias(hoje, c.data)
    if (!c.aceito || !c.osDoisTreinaram || ha < 0 || ha > DIAS_DO_BONUS) continue
    if (lista.some((b) => b.id === c.id)) continue
    const bonus: BonusJuntos = { id: c.id, data: c.data, moedas: BONUS_MOEDAS }
    if (bonusQueValem([...lista, bonus]).length > bonusQueValem(lista).length) lista.push(bonus)
  }
  return lista.slice(guardados.length)
}

export function recompensasJuntos(lista?: readonly BonusJuntos[]) {
  return bonusQueValem(lista).map(({ data, moedas }) => ({ data, xp: 0, moedas }))
}

export const unirBonus = (a: BonusJuntos[] = [], b: BonusJuntos[] = []): BonusJuntos[] =>
  [...new Map([...a, ...b].map((x) => [x.id, x])).values()].sort(
    (x, y) => x.data.localeCompare(y.data) || x.id.localeCompare(y.id),
  )

export function lembretesDosCombinados(
  combinados: readonly Combinado[],
  amigos: readonly Pick<Amigo, 'uid' | 'apelido'>[],
  agora: Date,
): Lembrete[] {
  const nomes = new Map(amigos.map((a) => [a.uid, a.apelido]))
  const hoje = paraISO(agora)
  return combinados
    .filter((c) => nomes.has(c.uid) && ['marcado', 'enviado'].includes(faseDoCombinado(c, hoje)))
    .map((c) => ({ c, em: new Date(horarioDe(c).getTime() - 3_600_000) }))
    .filter(({ em }) => em > agora)
    .sort((a, b) => a.em.getTime() - b.em.getTime())
    .slice(0, IDS_COMBINADOS.length)
    .map(({ c, em }, i) => {
      const apelido = nomes.get(c.uid)!
      const hora = asHoras(c.hora)
      return {
        id: IDS_COMBINADOS[i],
        em,
        ...(c.aceito
          ? {
              titulo: `Bora com ${apelido} ${hora}?`,
              corpo: `Vocês combinaram ${c.onde ? noLugar(c.onde) : 'de treinar hoje'}. Veja se está de pé.`,
            }
          : {
              titulo: 'Bora treinar?',
              corpo: `Você chamou ${apelido} para treinar ${hora}. Veja se está de pé.`,
            }),
      }
    })
}

export function pedidosDeJuntos(juntos: Juntos | null | undefined, hoje = hojeISO()): number {
  if (!juntos) return 0
  return (
    juntos.desafios.filter((d) => faseDoDesafio(d, hoje) === 'recebido').length +
    juntos.combinados.filter((c) => faseDoCombinado(c, hoje) === 'recebido').length
  )
}
