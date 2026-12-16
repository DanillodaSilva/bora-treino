import type { AtualizacaoPlugin } from './atualizacao'

export const CENARIOS_ATUALIZACAO = ['nova', 'emdia', 'offline', 'permissao', 'erro'] as const
export type CenarioAtualizacao = (typeof CENARIOS_ATUALIZACAO)[number]

export const VERSAO_FALSA = {
  versao: '2.2.0',
  versionCode: 99,
  tamanho: 8_000_000,
  sha256: 'a'.repeat(64),
  minSdk: 26,
  publicadaEm: '2026-12-16T09:00:00.000Z',
  novidades: [
    'O app avisa quando tem versão nova',
    'O popup lembra o exercício que você escolheu',
    'A próxima série já vem com o seu último peso e repetição',
    'Cargas separadas por academia',
  ],
}

const falha = (code: string) => Object.assign(new Error(code), { code })

export function atualizacaoFalsa(cenario: CenarioAtualizacao, versao: string): AtualizacaoPlugin {
  let ouvinte: ((dados: { porcento: number }) => void) | null = null
  let cancelado = false
  return {
    consultar: async () => {
      if (cenario === 'offline') throw falha('sem-internet')
      const instalada = { versao, versionCode: cenario === 'emdia' ? 99 : 17 }
      return { ligada: true, sdk: 34, instalada, publicada: JSON.stringify(VERSAO_FALSA) }
    },
    baixar: async () => {
      cancelado = false
      for (let porcento = 0; porcento <= 43; porcento++) {
        await new Promise((r) => setTimeout(r, 15))
        if (cancelado) throw falha('cancelado')
        ouvinte?.({ porcento })
      }
      if (cenario === 'erro') throw falha('arquivo-invalido')
      while (!cancelado) await new Promise((r) => setTimeout(r, 50))
      throw falha('cancelado')
    },
    cancelar: async () => {
      cancelado = true
    },
    podeInstalar: async () => ({ pode: cenario !== 'permissao' }),
    abrirPermissao: async () => undefined,
    instalar: async () => undefined,
    addListener: async (_evento, nova) => {
      ouvinte = nova
      return { remove: async () => void (ouvinte = null) }
    },
  }
}
