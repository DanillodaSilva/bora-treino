export interface ConfigEstagio {
  escalaGeral: number
  escalaBraco: number
  ombro: number
  postura: number
  halter: boolean
  faixa: boolean
  linhas: boolean
  munhequeiras: boolean
  regata: boolean
  gomos: boolean
  cinto: boolean
  tenis: boolean
  medalha: boolean
  aura: boolean
}

export const TOTAL_ESTAGIOS = 10

export function configDoEstagio(estagio: number): ConfigEstagio {
  const e = Math.max(0, Math.min(TOTAL_ESTAGIOS - 1, Math.round(estagio)))
  return {
    escalaGeral: 0.84 + Math.min(e, 4) * 0.04,
    escalaBraco: 1 + (0.6 * e) / 9,
    ombro: (e >= 3 ? 4 : 0) + (e >= 7 ? 5 : 0),
    postura: e >= 3 ? Math.min(e, 9) * 0.7 : 0,
    halter: e >= 1,
    faixa: e >= 2,
    linhas: e >= 4,
    munhequeiras: e >= 4,
    regata: e >= 5,
    gomos: e >= 5,
    cinto: e >= 6,
    tenis: e >= 7,
    medalha: e >= 8,
    aura: e >= 9,
  }
}
