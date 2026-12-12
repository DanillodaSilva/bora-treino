import { noCatalogo } from '@/dominio/equivalentes'
import type { Apoio, Equipamento } from './equipamentos'
import { TORNOZELO, type PoseLado } from './esqueleto'

export interface Guia {
  nome: string
  vista: 'lado'
  comeco: PoseLado
  fim: PoseLado
  equipamento: Equipamento
  apoio: Apoio
  tambem: string[]
  dicas: [string, string, string]
  erro: string
}

const PE_AGACHAMENTO = { alvo: [108, TORNOZELO], dobra: 1 } as const
const PE_SUPINO = { alvo: [176, TORNOZELO], dobra: 1 } as const
const PE_REMADA = { alvo: [106, TORNOZELO], dobra: 1 } as const

export const GUIAS: Guia[] = [
  {
    nome: 'Agachamento livre',
    vista: 'lado',
    comeco: {
      quadril: [104, 143],
      tronco: 4,
      cabeca: 2,
      braco: { noTronco: [-17, -61], dobra: 1 },
      perna: PE_AGACHAMENTO,
      pe: 0,
    },
    fim: {
      quadril: [91, 174],
      tronco: 34,
      cabeca: 12,
      braco: { noTronco: [-17, -61], dobra: 1 },
      perna: PE_AGACHAMENTO,
      pe: 0,
    },
    equipamento: 'barra',
    apoio: null,
    tambem: ['glúteos', 'posterior'],
    dicas: [
      'Pés na largura dos ombros.',
      'Desça como se fosse sentar.',
      'Joelhos na direção dos pés.',
    ],
    erro: 'Tirar os calcanhares do chão.',
  },
  {
    nome: 'Supino reto com barra',
    vista: 'lado',
    comeco: {
      quadril: [142, 156],
      tronco: -90,
      cabeca: -90,
      braco: { alvo: [95, 99], dobra: -1 },
      perna: PE_SUPINO,
      pe: 0,
    },
    fim: {
      quadril: [142, 156],
      tronco: -90,
      cabeca: -90,
      braco: { alvo: [107, 121], dobra: -1 },
      perna: PE_SUPINO,
      pe: 0,
    },
    equipamento: 'barra',
    apoio: 'banco-reto',
    tambem: ['tríceps', 'ombros'],
    dicas: [
      'Pés firmes no chão.',
      'Desça a barra até perto do peito.',
      'Cotovelos um pouco fechados, não abertos em T.',
    ],
    erro: 'Bater a barra no peito para subir.',
  },
  {
    nome: 'Remada curvada com barra',
    vista: 'lado',
    comeco: {
      quadril: [88, 149],
      tronco: 58,
      cabeca: 28,
      braco: { alvo: [136, 178], dobra: -1 },
      perna: PE_REMADA,
      pe: 0,
    },
    fim: {
      quadril: [88, 149],
      tronco: 58,
      cabeca: 28,
      braco: { alvo: [127, 153], dobra: -1 },
      perna: PE_REMADA,
      pe: 0,
    },
    equipamento: 'barra',
    apoio: null,
    tambem: ['bíceps', 'ombros'],
    dicas: [
      'Incline o tronco com as costas retas.',
      'Puxe a barra na direção da barriga.',
      'Desça devagar.',
    ],
    erro: 'Balançar o tronco para ajudar.',
  },
]

const POR_CHAVE = new Map(GUIAS.map((g) => [noCatalogo(g.nome)?.chave, g]))

export function guiaDoExercicio(nome: string): Guia | null {
  const chave = noCatalogo(nome)?.chave
  return (chave && POR_CHAVE.get(chave)) || null
}
