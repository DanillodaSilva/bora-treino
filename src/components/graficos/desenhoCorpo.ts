import type { GrupoMusculo } from '@/dominio/musculos'

export const ESPELHO = 'translate(120 0) scale(-1 1)'

export const SILHUETA = {
  tronco:
    'M60 42.5 C50 42.5 42 44.5 37 48.5 C35 60 37 72 39 84 C40.6 96 41 106 39.4 115 C37.6 124 36.8 130 37.4 138 C44 145 54 146.5 60 143 C66 146.5 76 145 82.6 138 C83.2 130 82.4 124 80.6 115 C79 106 79.4 96 81 84 C83 72 85 60 83 48.5 C78 44.5 70 42.5 60 42.5 Z',
  braco:
    'M40 46.5 C29.5 44.5 22.5 51 22.5 60.5 C22 72 18.4 82 16.8 93 C13.6 104 11.6 116 11 126 C8 132 9 140.5 14.5 141 C20.4 141.4 22.4 136 22.8 129 C27 118 31 106 32.2 96 C35.4 86 38 76 40 66 Z',
  perna:
    'M37.6 130 C34.6 150 35.4 170 38 187 C36 199 37.6 212 41 225 C41 230.5 35.6 233 35 238 C34.8 242.6 49 243.4 53.6 240.4 C55.4 237 53.6 230 54 224 C57.4 212 57.8 200 55.6 188 C58.6 172 60 158 60.4 142 L60.4 130 Z',
}

const OMBRO =
  'M40 48.8 C31 46.8 24.8 52 24.8 60.4 C24.6 65.6 28 67.2 32 65.2 C37 62.4 39.4 56.4 42.6 51 C43.2 49.6 42 49.2 40 48.8 Z'
const BRACO =
  'M24.4 69.6 C28 67.6 34.6 67 36 69.4 C36.4 76 34.6 85.6 32 92 C29.6 94.2 21.8 93 20 90.4 C20.4 83 22 76 24.4 69.6 Z'
const ANTEBRACO =
  'M19.4 95.6 C22.4 94.6 28.4 95.8 29.8 98.2 C28.8 107 25 117.5 21.2 126 C19.4 127.6 15 126.8 14 125 C14.2 115 16.2 104.4 19.4 95.6 Z'

const gomo = (y: number) =>
  `M58.8 ${y} H50 Q46.8 ${y} 46.8 ${y + 3.2} V${y + 7.8} Q46.8 ${y + 11} 50 ${y + 11} H58.8 Z`

export interface Regiao {
  grupo: GrupoMusculo
  caminhos: string[]
}

export const FRENTE: Regiao[] = [
  {
    grupo: 'quadriceps',
    caminhos: [
      'M39.5 143.5 C45 147.5 51 149 57.4 148.2 C57.6 160 55.6 174 52.8 183 C50 187 43 187 40.4 183 C37.6 171 37.2 156 39.5 143.5 Z',
    ],
  },
  { grupo: 'antebraco', caminhos: [ANTEBRACO] },
  {
    grupo: 'abdomen',
    caminhos: [
      ...[81, 94, 107].map(gomo),
      'M58.8 120 H48.5 C47 120 46.4 121.4 47 122.8 C49.5 128 54 132 58.8 133.5 Z',
    ],
  },
  { grupo: 'biceps', caminhos: [BRACO] },
  {
    grupo: 'peito',
    caminhos: [
      'M58.5 50.5 H48 C42 51 39.5 56 39.5 62 C39.5 72 45 77 52 76.5 C56.5 76 58.5 73.5 58.5 70 Z',
    ],
  },
  { grupo: 'ombros', caminhos: [OMBRO] },
]

export const COSTAS: Regiao[] = [
  {
    grupo: 'panturrilha',
    caminhos: [
      'M40.6 191.5 C44 189.4 49.4 189.4 53 191.5 C55.4 200 54.4 210 51.4 218.5 C49.4 221 45 221 43 218.5 C39.6 210 38.6 200 40.6 191.5 Z',
    ],
  },
  {
    grupo: 'posterior',
    caminhos: [
      'M40.5 148 C45 150.5 51 151 56.5 149 C57.4 160 56 174 53 184 C50 188 42.5 188 39.5 184 C37.4 172 37.6 159 40.5 148 Z',
    ],
  },
  {
    grupo: 'gluteos',
    caminhos: [
      'M58.8 119 C52 115.5 43.5 117 41.5 124 C39.5 132 40.5 141 46 143.5 C51.5 145.5 57 143 58.8 138.5 Z',
    ],
  },
  { grupo: 'antebraco', caminhos: [ANTEBRACO] },
  { grupo: 'triceps', caminhos: [BRACO] },
  {
    grupo: 'costas',
    caminhos: [
      'M58.8 44 C54 46.5 48.5 48 43.5 49 C47 54 50 58 50.5 63 C46.5 61 42.5 60.5 39.8 61.5 C39.4 74 43 88 47.5 97 C50 101.5 55 104 58.8 104.5 Z',
    ],
  },
  { grupo: 'ombros', caminhos: [OMBRO] },
]

export const TOQUE: Record<GrupoMusculo, string> = {
  peito: 'M38 46 H60 V80 H38 Z',
  costas: 'M38 42 H60 V106 H38 Z',
  gluteos: 'M34 106 H60 V146 H34 Z',
  ombros: 'M6 40 H42 V67 H6 Z',
  biceps: 'M0 67 H37 V94 H0 Z',
  triceps: 'M0 67 H37 V94 H0 Z',
  antebraco: 'M0 94 H34 V146 H0 Z',
  abdomen: 'M42 80 H60 V136 H42 Z',
  quadriceps: 'M30 142 H60 V190 H30 Z',
  posterior: 'M30 146 H60 V188 H30 Z',
  panturrilha: 'M26 188 H60 V232 H26 Z',
}
