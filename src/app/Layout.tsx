import { CalendarDays, ChartLine, House, UserRound, type LucideIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { NavLink, useLocation, useNavigationType, useOutlet } from 'react-router-dom'
import { ComemoracaoMedalhas } from '@/components/motivacao/ComemoracaoMedalhas'
import { useEstadoSync } from '@/db/consultas'
import { useAgora } from '@/lib/useAgora'
import { cn } from '@/lib/utils'
import { pendenteHaMaisDeUmDia } from '@/nuvem/status'
import { useUi } from '@/store/ui'
import { DUR_BASE, EASE_SAIDA, mola } from './movimento'

const ABAS: { rota: string; rotulo: string; Icone: LucideIcon }[] = [
  { rota: '/', rotulo: 'Hoje', Icone: House },
  { rota: '/calendario', rotulo: 'Calendário', Icone: CalendarDays },
  { rota: '/progresso', rotulo: 'Progresso', Icone: ChartLine },
  { rota: '/perfil', rotulo: 'Perfil', Icone: UserRound },
]

export function Layout() {
  const outlet = useOutlet()
  const { pathname } = useLocation()
  const reduzido = useReducedMotion()
  const tecladoAberto = useUi((s) => s.tecladoAberto)
  const sync = useEstadoSync()
  const instante = useAgora(60_000)
  const atrasado = pendenteHaMaisDeUmDia(sync, instante)
  return (
    <>
      <motion.div
        key={pathname}
        initial={reduzido ? { opacity: 0 } : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduzido ? { duration: 0.15 } : { duration: DUR_BASE, ease: EASE_SAIDA }}
      >
        {outlet}
      </motion.div>
      <ComemoracaoMedalhas />
      <nav
        aria-label="Navegação principal"
        hidden={tecladoAberto}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      >
        <ul className="mx-auto grid h-16 max-w-lg grid-cols-4">
          {ABAS.map(({ rota, rotulo, Icone }) => (
            <li key={rota}>
              <NavLink
                to={rota}
                end={rota === '/'}
                replace
                className="flex h-full flex-col items-center justify-center gap-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                {({ isActive }) => (
                  <>
                    <span className="relative grid h-8 w-14 place-items-center">
                      {isActive && (
                        <motion.span
                          layoutId="aba-ativa"
                          className="absolute inset-0 rounded-full bg-primary/14"
                          transition={reduzido ? { duration: 0 } : mola}
                        />
                      )}
                      <Icone
                        className={cn(
                          'relative size-5.5',
                          isActive ? 'text-accent-text' : 'text-muted-foreground',
                        )}
                        strokeWidth={isActive ? 2.4 : 2}
                        aria-hidden
                      />
                      {rota === '/perfil' && atrasado && (
                        <span
                          className="absolute top-1 right-3.5 size-2 rounded-full bg-aviso ring-2 ring-card"
                          aria-hidden
                        />
                      )}
                    </span>
                    <span
                      className={cn(
                        'text-micro',
                        isActive ? 'text-accent-text' : 'text-muted-foreground',
                      )}
                    >
                      {rotulo}
                      {rota === '/perfil' && atrasado && (
                        <span className="sr-only"> (alterações esperando a nuvem)</span>
                      )}
                    </span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}

export function Pilha() {
  const outlet = useOutlet()
  const { pathname } = useLocation()
  const reduzido = useReducedMotion()
  const voltando = useNavigationType() === 'POP'
  return (
    <motion.div
      key={pathname}
      initial={reduzido ? { opacity: 0 } : { opacity: 0, x: voltando ? -24 : 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={reduzido ? { duration: 0.15 } : { duration: DUR_BASE, ease: EASE_SAIDA }}
    >
      {outlet}
    </motion.div>
  )
}
