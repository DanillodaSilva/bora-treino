import {
  CalendarDays,
  ChartLine,
  House,
  UserRound,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect } from 'react'
import { NavLink, useLocation, useNavigate, useNavigationType, useOutlet } from 'react-router-dom'
import { FolhaAtualizacao } from '@/components/atualizacao/FolhaAtualizacao'
import { ComemoracaoMedalhas } from '@/components/motivacao/ComemoracaoMedalhas'
import { useEstadoSync } from '@/db/consultas'
import { useAgora } from '@/lib/useAgora'
import { cn } from '@/lib/utils'
import { pendenteHaMaisDeUmDia } from '@/nuvem/status'
import { useUi } from '@/store/ui'
import { usePedidosRecebidos } from './useAmigos'
import { useAvisoDeAtualizacao, useTemAtualizacao } from './useAtualizacao'
import { DUR_BASE, EASE_SAIDA, mola } from './movimento'

const ABAS: { rota: string; rotulo: string; Icone: LucideIcon }[] = [
  { rota: '/', rotulo: 'Hoje', Icone: House },
  { rota: '/calendario', rotulo: 'Calendário', Icone: CalendarDays },
  { rota: '/progresso', rotulo: 'Progresso', Icone: ChartLine },
  { rota: '/amigos', rotulo: 'Amigos', Icone: UsersRound },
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
  const pedidos = usePedidosRecebidos()
  const temNova = useTemAtualizacao()
  useAvisoDeAtualizacao()
  const navigate = useNavigate()
  const convite = useUi((s) => s.convitePendente)
  useEffect(() => {
    if (!convite) return
    useUi.setState({ convitePendente: null })
    void navigate(`/amigos?convite=${convite}`, { replace: true })
  }, [convite, navigate])
  const fichaPendente = useUi((s) => s.fichaPendente)
  useEffect(() => {
    if (!fichaPendente || convite) return
    useUi.setState({ fichaPendente: null })
    void navigate('/importar/codigo', { state: { codigo: fichaPendente } })
  }, [fichaPendente, convite, navigate])
  const avisos: Record<string, string | false> = {
    '/perfil':
      (temNova && 'versão nova disponível') || (atrasado && 'alterações esperando a nuvem'),
    '/amigos': pedidos > 0 && `${pedidos} ${pedidos === 1 ? 'pedido novo' : 'pedidos novos'}`,
  }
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
      <FolhaAtualizacao />
      <nav
        aria-label="Navegação principal"
        hidden={tecladoAberto}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      >
        <ul className="mx-auto grid h-16 max-w-lg grid-cols-5">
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
                      {avisos[rota] && (
                        <span
                          className={cn(
                            'absolute top-1 right-3.5 size-2 rounded-full ring-2 ring-card',
                            rota === '/amigos' || temNova ? 'bg-primary' : 'bg-aviso',
                          )}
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
                      {avisos[rota] && <span className="sr-only"> ({avisos[rota]})</span>}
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
