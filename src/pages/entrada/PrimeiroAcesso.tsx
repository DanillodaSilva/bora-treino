import { useSearchParams } from 'react-router-dom'
import { CapiDaConta, TelaEntrada } from './componentes'
import { FolhaPrimeiroAcesso, type VariantePrimeiroAcesso } from './FolhaPrimeiroAcesso'

const PREVIAS: VariantePrimeiroAcesso[] = [
  'levar',
  'juntar',
  'outraConta',
  'baixando',
  'semInternet',
]

export default function PrimeiroAcesso() {
  const [busca] = useSearchParams()
  const previa = import.meta.env.DEV ? busca.get('previa') : null
  const variante = PREVIAS.find((v) => v === previa) ?? 'baixando'
  return (
    <TelaEntrada>
      <div className="flex flex-1 flex-col items-center justify-center pb-48">
        <CapiDaConta tamanho={160} />
      </div>
      <FolhaPrimeiroAcesso variante={variante} progresso={variante === 'baixando' ? 0.42 : 0} />
    </TelaEntrada>
  )
}
