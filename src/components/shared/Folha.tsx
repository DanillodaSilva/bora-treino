import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
  type PanInfo,
} from 'motion/react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import type { ReactNode } from 'react'
import { DUR_RAPIDA, molaSuave } from '@/app/movimento'
import { cn } from '@/lib/utils'

interface Props {
  aberta: boolean
  aoFechar: () => void
  titulo: string
  descricao?: string
  children: ReactNode
  className?: string
}

export function Folha({ aberta, aoFechar, titulo, descricao, children, className }: Props) {
  const controles = useDragControls()
  const reduzido = useReducedMotion()

  function aoSoltar(_: unknown, info: PanInfo, altura: number) {
    if (info.offset.y > altura * 0.3 || info.velocity.y > 500) aoFechar()
  }

  return (
    <DialogPrimitive.Root open={aberta} onOpenChange={(v) => !v && aoFechar()}>
      <AnimatePresence>
        {aberta && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-40 bg-black/40"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: DUR_RAPIDA }}
              />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content
              asChild
              forceMount
              aria-describedby={undefined}
              onOpenAutoFocus={(e) => {
                e.preventDefault()
                ;(e.currentTarget as HTMLElement | null)?.focus()
              }}
            >
              <motion.div
                className={cn(
                  'fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-card bg-card pb-[max(16px,env(safe-area-inset-bottom))] outline-none',
                  className,
                )}
                initial={reduzido ? { opacity: 0 } : { y: '100%' }}
                animate={reduzido ? { opacity: 1 } : { y: 0 }}
                exit={reduzido ? { opacity: 0 } : { y: '100%' }}
                transition={reduzido ? { duration: DUR_RAPIDA } : molaSuave}
                drag={reduzido ? false : 'y'}
                dragListener={false}
                dragControls={controles}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 1 }}
                onDragEnd={(e, info) =>
                  aoSoltar(
                    e,
                    info,
                    (e.target as HTMLElement).closest('[role=dialog]')?.clientHeight ?? 400,
                  )
                }
              >
                <div
                  className="flex shrink-0 cursor-grab touch-none flex-col items-center px-4 pt-2 pb-1"
                  onPointerDown={(e) => controles.start(e)}
                >
                  <span className="h-1 w-9 rounded-full bg-border" aria-hidden />
                  <DialogPrimitive.Title className="mt-3 self-start text-heading">
                    {titulo}
                  </DialogPrimitive.Title>
                  {descricao && (
                    <DialogPrimitive.Description className="self-start text-body text-muted-foreground">
                      {descricao}
                    </DialogPrimitive.Description>
                  )}
                </div>
                <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pt-2">
                  {children}
                </div>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  )
}
