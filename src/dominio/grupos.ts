import type { Grupo } from '@/tipos'
import { normalizarNome } from './formatos'

const REGRAS: [Grupo, (chave: string) => boolean][] = [
  ['peito', (c) => /supino|crucifixo(?! inverso)|crossover|peck|flexao/.test(c)],
  [
    'costas',
    (c) => /remada|puxada|pulldown|barra fixa|serrote|levantamento terra|super.?homem/.test(c),
  ],
  [
    'ombros',
    (c) => /desenvolvimento|elevacao lateral|elevacao frontal|crucifixo inverso|face pull/.test(c),
  ],
  ['biceps', (c) => c.includes('rosca') && !c.includes('punho')],
  ['triceps', (c) => /triceps|frances|testa|mergulho/.test(c)],
  ['antebraco', (c) => /punho|antebraco/.test(c)],
  ['quadriceps', (c) => /agachamento|leg press|extensora|hack|afundo|bulgaro|cadeirinha/.test(c)],
  ['posterior', (c) => /flexora|stiff/.test(c)],
  ['gluteos', (c) => /pelvica|gluteo|abdutora|coice/.test(c)],
  ['panturrilha', (c) => /panturrilha|gemeos/.test(c)],
  ['abdomen', (c) => /abdominal|prancha|infra|obliquo/.test(c)],
  ['cardio', (c) => /esteira|bike|bicicleta|eliptico|escada|corrida/.test(c)],
]

export function grupoAutomatico(nome: string): Grupo {
  const chave = normalizarNome(nome)
  for (const [grupo, bate] of REGRAS) if (bate(chave)) return grupo
  return 'outro'
}

export const NOMES_GRUPO: Record<Grupo, string> = {
  peito: 'Peito',
  costas: 'Costas',
  ombros: 'Ombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  antebraco: 'Antebraço',
  quadriceps: 'Quadríceps',
  posterior: 'Posterior',
  gluteos: 'Glúteos',
  panturrilha: 'Panturrilha',
  abdomen: 'Abdômen',
  cardio: 'Cardio',
  outro: 'Outro',
}

export const GRUPOS = Object.keys(NOMES_GRUPO) as Grupo[]
