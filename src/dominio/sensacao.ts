import type { Sessao } from '@/tipos'

export type Sensacao = NonNullable<Sessao['sensacao']>

export const NOME_SENSACAO: Record<Sensacao, string> = {
  1: 'Péssimo',
  2: 'Pesado',
  3: 'Normal',
  4: 'Bom',
  5: 'Ótimo',
}
