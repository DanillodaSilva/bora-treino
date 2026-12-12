import type { DataISO, ItensEquipados } from '@/tipos'
import { deISO, inicioSemana, somarDias } from './datas'
import { diasTreinados, type SessaoBase } from './estatisticas'
import { itemPorId, visualValido } from './loja'
import { semanasSeguidas } from './semanas'

export const IDADE_MINIMA = 16
export const APELIDO_MAX = 20
const JANELA_DIAS = 60

export type Situacao = 'amigo' | 'recebido' | 'enviado'

export interface PessoaBase {
  apelido: string
  capi: string
  estagio: number
  visual: ItensEquipados
}

export interface Amigo extends PessoaBase {
  uid: string
  situacao: Situacao
  meta: number | null
  dias: number | null
  treinouHoje: boolean | null
  semanas: number | null
}

export interface Convite extends PessoaBase {
  situacao: Situacao | 'eu' | 'nenhuma'
}

export interface MeuCartao {
  apelido: string
  codigo: string
  mostraHoje: boolean
}

export interface CartaoPublico {
  capi: string
  estagio: number
  visual: ItensEquipados
  meta: number
  semanas: number
  semanasAte: DataISO
  dias: DataISO[]
}

export type Motivo = 'apelido' | 'incomodo' | 'finge' | 'outro'

export const MOTIVOS: { valor: Motivo; rotulo: string }[] = [
  { valor: 'apelido', rotulo: 'Apelido ofensivo' },
  { valor: 'incomodo', rotulo: 'Está me incomodando' },
  { valor: 'finge', rotulo: 'Finge ser outra pessoa' },
  { valor: 'outro', rotulo: 'Outro motivo' },
]

export function erroDoApelido(texto: string): string | null {
  const apelido = texto.trim()
  if (apelido.length < 2) return 'Use pelo menos 2 letras.'
  if (apelido.length > APELIDO_MAX) return `Use até ${APELIDO_MAX} letras.`
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ._-]+$/.test(apelido)) return 'Use só letras, números e espaço.'
  return null
}

export function podeEntrar(nascimento: DataISO | null, hoje: DataISO): boolean {
  if (!nascimento) return false
  const limite = deISO(hoje)
  limite.setFullYear(limite.getFullYear() - IDADE_MINIMA)
  return deISO(nascimento) <= limite
}

export function extrairCodigo(texto: string): string | null {
  const final = texto.trim().split(/[#/]/).at(-1) ?? ''
  const codigo = final.replace(/[\s-]/g, '').toUpperCase()
  return /^[A-Z2-9]{8}$/.test(codigo) ? codigo : null
}

export function codigoLegivel(codigo: string): string {
  return `${codigo.slice(0, 4)}-${codigo.slice(4)}`
}

export function visualConhecido(visual: unknown): ItensEquipados {
  if (!visual || typeof visual !== 'object') return {}
  return Object.fromEntries(
    Object.entries(visual).filter(
      ([encaixe, id]) => typeof id === 'string' && itemPorId(id)?.encaixe === encaixe,
    ),
  )
}

interface EntradaCartao {
  capi: string
  estagio: number
  visual?: ItensEquipados
  compras?: string[]
  diasPorSemana: number
  sessoes: SessaoBase[]
  hoje: DataISO
}

export function montarCartao(e: EntradaCartao): CartaoPublico {
  const s = semanasSeguidas(e.sessoes, e.diasPorSemana, e.hoje)
  const garantidas = s.escudos + (s.cumpridaEstaSemana ? 1 : 0)
  const inicio = somarDias(e.hoje, -JANELA_DIAS)
  return {
    capi: e.capi.trim().slice(0, APELIDO_MAX) || 'Capi',
    estagio: e.estagio,
    visual: visualValido(e.visual, e.compras),
    meta: e.diasPorSemana,
    semanas: s.semanas,
    semanasAte: somarDias(inicioSemana(e.hoje), 6 + 7 * garantidas),
    dias: [...diasTreinados(e.sessoes)].filter((d) => d >= inicio && d <= e.hoje).sort(),
  }
}

const progresso = (a: Amigo) => (a.dias ?? 0) / (a.meta ?? 1)

export function ordenarAmigos(lista: Amigo[]): Amigo[] {
  return [...lista].sort(
    (a, b) =>
      Number(b.treinouHoje ?? false) - Number(a.treinouHoje ?? false) ||
      progresso(b) - progresso(a) ||
      a.apelido.localeCompare(b.apelido, 'pt-BR'),
  )
}

export function textoSemana(dias: number, meta: number): string {
  if (dias > meta) return `${dias} treinos nesta semana`
  return `${dias} de ${meta} ${meta === 1 ? 'treino' : 'treinos'} nesta semana`
}

export function textoAtualizado(em: string | null, instante: Date): string {
  if (!em) return ''
  const minutos = Math.max(0, Math.floor((instante.getTime() - Date.parse(em)) / 60_000))
  if (minutos < 2) return 'Atualizado agora'
  if (minutos < 60) return `Atualizado há ${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `Atualizado há ${horas} ${horas === 1 ? 'hora' : 'horas'}`
  const dias = Math.floor(horas / 24)
  return `Atualizado há ${dias} ${dias === 1 ? 'dia' : 'dias'}`
}
