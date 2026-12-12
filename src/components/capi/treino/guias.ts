import { noCatalogo } from '@/dominio/equivalentes'
import type { Pernas } from './boneco'
import type { Apoio, Equipamento } from './equipamentos'
import {
  cabo,
  resolverFrente,
  resolverPose,
  TORNOZELO,
  type Ponto,
  type PoseFrente,
  type PoseLado,
  type Resolvida,
} from './esqueleto'

interface Base {
  nome: string
  equipamento: Equipamento
  apoio: Apoio
  polia?: Ponto
  isometria?: boolean
  tambem: string[]
  dicas: [string, string, string]
  erro: string
}

export interface GuiaLado extends Base {
  vista: 'lado'
  comeco: PoseLado
  fim: PoseLado
  noCorpo?: 'plataforma' | 'rolo-frente' | 'rolo-atras'
}

export interface GuiaFrente extends Base {
  vista: 'frente'
  comeco: PoseFrente
  fim: PoseFrente
  bracos: number
  pernas: Pernas
  dobra?: 1 | -1
  escala?: number
}

export type Guia = GuiaLado | GuiaFrente

export function poseDoGuia(guia: Guia, t: number): Resolvida {
  const pose =
    guia.vista === 'lado'
      ? resolverPose(guia.comeco, guia.fim, t)
      : resolverFrente(guia.comeco, guia.fim, guia, t)
  if (guia.polia) pose.cabo = cabo(guia.polia, guia.vista === 'lado' ? pose.mao : pose.barra)
  return pose
}

const PE_AGACHAMENTO = { alvo: [108, TORNOZELO], dobra: 1 } as const
const PE_SUPINO = { alvo: [176, TORNOZELO], dobra: 1 } as const
const PE_INCLINADO = { alvo: [170, TORNOZELO], dobra: 1 } as const
const PE_TRICEPS = { alvo: [78, TORNOZELO], dobra: 1 } as const
const PE_REMADA = { alvo: [106, TORNOZELO], dobra: 1 } as const
const PE_PELVICA = { alvo: [160, TORNOZELO], dobra: 1 } as const
const SENTADA = { alvo: [134, 180], dobra: 1 } as const
const NA_BARRA = { noTronco: [32, -6], dobra: 1 } as const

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
  {
    nome: 'Supino inclinado com halteres',
    vista: 'lado',
    comeco: {
      quadril: [126, 162],
      tronco: -60,
      cabeca: -74,
      braco: { alvo: [106, 86], dobra: -1 },
      perna: PE_INCLINADO,
      pe: 0,
    },
    fim: {
      quadril: [126, 162],
      tronco: -60,
      cabeca: -74,
      braco: { alvo: [114, 110], dobra: -1 },
      perna: PE_INCLINADO,
      pe: 0,
    },
    equipamento: 'halteres',
    apoio: 'banco-inclinado',
    tambem: ['ombros', 'tríceps'],
    dicas: [
      'Banco com inclinação leve, perto de 30°.',
      'Desça os halteres ao lado do peito.',
      'Suba sem bater um no outro.',
    ],
    erro: 'Deixar o banco quase em pé.',
  },
  {
    nome: 'Flexão de braço',
    vista: 'lado',
    comeco: {
      quadril: { tornozelo: [46, 188] },
      tronco: 70.5,
      cabeca: 44,
      braco: { alvo: [160, 206], dobra: 1 },
      perna: { angulos: [-70.5, -70.5] },
      pe: 78,
    },
    fim: {
      quadril: { tornozelo: [46, 188] },
      tronco: 85.5,
      cabeca: 36,
      braco: { alvo: [160, 206], dobra: 1 },
      perna: { angulos: [-85.5, -85.5] },
      pe: 87,
    },
    equipamento: null,
    apoio: null,
    tambem: ['tríceps', 'abdômen'],
    dicas: [
      'Corpo reto da cabeça aos pés.',
      'Mãos um pouco além dos ombros.',
      'Desça o peito inteiro, não só a cabeça.',
    ],
    erro: 'Deixar o quadril cair.',
  },
  {
    nome: 'Desenvolvimento com halteres',
    vista: 'frente',
    comeco: { corpo: 0, mao: [66, 104] },
    fim: { corpo: 0, mao: [50, 50] },
    bracos: 44,
    pernas: 'em-pe',
    equipamento: 'halteres-deitados',
    apoio: null,
    tambem: ['tríceps'],
    dicas: [
      'Barriga firme.',
      'Comece com os halteres perto das orelhas.',
      'Suba até quase esticar os braços.',
    ],
    erro: 'Arquear as costas para subir.',
  },
  {
    nome: 'Elevação lateral com halteres',
    vista: 'frente',
    comeco: { corpo: 0, mao: [50, 188] },
    fim: { corpo: 0, mao: [88, 136] },
    bracos: 30,
    pernas: 'em-pe',
    equipamento: 'halteres',
    apoio: null,
    dobra: 1,
    tambem: [],
    dicas: ['Cotovelos levemente dobrados.', 'Suba só até a altura dos ombros.', 'Desça devagar.'],
    erro: 'Usar impulso do corpo.',
  },
  {
    nome: 'Puxada frontal',
    vista: 'frente',
    comeco: { corpo: 12, mao: [64, 68] },
    fim: { corpo: 12, mao: [64, 140] },
    bracos: 44,
    pernas: 'sentada',
    equipamento: 'barra-longa',
    apoio: 'puxada',
    polia: [0, 12],
    tambem: ['bíceps'],
    dicas: [
      'Peito aberto, tronco quase reto.',
      'Puxe os cotovelos para baixo.',
      'Barra na altura do queixo.',
    ],
    erro: 'Puxar a barra por trás do pescoço.',
  },
  {
    nome: 'Barra fixa',
    vista: 'frente',
    comeco: { corpo: -4, mao: [58, 48] },
    fim: { corpo: -81, mao: [58, 48] },
    bracos: 44,
    pernas: 'penduradas',
    equipamento: null,
    apoio: 'barra-fixa',
    escala: 0.85,
    tambem: ['bíceps'],
    dicas: [
      'Comece com os braços esticados.',
      'Puxe os cotovelos para baixo.',
      'Desça controlando até o fim.',
    ],
    erro: 'Balançar as pernas para subir.',
  },
  {
    nome: 'Remada baixa na polia',
    vista: 'lado',
    comeco: {
      quadril: [80, 166],
      tronco: 10,
      cabeca: 6,
      braco: { alvo: [144, 130], dobra: -1 },
      perna: SENTADA,
      pe: -82,
    },
    fim: {
      quadril: [80, 166],
      tronco: -4,
      cabeca: 0,
      braco: { alvo: [103, 144], dobra: -1 },
      perna: SENTADA,
      pe: -82,
    },
    equipamento: 'pegador',
    apoio: 'remada',
    polia: [206, 142],
    tambem: ['bíceps'],
    dicas: [
      'Costas retas e joelhos um pouco dobrados.',
      'Puxe até a barriga.',
      'Junte as escápulas no fim.',
    ],
    erro: 'Jogar o tronco para trás.',
  },
  {
    nome: 'Rosca direta com barra',
    vista: 'lado',
    comeco: {
      quadril: [104, 143],
      tronco: 0,
      cabeca: 0,
      braco: { angulos: [8, 16] },
      perna: PE_AGACHAMENTO,
      pe: 0,
    },
    fim: {
      quadril: [104, 143],
      tronco: 0,
      cabeca: 0,
      braco: { angulos: [14, 126] },
      perna: PE_AGACHAMENTO,
      pe: 0,
    },
    equipamento: 'barra',
    apoio: null,
    tambem: ['antebraço'],
    dicas: [
      'Cotovelos parados ao lado do corpo.',
      'Suba sem mexer os ombros.',
      'Desça até quase esticar.',
    ],
    erro: 'Balançar o corpo para subir a barra.',
  },
  {
    nome: 'Tríceps na polia',
    vista: 'lado',
    comeco: {
      quadril: [74, 143],
      tronco: 11,
      cabeca: 4,
      braco: { angulos: [10, 108] },
      perna: PE_TRICEPS,
      pe: 0,
    },
    fim: {
      quadril: [74, 143],
      tronco: 11,
      cabeca: 4,
      braco: { angulos: [10, 24] },
      perna: PE_TRICEPS,
      pe: 0,
    },
    equipamento: 'puxador',
    apoio: 'polia-alta',
    polia: [172, 20],
    tambem: [],
    dicas: ['Cotovelos colados no corpo.', 'Estique os braços até o fim.', 'Volte devagar.'],
    erro: 'Abrir os cotovelos.',
  },
  {
    nome: 'Levantamento terra',
    vista: 'lado',
    comeco: {
      quadril: [80, 166],
      tronco: 56,
      cabeca: 26,
      braco: { alvo: [120, 193], dobra: -1 },
      perna: PE_AGACHAMENTO,
      pe: 0,
    },
    fim: {
      quadril: [104, 143],
      tronco: 0,
      cabeca: 0,
      braco: { alvo: [120, 146], dobra: -1 },
      perna: PE_AGACHAMENTO,
      pe: 0,
    },
    equipamento: 'barra',
    apoio: null,
    tambem: ['glúteos', 'costas'],
    dicas: [
      'Barra perto das canelas.',
      'Costas retas do começo ao fim.',
      'Empurre o chão com os pés.',
    ],
    erro: 'Arredondar as costas.',
  },
  {
    nome: 'Stiff com barra',
    vista: 'lado',
    comeco: {
      quadril: [104, 142],
      tronco: 0,
      cabeca: 0,
      braco: { alvo: [120, 146], dobra: -1 },
      perna: PE_AGACHAMENTO,
      pe: 0,
    },
    fim: {
      quadril: [84, 149],
      tronco: 74,
      cabeca: 44,
      braco: { alvo: [124, 190], dobra: -1 },
      perna: PE_AGACHAMENTO,
      pe: 0,
    },
    equipamento: 'barra',
    apoio: null,
    tambem: ['glúteos'],
    dicas: [
      'Joelhos quase esticados.',
      'Leve o quadril para trás.',
      'Desça até sentir a parte de trás da coxa.',
    ],
    erro: 'Arredondar as costas para descer mais.',
  },
  {
    nome: 'Leg press',
    vista: 'lado',
    comeco: {
      quadril: [98, 178],
      tronco: -40,
      cabeca: -28,
      braco: { alvo: [120, 184], dobra: 1 },
      perna: { alvo: [140.5, 135.5], dobra: -1 },
      pe: -135,
    },
    fim: {
      quadril: [98, 178],
      tronco: -40,
      cabeca: -28,
      braco: { alvo: [120, 184], dobra: 1 },
      perna: { alvo: [127, 149], dobra: -1 },
      pe: -135,
    },
    equipamento: null,
    apoio: 'leg-press',
    noCorpo: 'plataforma',
    tambem: ['glúteos'],
    dicas: [
      'Costas e quadril apoiados no banco.',
      'Desça até os joelhos dobrarem perto de 90°.',
      'Empurre com o pé inteiro.',
    ],
    erro: 'Travar os joelhos no fim.',
  },
  {
    nome: 'Elevação pélvica',
    vista: 'lado',
    comeco: {
      quadril: { ombro: [74, 163] },
      tronco: -60,
      cabeca: -58,
      braco: NA_BARRA,
      perna: PE_PELVICA,
      pe: 0,
    },
    fim: {
      quadril: { ombro: [74, 163] },
      tronco: -90,
      cabeca: -66,
      braco: NA_BARRA,
      perna: PE_PELVICA,
      pe: 0,
    },
    equipamento: 'barra',
    apoio: 'banco-baixo',
    tambem: ['posterior'],
    dicas: [
      'Ombros apoiados no banco.',
      'Suba até alinhar ombros, quadril e joelhos.',
      'Segure um segundo em cima.',
    ],
    erro: 'Forçar a lombar para subir mais.',
  },
  {
    nome: 'Cadeira extensora',
    vista: 'lado',
    comeco: {
      quadril: [86, 152],
      tronco: -8,
      cabeca: 0,
      braco: { alvo: [100, 154], dobra: 1 },
      perna: { angulos: [88, -4] },
      pe: 0,
    },
    fim: {
      quadril: [86, 152],
      tronco: -8,
      cabeca: 0,
      braco: { alvo: [100, 154], dobra: 1 },
      perna: { angulos: [88, 82] },
      pe: -74,
    },
    equipamento: null,
    apoio: 'cadeira',
    noCorpo: 'rolo-frente',
    tambem: [],
    dicas: [
      'Encosto ajustado para o joelho ficar na ponta do banco.',
      'Estique as pernas sem tranco.',
      'Desça devagar.',
    ],
    erro: 'Soltar o peso na descida.',
  },
  {
    nome: 'Mesa flexora',
    vista: 'lado',
    comeco: {
      quadril: [116, 152],
      tronco: 90,
      cabeca: 58,
      braco: { alvo: [182, 198], dobra: -1 },
      perna: { angulos: [-92, -92] },
      pe: 118,
    },
    fim: {
      quadril: [116, 152],
      tronco: 90,
      cabeca: 58,
      braco: { alvo: [182, 198], dobra: -1 },
      perna: { angulos: [-92, -172] },
      pe: 190,
    },
    equipamento: null,
    apoio: 'mesa',
    noCorpo: 'rolo-atras',
    tambem: ['panturrilha'],
    dicas: [
      'Quadril colado no banco.',
      'Leve os calcanhares na direção do quadril.',
      'Volte devagar.',
    ],
    erro: 'Levantar o quadril para ajudar.',
  },
  {
    nome: 'Panturrilha em pé',
    vista: 'lado',
    comeco: {
      quadril: { tornozelo: [108.4, 194.8] },
      tronco: 0,
      cabeca: 0,
      braco: { alvo: [154, 118], dobra: -1 },
      perna: { angulos: [-3.3, -3.3] },
      pe: -18,
    },
    fim: {
      quadril: { tornozelo: [120.4, 181.2] },
      tronco: 0,
      cabeca: 0,
      braco: { alvo: [154, 118], dobra: -1 },
      perna: { angulos: [7.8, 7.8] },
      pe: 35,
    },
    equipamento: null,
    apoio: 'degrau',
    tambem: [],
    dicas: ['Suba o máximo que conseguir.', 'Pare um segundo em cima.', 'Desça até alongar.'],
    erro: 'Fazer rápido e pela metade.',
  },
  {
    nome: 'Prancha',
    vista: 'lado',
    comeco: {
      quadril: { tornozelo: [46, 188] },
      tronco: 84.5,
      cabeca: 38,
      braco: { angulos: [0, 89] },
      perna: { angulos: [-84.5, -84.5] },
      pe: 86,
    },
    fim: {
      quadril: { tornozelo: [46, 188] },
      tronco: 83.6,
      cabeca: 36,
      braco: { angulos: [0, 89] },
      perna: { angulos: [-83.6, -83.6] },
      pe: 86,
    },
    equipamento: null,
    apoio: null,
    isometria: true,
    tambem: ['ombros'],
    dicas: ['Cotovelos embaixo dos ombros.', 'Barriga e glúteos firmes.', 'Continue respirando.'],
    erro: 'Levantar demais o quadril.',
  },
]

const POR_CHAVE = new Map(GUIAS.map((g) => [noCatalogo(g.nome)?.chave, g]))

export function guiaDoExercicio(nome: string): Guia | null {
  const chave = noCatalogo(nome)?.chave
  return (chave && POR_CHAVE.get(chave)) || null
}
