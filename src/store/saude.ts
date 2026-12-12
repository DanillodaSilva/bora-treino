import { create } from 'zustand'
import type { EstadoSaude, PermissaoSaude } from '@/nativo/saude'

interface EstadoConexao {
  estado: EstadoSaude
  permissao: PermissaoSaude
  lendo: boolean
}

export const useSaude = create<EstadoConexao>(() => ({
  estado: 'indisponivel',
  permissao: { peso: false, passos: false },
  lendo: false,
}))
