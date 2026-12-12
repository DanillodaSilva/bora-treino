import { RotateCcw } from 'lucide-react'
import {
  animate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  type AnimationPlaybackControls,
} from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useVisivel } from '../useVisivel'
import {
  AntebracoLado,
  BracoLado,
  CabecaLado,
  CanelaLado,
  CoxaLado,
  MaoLado,
  PeLado,
  TroncoLado,
} from './boneco'
import { ApoioLado, Chao, EquipamentoAtras, EquipamentoNaFrente } from './equipamentos'
import { resolverPose, transformacao, type Resolvida } from './esqueleto'
import type { Guia } from './guias'

export const REPETICOES = 3
const IDA = 1.2
const PAUSA = 0.3
const VOLTA = 1.6
const CICLO = IDA + PAUSA + VOLTA
const CONTROLADO = [0.45, 0, 0.55, 1] as const

export function PoseDoGuia({ guia, t, className }: { guia: Guia; t: number; className?: string }) {
  const id = useId()
  const pose = resolverPose(guia.comeco, guia.fim, t)
  const parte = (nome: keyof Resolvida) => ({
    'data-parte': nome,
    transform: transformacao(pose[nome]),
  })
  return (
    <svg viewBox="0 0 240 240" aria-hidden="true" className={className}>
      <Chao />
      <ApoioLado tipo={guia.apoio} />
      <g {...parte('mao')}>
        <EquipamentoAtras tipo={guia.equipamento} />
      </g>
      <g transform="translate(6 -2)">
        <g {...parte('braco')}>
          <BracoLado longe />
        </g>
        <g {...parte('antebraco')}>
          <AntebracoLado longe />
        </g>
        <g {...parte('pe')}>
          <PeLado />
        </g>
        <g {...parte('canela')}>
          <CanelaLado longe />
        </g>
        <g {...parte('coxa')}>
          <CoxaLado longe />
        </g>
      </g>
      <g {...parte('tronco')}>
        <TroncoLado id={`${id}corpo`} />
      </g>
      <g {...parte('cabeca')}>
        <CabecaLado id={`${id}cabeca`} />
      </g>
      <g {...parte('pe')}>
        <PeLado />
      </g>
      <g {...parte('canela')}>
        <CanelaLado />
      </g>
      <g {...parte('coxa')}>
        <CoxaLado />
      </g>
      <g {...parte('braco')}>
        <BracoLado />
      </g>
      <g {...parte('antebraco')}>
        <AntebracoLado />
      </g>
      <g {...parte('mao')}>
        <MaoLado />
        <EquipamentoNaFrente tipo={guia.equipamento} />
      </g>
    </svg>
  )
}

export function CapiTreino({ guia, className }: { guia: Guia; className?: string }) {
  const reduzido = useReducedMotion() ?? false
  if (reduzido) return <DuasPoses guia={guia} className={className} />
  return <Animada key={guia.nome} guia={guia} className={className} />
}

function DuasPoses({ guia, className }: { guia: Guia; className?: string }) {
  return (
    <div
      role="img"
      aria-label={`Capi mostrando ${guia.nome}: começo e fim`}
      className={cn('grid grid-cols-2 gap-2', className)}
    >
      {['Começo', 'Fim'].map((rotulo, t) => (
        <figure key={rotulo} className="flex flex-col items-center gap-1">
          <PoseDoGuia guia={guia} t={t} className="w-full" />
          <figcaption className="text-label text-muted-foreground">{rotulo}</figcaption>
        </figure>
      ))}
    </div>
  )
}

function Animada({ guia, className }: { guia: Guia; className?: string }) {
  const { ref, visivel } = useVisivel<HTMLDivElement>()
  const progresso = useMotionValue(0)
  const controle = useRef<AnimationPlaybackControls | null>(null)
  const [rodada, setRodada] = useState(0)
  const [parada, setParada] = useState(false)

  useMotionValueEvent(progresso, 'change', (t) => {
    const pose = resolverPose(guia.comeco, guia.fim, t)
    for (const el of ref.current?.querySelectorAll<SVGGElement>('[data-parte]') ?? [])
      el.setAttribute('transform', transformacao(pose[el.dataset.parte as keyof Resolvida]))
  })

  useEffect(() => {
    const atual = animate(progresso, [0, 1, 1, 0], {
      duration: CICLO,
      times: [0, IDA / CICLO, (IDA + PAUSA) / CICLO, 1],
      ease: [CONTROLADO, 'linear', CONTROLADO],
      repeat: REPETICOES - 1,
      repeatDelay: PAUSA,
      onComplete: () => setParada(true),
    })
    controle.current = atual
    return () => atual.stop()
  }, [progresso, rodada])

  useEffect(() => {
    if (visivel) controle.current?.play()
    else controle.current?.pause()
  }, [visivel, rodada])

  return (
    <div ref={ref} className={cn('flex flex-col items-center gap-2', className)}>
      <div role="img" aria-label={`Capi mostrando ${guia.nome}`} className="w-full max-w-60">
        <PoseDoGuia guia={guia} t={0} className="w-full" />
      </div>
      <Button
        variant="secondary"
        className={cn('transition-opacity', !parada && 'pointer-events-none opacity-0')}
        tabIndex={parada ? 0 : -1}
        aria-hidden={!parada}
        onClick={() => {
          setParada(false)
          setRodada((n) => n + 1)
        }}
      >
        <RotateCcw aria-hidden /> Ver de novo
      </Button>
    </div>
  )
}
