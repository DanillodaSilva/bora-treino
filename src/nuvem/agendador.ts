export const ESPERAS_APOS_ERRO = [30_000, 120_000, 300_000] as const

export function esperaAposErro(falhas: number): number {
  return ESPERAS_APOS_ERRO[Math.min(falhas, ESPERAS_APOS_ERRO.length - 1)]
}

export interface Agendador {
  agora(): Promise<void>
  alterou(): void
  iniciar(): void
  parar(): void
}

export function criarAgendador(
  executar: () => Promise<{ ok: boolean }>,
  { intervaloMs = 120_000, esperaMs = 10_000 } = {},
): Agendador {
  let espera: ReturnType<typeof setTimeout> | undefined
  let novaTentativa: ReturnType<typeof setTimeout> | undefined
  let intervalo: ReturnType<typeof setInterval> | undefined
  let falhas = 0
  let ativo = false

  const online = () => typeof navigator === 'undefined' || navigator.onLine !== false

  async function rodar() {
    clearTimeout(espera)
    clearTimeout(novaTentativa)
    if (!ativo) return
    const { ok } = await executar()
    if (!ativo) return
    if (ok) falhas = 0
    else novaTentativa = setTimeout(() => void rodar(), esperaAposErro(falhas++))
  }

  const aoVoltarInternet = () => void rodar()

  return {
    agora: rodar,
    alterou() {
      if (!ativo) return
      clearTimeout(espera)
      espera = setTimeout(() => void rodar(), esperaMs)
    },
    iniciar() {
      if (ativo) return
      ativo = true
      intervalo = setInterval(() => {
        if (online()) void rodar()
      }, intervaloMs)
      window.addEventListener('online', aoVoltarInternet)
    },
    parar() {
      ativo = false
      clearTimeout(espera)
      clearTimeout(novaTentativa)
      clearInterval(intervalo)
      window.removeEventListener('online', aoVoltarInternet)
    },
  }
}
