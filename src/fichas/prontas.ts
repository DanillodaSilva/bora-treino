import type { Experiencia, Objetivo } from '@/tipos'

export type LocalTreino = 'academia' | 'casa'

export const TREINOS_PRONTOS = {
  CT1: {
    nome: 'Corpo todo 1',
    texto: `
Agachamento livre | 3 | 8-12 | 90s
Supino reto com barra | 3 | 8-12 | 90s
Puxada frontal | 3 | 8-12 | 90s
Elevação lateral com halteres | 3 | 12-15 | 60s
Prancha | 3 | 30-45s | 60s
`,
  },
  CT2: {
    nome: 'Corpo todo 2',
    texto: `
Leg press | 3 | 10-12 | 90s
Supino inclinado com halteres | 3 | 8-12 | 90s
Remada baixa na polia | 3 | 8-12 | 90s
Mesa flexora | 3 | 10-12 | 60s
Rosca direta com barra | 3 | 10-12 | 60s
Tríceps na polia | 3 | 10-12 | 60s
`,
  },
  CT3: {
    nome: 'Corpo todo 3',
    texto: `
Stiff com halteres | 3 | 8-12 | 90s
Supino máquina | 3 | 10-12 | 90s
Remada máquina | 3 | 10-12 | 90s
Desenvolvimento com halteres | 3 | 8-12 | 90s
Cadeira extensora | 3 | 12-15 | 60s
Panturrilha em pé | 3 | 12-15 | 45s
`,
  },
  EMP: {
    nome: 'Empurrar',
    texto: `
Supino reto com barra | 4 | 6-10 | 120s
Supino inclinado com halteres | 3 | 8-12 | 90s
Desenvolvimento com halteres | 3 | 8-12 | 90s
Elevação lateral com halteres | 3 | 12-15 | 60s
Tríceps na polia | 3 | 10-12 | 60s
Tríceps francês com halter | 3 | 10-12 | 60s
`,
  },
  PUX: {
    nome: 'Puxar',
    texto: `
Puxada frontal | 4 | 8-12 | 90s
Remada curvada com barra | 3 | 8-10 | 120s
Remada baixa na polia | 3 | 10-12 | 90s
Face pull | 3 | 12-15 | 60s
Rosca direta com barra | 3 | 8-12 | 60s
Rosca martelo | 3 | 10-12 | 60s
`,
  },
  PER: {
    nome: 'Pernas',
    texto: `
Agachamento livre | 4 | 6-10 | 120s
Leg press | 3 | 10-12 | 90s
Stiff com barra | 3 | 8-12 | 90s
Cadeira extensora | 3 | 12-15 | 60s
Mesa flexora | 3 | 10-12 | 60s
Panturrilha em pé | 4 | 12-15 | 45s
`,
  },
  SUP: {
    nome: 'Superior',
    texto: `
Supino reto com barra | 4 | 6-10 | 120s
Remada curvada com barra | 4 | 6-10 | 120s
Desenvolvimento com halteres | 3 | 8-12 | 90s
Puxada frontal | 3 | 8-12 | 90s
Rosca direta com barra | 3 | 10-12 | 60s
Tríceps na polia | 3 | 10-12 | 60s
`,
  },
  INF: {
    nome: 'Inferior',
    texto: `
Agachamento livre | 4 | 6-10 | 120s
Stiff com barra | 3 | 8-10 | 120s
Leg press | 3 | 10-12 | 90s
Mesa flexora | 3 | 10-12 | 60s
Panturrilha em pé | 4 | 12-15 | 45s
Prancha | 3 | 45-60s | 60s
`,
  },
  PEI: {
    nome: 'Peito',
    texto: `
Supino reto com barra | 4 | 6-10 | 120s
Supino inclinado com halteres | 4 | 8-12 | 90s
Crucifixo com halteres | 3 | 10-12 | 60s
Peck deck | 3 | 12-15 | 60s
Flexão de braço | 3 | 10-15 | 60s
`,
  },
  COS: {
    nome: 'Costas',
    texto: `
Barra fixa | 4 | 5-10 | 120s
Remada curvada com barra | 4 | 8-10 | 120s
Puxada com triângulo | 3 | 10-12 | 90s
Remada unilateral com halter | 3 | 10-12 | 60s
Face pull | 3 | 12-15 | 60s
`,
  },
  OMB: {
    nome: 'Ombros e abdômen',
    texto: `
Desenvolvimento com barra | 4 | 6-10 | 120s
Elevação lateral com halteres | 4 | 12-15 | 60s
Crucifixo inverso com halteres | 3 | 12-15 | 60s
Elevação lateral na polia | 3 | 12-15 | 60s
Abdominal na polia | 3 | 12-15 | 60s
Prancha | 3 | 45-60s | 60s
`,
  },
  BRA: {
    nome: 'Braços',
    texto: `
Rosca direta com barra | 4 | 8-10 | 90s
Tríceps testa com barra | 4 | 8-10 | 90s
Rosca alternada com halteres | 3 | 10-12 | 60s
Tríceps corda | 3 | 10-12 | 60s
Rosca martelo | 3 | 10-12 | 60s
Mergulho no banco | 3 | 10-15 | 60s
`,
  },
  FO1: {
    nome: 'Força 1',
    texto: `
Agachamento livre | 5 | 3-5 | 180s
Supino reto com barra | 5 | 3-5 | 180s
Remada curvada com barra | 4 | 5-8 | 120s
Prancha | 3 | 45-60s | 60s
`,
  },
  FO2: {
    nome: 'Força 2',
    texto: `
Levantamento terra | 4 | 3-5 | 180s
Desenvolvimento com barra | 4 | 4-6 | 150s
Barra fixa | 4 | 4-8 | 120s
Abdominal na polia | 3 | 10-12 | 60s
`,
  },
  FO3: {
    nome: 'Força 3',
    texto: `
Agachamento livre | 4 | 5-6 | 150s
Supino inclinado com barra | 4 | 5-6 | 150s
Puxada frontal | 4 | 6-8 | 120s
Elevação pélvica | 3 | 6-8 | 120s
`,
  },
  BI1: {
    nome: 'Bi-set 1',
    texto: `
Agachamento goblet | 3 | 12-15 | 60s
+ Supino reto com halteres | 3 | 10-12 | 60s
Puxada frontal | 3 | 10-12 | 60s
+ Afundo com halteres | 3 | 10-12 | 60s
Abdominal supra | 3 | 15-20 | 45s
+ Prancha | 3 | 30-45s | 45s
`,
  },
  BI2: {
    nome: 'Bi-set 2',
    texto: `
Leg press | 3 | 12-15 | 60s
+ Remada máquina | 3 | 10-12 | 60s
Desenvolvimento com halteres | 3 | 10-12 | 60s
+ Mesa flexora | 3 | 12-15 | 60s
Rosca alternada com halteres | 3 | 10-12 | 45s
+ Tríceps corda | 3 | 10-12 | 45s
`,
  },
  BI3: {
    nome: 'Bi-set 3',
    texto: `
Stiff com halteres | 3 | 10-12 | 60s
+ Flexão de braço | 3 | 8-15 | 60s
Remada baixa na polia | 3 | 10-12 | 60s
+ Cadeira extensora | 3 | 12-15 | 60s
Elevação lateral com halteres | 3 | 12-15 | 45s
+ Panturrilha em pé | 3 | 15-20 | 45s
`,
  },
  CA1: {
    nome: 'Casa 1',
    texto: `
Agachamento sem peso | 3 | 12-20 | 60s
Flexão de braço | 3 | 6-15 | 60s
Elevação pélvica no chão | 3 | 12-20 | 60s
Super-homem | 3 | 10-15 | 45s
Prancha | 3 | 20-45s | 45s
`,
  },
  CA2: {
    nome: 'Casa 2',
    texto: `
Afundo sem peso | 3 | 8-12 | 60s
Mergulho no banco | 3 | 8-15 | 60s
Cadeirinha na parede | 3 | 20-45s | 60s
Abdominal supra | 3 | 12-20 | 45s
Prancha lateral | 3 | 15-30s | 45s
`,
  },
  CA3: {
    nome: 'Casa 3',
    texto: `
Agachamento sem peso | 3 | 15-20 | 60s
Flexão de braço | 3 | 6-15 | 60s
Super-homem | 3 | 12-15 | 45s
Panturrilha em pé sem peso | 3 | 15-25 | 45s
Elevação de pernas | 3 | 8-15 | 45s
`,
  },
  CAS: {
    nome: 'Casa superior',
    texto: `
Flexão de braço | 4 | 8-20 | 60s
Mergulho no banco | 4 | 8-15 | 60s
Super-homem | 4 | 12-15 | 45s
Prancha | 3 | 30-60s | 45s
Prancha lateral | 3 | 20-40s | 45s
`,
  },
  CAI: {
    nome: 'Casa inferior',
    texto: `
Agachamento sem peso | 4 | 15-25 | 60s
Afundo sem peso | 4 | 10-15 | 60s
Elevação pélvica no chão | 4 | 15-20 | 60s
Cadeirinha na parede | 3 | 30-60s | 60s
Panturrilha em pé sem peso | 4 | 20-25 | 45s
Elevação de pernas | 3 | 10-15 | 45s
`,
  },
} satisfies Record<string, { nome: string; texto: string }>

export type CodigoTreino = keyof typeof TREINOS_PRONTOS

export interface FichaPronta {
  id: string
  nome: string
  local: LocalTreino
  treinos: CodigoTreino[]
  diasIdeais: number
  objetivos: Objetivo[]
  experiencias: Experiencia[]
}

const GERAIS: Objetivo[] = ['hipertrofia', 'saude', 'emagrecimento', 'condicionamento']

export const FICHAS_PRONTAS: FichaPronta[] = [
  {
    id: 'corpo-todo-3',
    nome: 'Corpo todo em 3 dias',
    local: 'academia',
    treinos: ['CT1', 'CT2', 'CT3'],
    diasIdeais: 3,
    objetivos: GERAIS,
    experiencias: ['iniciante'],
  },
  {
    id: 'corpo-todo-2',
    nome: 'Corpo todo em 2 dias',
    local: 'academia',
    treinos: ['CT1', 'CT2'],
    diasIdeais: 2,
    objetivos: GERAIS,
    experiencias: ['iniciante'],
  },
  {
    id: 'abc-3',
    nome: 'Empurrar, puxar e pernas',
    local: 'academia',
    treinos: ['EMP', 'PUX', 'PER'],
    diasIdeais: 3,
    objetivos: ['hipertrofia'],
    experiencias: ['intermediario'],
  },
  {
    id: 'superior-inferior-4',
    nome: 'Superior e inferior',
    local: 'academia',
    treinos: ['SUP', 'INF'],
    diasIdeais: 4,
    objetivos: ['hipertrofia', 'forca'],
    experiencias: ['intermediario', 'avancado'],
  },
  {
    id: 'abcde-5',
    nome: 'Um músculo por dia',
    local: 'academia',
    treinos: ['PEI', 'COS', 'PER', 'OMB', 'BRA'],
    diasIdeais: 5,
    objetivos: ['hipertrofia'],
    experiencias: ['avancado'],
  },
  {
    id: 'abc-6',
    nome: 'Empurrar, puxar e pernas, duas vezes',
    local: 'academia',
    treinos: ['EMP', 'PUX', 'PER'],
    diasIdeais: 6,
    objetivos: ['hipertrofia'],
    experiencias: ['avancado'],
  },
  {
    id: 'forca-3',
    nome: 'Força em 3 dias',
    local: 'academia',
    treinos: ['FO1', 'FO2', 'FO3'],
    diasIdeais: 3,
    objetivos: ['forca'],
    experiencias: ['intermediario', 'avancado'],
  },
  {
    id: 'biset-3',
    nome: 'Treino rápido em bi-set',
    local: 'academia',
    treinos: ['BI1', 'BI2', 'BI3'],
    diasIdeais: 3,
    objetivos: ['emagrecimento', 'condicionamento'],
    experiencias: ['intermediario', 'avancado'],
  },
  {
    id: 'casa-3',
    nome: 'Em casa, corpo todo',
    local: 'casa',
    treinos: ['CA1', 'CA2', 'CA3'],
    diasIdeais: 3,
    objetivos: GERAIS,
    experiencias: ['iniciante', 'intermediario'],
  },
  {
    id: 'casa-4',
    nome: 'Em casa, superior e inferior',
    local: 'casa',
    treinos: ['CAS', 'CAI'],
    diasIdeais: 4,
    objetivos: [...GERAIS, 'forca'],
    experiencias: ['intermediario', 'avancado'],
  },
]
