import { Angry, Frown, Laugh, Meh, Smile, type LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { mola } from '@/app/movimento'
import { NOME_SENSACAO, type Sensacao } from '@/dominio/sensacao'
import { cn } from '@/lib/utils'

const SENSACOES: { valor: Sensacao; Icone: LucideIcon }[] = [
  { valor: 1, Icone: Angry },
  { valor: 2, Icone: Frown },
  { valor: 3, Icone: Meh },
  { valor: 4, Icone: Smile },
  { valor: 5, Icone: Laugh },
]

interface Props {
  valor: Sensacao | null
  tituloId: string
  aoMudar: (valor: Sensacao | null) => void
}

export function SeletorSensacao({ valor: escolhida, tituloId, aoMudar }: Props) {
  return (
    <div className="grid grid-cols-5 gap-1" role="radiogroup" aria-labelledby={tituloId}>
      {SENSACOES.map(({ valor, Icone }) => {
        const ativo = escolhida === valor
        return (
          <motion.button
            key={valor}
            type="button"
            role="radio"
            aria-checked={ativo}
            aria-label={NOME_SENSACAO[valor]}
            whileTap={{ scale: 0.92 }}
            transition={mola}
            onClick={() => aoMudar(ativo ? null : valor)}
            className={cn(
              'flex min-h-16 flex-col items-center justify-center gap-1 rounded-campo text-micro transition-colors',
              ativo ? 'bg-primary/14 text-accent-text' : 'text-muted-foreground',
            )}
          >
            <Icone className="size-7" strokeWidth={ativo ? 2.25 : 1.75} aria-hidden />
            {NOME_SENSACAO[valor]}
          </motion.button>
        )
      })}
    </div>
  )
}
