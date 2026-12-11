import { Loader2, WifiOff } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { mola } from '@/app/movimento'

export type VariantePrimeiroAcesso = 'levar' | 'juntar' | 'outraConta' | 'baixando' | 'semInternet'

interface Props {
  variante: VariantePrimeiroAcesso | null
  ocupado?: boolean
  progresso?: number
  aoLevar?: () => void
  aoJuntar?: () => void
  aoUsarSoConta?: () => void
  aoApagarLocais?: () => void
  aoTentarDeNovo?: () => void
  aoSair?: () => void
}

const TITULOS: Record<VariantePrimeiroAcesso, string> = {
  levar: 'Levar seus treinos para esta conta?',
  juntar: 'Esta conta já tem treinos salvos.',
  outraConta: 'Este celular tem dados de outra conta.',
  baixando: 'Trazendo seus treinos…',
  semInternet: 'Conecte à internet para terminar de entrar.',
}

function Progresso({ valor }: { valor: number }) {
  const reduzido = useReducedMotion()
  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-xp-trilho"
      role="progressbar"
      aria-label="Progresso do download"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(valor * 100)}
    >
      <motion.div
        className="h-full w-full origin-left rounded-full bg-primary"
        initial={false}
        animate={{ scaleX: Math.max(0.04, valor) }}
        transition={reduzido ? { duration: 0 } : mola}
      />
    </div>
  )
}

export function FolhaPrimeiroAcesso({
  variante,
  ocupado = false,
  progresso = 0,
  aoLevar,
  aoJuntar,
  aoUsarSoConta,
  aoApagarLocais,
  aoTentarDeNovo,
  aoSair,
}: Props) {
  const ocupando = ocupado ? <Loader2 className="animate-spin" aria-hidden /> : null
  return (
    <Folha
      aberta={variante !== null}
      aoFechar={() => undefined}
      titulo={variante ? TITULOS[variante] : ''}
    >
      <div className="flex flex-col gap-2 pt-3 pb-2">
        {variante === 'levar' && (
          <>
            <Button size="lg" disabled={ocupado} onClick={aoLevar}>
              {ocupando}
              Levar meus treinos
            </Button>
            <Button size="lg" variant="ghost" disabled={ocupado} onClick={aoSair}>
              Cancelar
            </Button>
          </>
        )}
        {variante === 'juntar' && (
          <>
            <Button size="lg" disabled={ocupado} onClick={aoJuntar}>
              {ocupando}
              Juntar os dois
            </Button>
            <Button size="lg" variant="secondary" disabled={ocupado} onClick={aoUsarSoConta}>
              Usar só os da conta
            </Button>
            <Button size="lg" variant="ghost" disabled={ocupado} onClick={aoSair}>
              Cancelar
            </Button>
          </>
        )}
        {variante === 'outraConta' && (
          <>
            <Button size="lg" variant="destructive" disabled={ocupado} onClick={aoApagarLocais}>
              {ocupando}
              Apagar e continuar
            </Button>
            <Button size="lg" variant="ghost" disabled={ocupado} onClick={aoSair}>
              Sair
            </Button>
          </>
        )}
        {variante === 'baixando' && (
          <div className="flex flex-col gap-3 py-4">
            <Progresso valor={progresso} />
            <p className="tabular text-label text-muted-foreground">
              {Math.round(progresso * 100)}%
            </p>
          </div>
        )}
        {variante === 'semInternet' && (
          <>
            <WifiOff className="mb-2 size-10 text-muted-foreground" aria-hidden />
            <Button size="lg" disabled={ocupado} onClick={aoTentarDeNovo}>
              {ocupando}
              Tentar de novo
            </Button>
            <Button size="lg" variant="ghost" disabled={ocupado} onClick={aoSair}>
              Sair
            </Button>
          </>
        )}
      </div>
    </Folha>
  )
}
