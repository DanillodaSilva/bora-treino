import { Check, Coins, Gift, Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import { Capi } from '@/components/capi/Capi'
import { Cena } from '@/components/capi/cenarios'
import { type ItemLoja, type ItensEquipados, NOMES_ENCAIXE } from '@/dominio/loja'
import { cn } from '@/lib/utils'

export interface EstadoItem {
  texto: string
  icone?: 'uso' | 'preso' | 'moeda' | 'presente'
}

const ICONES: Record<NonNullable<EstadoItem['icone']>, ReactNode> = {
  uso: <Check className="size-3.5 text-sucesso" aria-hidden />,
  preso: <Lock className="size-3 shrink-0" aria-hidden />,
  moeda: <Coins className="size-3.5 text-recorde" aria-hidden />,
  presente: <Gift className="size-3.5 text-recorde" aria-hidden />,
}

interface Props {
  item: ItemLoja
  estado: EstadoItem
  estagio: number
  roupa?: ItensEquipados
  marcado?: boolean
  silhueta?: boolean
  aoTocar: () => void
}

export function CartaoItem({ item, estado, estagio, roupa, marcado, silhueta, aoTocar }: Props) {
  const cenario = item.encaixe === 'cenario'
  return (
    <button
      type="button"
      aria-pressed={cenario ? undefined : marcado}
      aria-haspopup={cenario ? 'dialog' : undefined}
      aria-label={`${item.nome}, ${NOMES_ENCAIXE[item.encaixe].toLowerCase()}, ${estado.texto}`}
      onClick={aoTocar}
      className={cn(
        'cartao flex h-full w-full flex-col items-center gap-0.5 px-2 pt-1 pb-3 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring',
        marcado && 'ring-2 ring-primary',
      )}
    >
      {cenario ? (
        <Cena
          id={item.id}
          className="-mx-2 -mt-1 mb-1.5 h-28 w-[calc(100%+16px)] self-center rounded-t-card"
        >
          <Capi estagio={estagio} humor="feliz" tamanho={94} itens={roupa} className="relative" />
        </Cena>
      ) : (
        <Capi
          estagio={estagio}
          humor="feliz"
          tamanho={88}
          itens={{ [item.encaixe]: item.id }}
          silhueta={silhueta}
        />
      )}
      <span className="text-label font-semibold">{item.nome}</span>
      <span className="tabular flex items-center gap-1 text-micro text-muted-foreground">
        {estado.icone && ICONES[estado.icone]}
        {estado.texto}
      </span>
    </button>
  )
}
