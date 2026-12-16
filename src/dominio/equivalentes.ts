import type { Grupo } from '@/tipos'
import { normalizarNome } from './formatos'
import { grupoAutomatico } from './grupos'

export type Padrao =
  | 'empurrar_horizontal'
  | 'empurrar_inclinado'
  | 'empurrar_vertical'
  | 'puxar_vertical'
  | 'puxar_horizontal'
  | 'flexao_cotovelo'
  | 'extensao_cotovelo'
  | 'elevacao_lateral'
  | 'agachar'
  | 'dobrar_quadril'
  | 'extensao_joelho'
  | 'flexao_joelho'
  | 'abducao'
  | 'panturrilha'
  | 'abdomen'
  | 'posterior_ombro'

export type Equipamento =
  'barra' | 'halteres' | 'maquina' | 'polia' | 'smith' | 'peso_corporal' | 'elastico'

export interface ExercicioCatalogo {
  chave: string
  nome: string
  grupo: Grupo
  padrao: Padrao
  equipamento: Equipamento
  porTempo?: true
}

export const NOMES_EQUIPAMENTO: Record<Equipamento, string> = {
  barra: 'Barra',
  halteres: 'Halteres',
  maquina: 'Máquina',
  polia: 'Polia',
  smith: 'Smith',
  peso_corporal: 'Peso do corpo',
  elastico: 'Elástico',
}

const LISTA: [string, Grupo, Padrao, Equipamento][] = [
  ['Supino reto com barra', 'peito', 'empurrar_horizontal', 'barra'],
  ['Supino reto com halteres', 'peito', 'empurrar_horizontal', 'halteres'],
  ['Supino máquina', 'peito', 'empurrar_horizontal', 'maquina'],
  ['Supino no smith', 'peito', 'empurrar_horizontal', 'smith'],
  ['Crucifixo na polia', 'peito', 'empurrar_horizontal', 'polia'],
  ['Flexão de braço', 'peito', 'empurrar_horizontal', 'peso_corporal'],
  ['Crucifixo com halteres', 'peito', 'empurrar_horizontal', 'halteres'],
  ['Peck deck', 'peito', 'empurrar_horizontal', 'maquina'],
  ['Supino inclinado com barra', 'peito', 'empurrar_inclinado', 'barra'],
  ['Supino inclinado com halteres', 'peito', 'empurrar_inclinado', 'halteres'],
  ['Supino inclinado no smith', 'peito', 'empurrar_inclinado', 'smith'],
  ['Supino inclinado máquina', 'peito', 'empurrar_inclinado', 'maquina'],
  ['Crossover de baixo para cima', 'peito', 'empurrar_inclinado', 'polia'],
  ['Desenvolvimento com barra', 'ombros', 'empurrar_vertical', 'barra'],
  ['Desenvolvimento com halteres', 'ombros', 'empurrar_vertical', 'halteres'],
  ['Desenvolvimento máquina', 'ombros', 'empurrar_vertical', 'maquina'],
  ['Desenvolvimento no smith', 'ombros', 'empurrar_vertical', 'smith'],
  ['Desenvolvimento Arnold', 'ombros', 'empurrar_vertical', 'halteres'],
  ['Elevação lateral com halteres', 'ombros', 'elevacao_lateral', 'halteres'],
  ['Elevação lateral na polia', 'ombros', 'elevacao_lateral', 'polia'],
  ['Elevação lateral máquina', 'ombros', 'elevacao_lateral', 'maquina'],
  ['Elevação lateral com elástico', 'ombros', 'elevacao_lateral', 'elastico'],
  ['Crucifixo inverso com halteres', 'ombros', 'posterior_ombro', 'halteres'],
  ['Crucifixo inverso máquina', 'ombros', 'posterior_ombro', 'maquina'],
  ['Face pull', 'ombros', 'posterior_ombro', 'polia'],
  ['Puxada frontal', 'costas', 'puxar_vertical', 'polia'],
  ['Barra fixa', 'costas', 'puxar_vertical', 'peso_corporal'],
  ['Puxada máquina', 'costas', 'puxar_vertical', 'maquina'],
  ['Puxada com triângulo', 'costas', 'puxar_vertical', 'polia'],
  ['Barra fixa com elástico', 'costas', 'puxar_vertical', 'elastico'],
  ['Remada curvada com barra', 'costas', 'puxar_horizontal', 'barra'],
  ['Remada unilateral com halter', 'costas', 'puxar_horizontal', 'halteres'],
  ['Remada baixa na polia', 'costas', 'puxar_horizontal', 'polia'],
  ['Remada máquina', 'costas', 'puxar_horizontal', 'maquina'],
  ['Remada cavalinho', 'costas', 'puxar_horizontal', 'barra'],
  ['Remada no smith', 'costas', 'puxar_horizontal', 'smith'],
  ['Super-homem', 'costas', 'puxar_horizontal', 'peso_corporal'],
  ['Rosca direta com barra', 'biceps', 'flexao_cotovelo', 'barra'],
  ['Rosca alternada com halteres', 'biceps', 'flexao_cotovelo', 'halteres'],
  ['Rosca martelo', 'biceps', 'flexao_cotovelo', 'halteres'],
  ['Rosca na polia', 'biceps', 'flexao_cotovelo', 'polia'],
  ['Rosca máquina', 'biceps', 'flexao_cotovelo', 'maquina'],
  ['Rosca com elástico', 'biceps', 'flexao_cotovelo', 'elastico'],
  ['Tríceps na polia', 'triceps', 'extensao_cotovelo', 'polia'],
  ['Tríceps corda', 'triceps', 'extensao_cotovelo', 'polia'],
  ['Tríceps testa com barra', 'triceps', 'extensao_cotovelo', 'barra'],
  ['Tríceps francês com halter', 'triceps', 'extensao_cotovelo', 'halteres'],
  ['Mergulho no banco', 'triceps', 'extensao_cotovelo', 'peso_corporal'],
  ['Tríceps máquina', 'triceps', 'extensao_cotovelo', 'maquina'],
  ['Mergulho nas paralelas', 'triceps', 'extensao_cotovelo', 'peso_corporal'],
  ['Agachamento livre', 'quadriceps', 'agachar', 'barra'],
  ['Agachamento no smith', 'quadriceps', 'agachar', 'smith'],
  ['Leg press', 'quadriceps', 'agachar', 'maquina'],
  ['Agachamento hack', 'quadriceps', 'agachar', 'maquina'],
  ['Agachamento goblet', 'quadriceps', 'agachar', 'halteres'],
  ['Afundo com halteres', 'quadriceps', 'agachar', 'halteres'],
  ['Agachamento búlgaro', 'quadriceps', 'agachar', 'halteres'],
  ['Agachamento sem peso', 'quadriceps', 'agachar', 'peso_corporal'],
  ['Afundo sem peso', 'quadriceps', 'agachar', 'peso_corporal'],
  ['Cadeirinha na parede', 'quadriceps', 'agachar', 'peso_corporal'],
  ['Cadeira extensora', 'quadriceps', 'extensao_joelho', 'maquina'],
  ['Levantamento terra', 'posterior', 'dobrar_quadril', 'barra'],
  ['Stiff com barra', 'posterior', 'dobrar_quadril', 'barra'],
  ['Stiff com halteres', 'posterior', 'dobrar_quadril', 'halteres'],
  ['Elevação pélvica', 'gluteos', 'dobrar_quadril', 'barra'],
  ['Elevação pélvica no chão', 'gluteos', 'dobrar_quadril', 'peso_corporal'],
  ['Mesa flexora', 'posterior', 'flexao_joelho', 'maquina'],
  ['Cadeira flexora', 'posterior', 'flexao_joelho', 'maquina'],
  ['Flexora em pé', 'posterior', 'flexao_joelho', 'maquina'],
  ['Cadeira abdutora', 'gluteos', 'abducao', 'maquina'],
  ['Abdução na polia', 'gluteos', 'abducao', 'polia'],
  ['Abdução com elástico', 'gluteos', 'abducao', 'elastico'],
  ['Panturrilha em pé', 'panturrilha', 'panturrilha', 'maquina'],
  ['Panturrilha sentado', 'panturrilha', 'panturrilha', 'maquina'],
  ['Panturrilha no leg press', 'panturrilha', 'panturrilha', 'maquina'],
  ['Panturrilha no smith', 'panturrilha', 'panturrilha', 'smith'],
  ['Panturrilha em pé sem peso', 'panturrilha', 'panturrilha', 'peso_corporal'],
  ['Abdominal supra', 'abdomen', 'abdomen', 'peso_corporal'],
  ['Abdominal na polia', 'abdomen', 'abdomen', 'polia'],
  ['Prancha', 'abdomen', 'abdomen', 'peso_corporal'],
  ['Elevação de pernas', 'abdomen', 'abdomen', 'peso_corporal'],
  ['Abdominal máquina', 'abdomen', 'abdomen', 'maquina'],
  ['Prancha lateral', 'abdomen', 'abdomen', 'peso_corporal'],
]

const POR_TEMPO = new Set(['Prancha', 'Prancha lateral', 'Cadeirinha na parede'])

export const CATALOGO: ExercicioCatalogo[] = LISTA.map(([nome, grupo, padrao, equipamento]) => ({
  chave: normalizarNome(nome),
  nome,
  grupo,
  padrao,
  equipamento,
  ...(POR_TEMPO.has(nome) ? { porTempo: true as const } : {}),
}))

const APELIDOS: Record<string, string> = {
  'supino reto': 'supino reto com barra',
  'supino inclinado': 'supino inclinado com barra',
  'supino com halteres': 'supino reto com halteres',
  agachamento: 'agachamento livre',
  'puxada alta': 'puxada frontal',
  pulldown: 'puxada frontal',
  'remada curvada': 'remada curvada com barra',
  'remada baixa': 'remada baixa na polia',
  serrote: 'remada unilateral com halter',
  'rosca direta': 'rosca direta com barra',
  'rosca alternada': 'rosca alternada com halteres',
  'triceps pulley': 'triceps na polia',
  'triceps testa': 'triceps testa com barra',
  'triceps frances': 'triceps frances com halter',
  stiff: 'stiff com barra',
  terra: 'levantamento terra',
  desenvolvimento: 'desenvolvimento com halteres',
  'elevacao lateral': 'elevacao lateral com halteres',
  extensora: 'cadeira extensora',
  flexora: 'mesa flexora',
  abdutora: 'cadeira abdutora',
  crucifixo: 'crucifixo com halteres',
  'crucifixo inverso': 'crucifixo inverso com halteres',
  flexao: 'flexao de braco',
}

const POR_CHAVE = new Map(CATALOGO.map((e) => [e.chave, e]))

export function noCatalogo(nome: string): ExercicioCatalogo | null {
  const chave = normalizarNome(nome)
  return POR_CHAVE.get(chave) ?? POR_CHAVE.get(APELIDOS[chave] ?? '') ?? null
}

export function buscarNoCatalogo(texto: string, limite = 5): ExercicioCatalogo[] {
  const busca = normalizarNome(texto)
  if (busca.length < 2 || POR_CHAVE.has(busca)) return []
  const palavras = busca.split(' ')
  return CATALOGO.filter((e) => palavras.every((p) => e.chave.includes(p))).slice(0, limite)
}

export function ehComposto(nome: string): boolean {
  const padrao = noCatalogo(nome)?.padrao
  return !!padrao && /^(empurrar_|puxar_|agachar$|dobrar_quadril$)/.test(padrao)
}

export interface Equivalentes {
  parecidos: ExercicioCatalogo[]
  mesmoMusculo: ExercicioCatalogo[]
}

const LIMITE = 6

export function equivalentes(nome: string): Equivalentes {
  const atual = noCatalogo(nome)
  const chave = normalizarNome(nome)
  if (!atual) {
    const grupo = grupoAutomatico(nome)
    return {
      parecidos: [],
      mesmoMusculo: CATALOGO.filter((e) => e.grupo === grupo && e.chave !== chave).slice(0, LIMITE),
    }
  }
  const outros = CATALOGO.filter((e) => e.chave !== atual.chave)
  const mesmoPadrao = outros.filter((e) => e.padrao === atual.padrao)
  const parecidos = [
    ...mesmoPadrao.filter((e) => e.equipamento !== atual.equipamento),
    ...mesmoPadrao.filter((e) => e.equipamento === atual.equipamento),
  ].slice(0, LIMITE)
  const mesmoMusculo = outros
    .filter((e) => e.grupo === atual.grupo && e.padrao !== atual.padrao)
    .slice(0, LIMITE)
  return { parecidos, mesmoMusculo }
}
