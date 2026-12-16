import { MotionConfig } from 'motion/react'
import { useEffect, type ReactNode } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { pedirPersistencia } from '@/db/banco'
import { converterFichasUmaVez } from '@/db/converterFichas'
import { aplicarBarraStatus } from '@/nativo/barraStatus'
import { useTecladoNativo } from '@/nativo/teclado'
import { iniciarConta } from '@/nuvem/conta'
import { useMotorNuvem } from '@/nuvem/motor'
import { useUi } from '@/store/ui'
import { usePublicarCartao } from './useAmigos'
import { useLinksBora } from './linksBora'
import { useBuscaDeAtualizacao } from './useAtualizacao'
import { useFotosAoAbrir } from './useFotos'
import { useDescansoNativo } from './useDescansoNativo'
import { useAvisosMotivacao } from './useAvisosMotivacao'
import { useLembretes } from './useLembretes'
import { useMissoesDesde } from './useMissoes'
import { useLeituraSaude } from './useSaude'
import { useWidget } from './useWidget'
import { useRegistroRapido } from './useRegistroRapido'

const TOPO_AVISO = {
  top: 'calc(max(env(safe-area-inset-top, 0px), var(--safe-area-inset-top, 0px)) + 12px)',
}

function useTemaAplicado() {
  const tema = useUi((s) => s.tema)
  useEffect(() => {
    const midia = window.matchMedia('(prefers-color-scheme: dark)')
    const aplicar = () => {
      const escuro = tema === 'escuro' || (tema === 'sistema' && midia.matches)
      document.documentElement.classList.toggle('dark', escuro)
      aplicarBarraStatus(escuro)
    }
    aplicar()
    midia.addEventListener('change', aplicar)
    return () => midia.removeEventListener('change', aplicar)
  }, [tema])
}

export function Providers({ children }: { children: ReactNode }) {
  useTemaAplicado()
  useTecladoNativo()
  useRegistroRapido()
  useDescansoNativo()
  useLinksBora()
  useWidget()
  useLembretes()
  useMotorNuvem()
  useMissoesDesde()
  useAvisosMotivacao()
  useLeituraSaude()
  useBuscaDeAtualizacao()
  usePublicarCartao()
  useFotosAoAbrir()
  useEffect(() => {
    iniciarConta()
    void pedirPersistencia()
    void converterFichasUmaVez()
  }, [])
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster position="top-center" offset={TOPO_AVISO} mobileOffset={TOPO_AVISO} />
    </MotionConfig>
  )
}
