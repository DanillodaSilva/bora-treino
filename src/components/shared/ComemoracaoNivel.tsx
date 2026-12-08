import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useEffect } from 'react'
import { DUR_BASE, molaSuave } from '@/app/movimento'
import { Capi } from '@/components/capi/Capi'
import { Button } from '@/components/ui/button'
import { NOMES_ESTAGIO } from '@/dominio/mascote'
import type { ItensEquipados } from '@/tipos'
import { vibrar } from '@/nativo/vibrar'

interface Props {
  aberta: boolean
  de: number
  para: number
  nome: string
  itens?: ItensEquipados
  aoFechar: () => void
}

const RAIOS = Array.from({ length: 12 }, (_, i) => i * 30)

export function ComemoracaoNivel({ aberta, de, para, nome, itens, aoFechar }: Props) {
  const reduzido = useReducedMotion()
  useEffect(() => {
    if (aberta) vibrar.sucesso()
  }, [aberta])
  return (
    <DialogPrimitive.Root open={aberta} onOpenChange={(v) => !v && aoFechar()}>
      <AnimatePresence>
        {aberta && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: DUR_BASE }}
              />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content
              asChild
              forceMount
              aria-describedby={undefined}
              onEscapeKeyDown={aoFechar}
            >
              <motion.div
                className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 px-6 text-center text-white outline-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: DUR_BASE }}
              >
                <div className="relative grid size-72 place-items-center">
                  {!reduzido && (
                    <motion.svg
                      viewBox="-100 -100 200 200"
                      className="absolute inset-0 size-full text-capi-ouro"
                      aria-hidden
                      initial={{ rotate: 0, opacity: 0 }}
                      animate={{ rotate: 360, opacity: 0.22 }}
                      transition={{
                        rotate: { duration: 8, ease: 'linear' },
                        opacity: { duration: 0.6 },
                      }}
                    >
                      {RAIOS.map((a) => (
                        <path
                          key={a}
                          d="M0 0 L-9 -100 L9 -100 Z"
                          fill="currentColor"
                          transform={`rotate(${a})`}
                        />
                      ))}
                    </motion.svg>
                  )}
                  <motion.div
                    className="absolute"
                    initial={{ scale: 1, opacity: 1 }}
                    animate={{ scale: reduzido ? 1 : 0.4, opacity: 0 }}
                    transition={reduzido ? { duration: 0.15 } : { ...molaSuave, delay: 0.3 }}
                  >
                    <Capi
                      estagio={de}
                      humor="comemorando"
                      tamanho={240}
                      nome={nome}
                      itens={itens}
                    />
                  </motion.div>
                  <motion.div
                    className="absolute"
                    initial={{ scale: reduzido ? 1 : 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={
                      reduzido ? { duration: 0.15, delay: 0.2 } : { ...molaSuave, delay: 0.7 }
                    }
                  >
                    <Capi
                      estagio={para}
                      humor="comemorando"
                      tamanho={240}
                      nome={nome}
                      itens={itens}
                    />
                  </motion.div>
                </div>
                <motion.div
                  className="flex flex-col gap-1"
                  initial={{ opacity: 0, y: reduzido ? 0 : 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...molaSuave, delay: reduzido ? 0.2 : 1.1 }}
                >
                  <p className="text-label text-capi-ouro">Subiu de nível!</p>
                  <DialogPrimitive.Title className="text-display">
                    Nível {para} — {NOMES_ESTAGIO[para]}!
                  </DialogPrimitive.Title>
                </motion.div>
                <motion.div
                  className="w-full max-w-xs"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: reduzido ? 0.3 : 1.4, duration: DUR_BASE }}
                >
                  <Button size="lg" className="w-full" onClick={aoFechar}>
                    Continuar
                  </Button>
                </motion.div>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  )
}
