import { Smartphone } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { DUR_BASE, EASE_SAIDA, fadeReduzido } from '@/app/movimento'
import { Button } from '@/components/ui/button'
import { useUi } from '@/store/ui'

const SAIDA = 0.2

export function DicaVolume() {
  const reduzido = useReducedMotion()
  const visivel = useUi((s) => s.rapidoLigado && !s.dicaVolumeVista)
  const dispensar = useUi((s) => s.dispensarDicaVolume)
  return (
    <AnimatePresence initial={false}>
      {visivel && (
        <motion.aside
          aria-label="Dica do registro rápido"
          className="cartao mt-2 flex items-start gap-3 p-3"
          initial={reduzido ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={
            reduzido
              ? { opacity: 0, transition: fadeReduzido }
              : { opacity: 0, y: 8, transition: { duration: SAIDA, ease: EASE_SAIDA } }
          }
          transition={reduzido ? fadeReduzido : { duration: DUR_BASE, ease: EASE_SAIDA }}
        >
          <Smartphone className="mt-0.5 size-5 shrink-0 text-accent-text" aria-hidden />
          <p className="min-w-0 flex-1 text-body">
            Celular no bolso? Acenda a tela e toque em <strong>Feita</strong> no cartão do Bora para
            anotar a série sem desbloquear.
          </p>
          <Button
            variant="ghost"
            className="-my-1.5 shrink-0 px-3 text-accent-text"
            onClick={dispensar}
          >
            Entendi
          </Button>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
