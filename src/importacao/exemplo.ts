import type { ExercicioFonte, FichaFonte } from './tipos'

const ex = (
  nome: string,
  series: number,
  repsMin: number,
  repsMax: number,
  descansoSeg: number,
  cargaKg: number,
): ExercicioFonte => ({ nome, series, repsMin, repsMax, descansoSeg, cargaKg })

export const FICHA_EXEMPLO: FichaFonte = {
  nome: 'Ficha de exemplo',
  treinos: [
    {
      letra: 'A',
      nome: 'Peito, ombros e tríceps',
      dias: [1, 4],
      exercicios: [
        ex('Supino reto com barra', 4, 8, 10, 90, 40),
        ex('Supino inclinado com halteres', 3, 10, 12, 90, 16),
        ex('Desenvolvimento com halteres', 3, 10, 12, 90, 12),
        ex('Elevação lateral', 3, 12, 15, 60, 6),
        ex('Tríceps na corda', 3, 12, 12, 60, 20),
      ],
    },
    {
      letra: 'B',
      nome: 'Costas e bíceps',
      dias: [2, 5],
      exercicios: [
        ex('Puxada frontal', 4, 8, 10, 90, 45),
        ex('Remada baixa', 3, 10, 12, 90, 40),
        ex('Remada unilateral com halter', 3, 10, 10, 60, 18),
        ex('Rosca direta com barra', 3, 10, 12, 60, 20),
        ex('Rosca martelo', 3, 12, 12, 60, 10),
      ],
    },
    {
      letra: 'C',
      nome: 'Pernas',
      dias: [3, 6],
      exercicios: [
        ex('Agachamento livre', 4, 8, 10, 120, 40),
        ex('Leg press 45°', 4, 10, 12, 90, 120),
        ex('Cadeira extensora', 3, 12, 15, 60, 35),
        ex('Mesa flexora', 3, 12, 12, 60, 30),
        ex('Panturrilha em pé', 4, 15, 15, 45, 40),
      ],
    },
  ],
}
