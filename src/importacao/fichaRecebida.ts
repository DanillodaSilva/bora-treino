import type { FichaCompartilhada } from '@/dominio/fichaCompartilhada'
import type { Leitura } from './tipos'

export function leituraDaFicha(ficha: FichaCompartilhada): Leitura {
  return {
    origem: 'amigo',
    naoReconhecidas: [],
    avisos: [],
    fonte: {
      nome: ficha.nome,
      treinos: ficha.treinos.map((t) => ({
        nome: t.nome,
        dias: t.dias,
        exercicios: t.exercicios.map(({ conjunto, ...e }, i) => ({
          ...e,
          cargaKg: null,
          juntaComAnterior: conjunto !== null && conjunto === t.exercicios[i - 1]?.conjunto,
        })),
      })),
    },
  }
}
