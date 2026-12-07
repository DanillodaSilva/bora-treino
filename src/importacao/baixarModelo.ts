import { salvarECompartilhar } from '@/nativo/arquivos'
import { FICHA_EXEMPLO } from './exemplo'

export type TipoModelo = 'branco' | 'exemplo'

export const NOMES_MODELO: Record<TipoModelo, string> = {
  branco: 'bora-modelo-ficha.pdf',
  exemplo: 'bora-exemplo-ficha.pdf',
}

export async function baixarModelo(tipo: TipoModelo) {
  const { gerarModelo } = await import('./modeloPdf')
  const bytes = await gerarModelo(tipo === 'exemplo' ? FICHA_EXEMPLO : undefined)
  return salvarECompartilhar(
    NOMES_MODELO[tipo],
    bytes,
    'application/pdf',
    'Modelo de ficha do Bora',
  )
}
