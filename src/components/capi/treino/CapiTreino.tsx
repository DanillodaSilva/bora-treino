import { Pause, Play, RotateCcw } from 'lucide-react'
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
  CabecaFrente,
  CorpoFrente,
  PernasFrente,
} from './boneco'
import {
  ApoioLado,
  BarraFixaNaFrente,
  BarraLonga,
  Cabo,
  Chao,
  EquipamentoAtras,
  EquipamentoNaFrente,
  PlataformaNoPe,
  RoloNaCanela,
} from './equipamentos'
import { CHAO, transformacao } from './esqueleto'
import { poseDoGuia, type Guia, type GuiaFrente, type GuiaLado } from './guias'

export const REPETICOES = 3
const IDA = 1.2
const PAUSA = 0.3
const VOLTA = 1.6
const RESPIRACAO = 3
const CICLO = IDA + PAUSA + VOLTA
const CONTROLADO = [0.45, 0, 0.55, 1] as const

type Parte = (nome: string) => { 'data-parte': string; transform: string }

export function PoseDoGuia({ guia, t, className }: { guia: Guia; t: number; className?: string }) {
  const id = useId()
  const pose = poseDoGuia(guia, t)
  const parte: Parte = (nome) => ({ 'data-parte': nome, transform: transformacao(pose[nome]) })
  return (
    <svg viewBox="0 0 240 240" aria-hidden="true" className={className}>
      <Chao />
      {guia.vista === 'lado' ? (
        <DeLado guia={guia} parte={parte} id={id} />
      ) : (
        <DeFrente guia={guia} parte={parte} />
      )}
    </svg>
  )
}

function DeLado({ guia, parte, id }: { guia: GuiaLado; parte: Parte; id: string }) {
  return (
    <>
      <ApoioLado tipo={guia.apoio} />
      {guia.polia && (
        <g {...parte('cabo')}>
          <Cabo />
        </g>
      )}
      <g {...parte('mao')}>
        <EquipamentoAtras tipo={guia.equipamento} />
      </g>
      {guia.noCorpo === 'plataforma' && (
        <g {...parte('pe')}>
          <PlataformaNoPe />
        </g>
      )}
      <g transform="translate(6 -2)">
        <g {...parte('braco')}>
          <BracoLado longe />
        </g>
        <g {...parte('antebraco')}>
          <AntebracoLado longe />
        </g>
        {guia.equipamento === 'halteres' && (
          <g {...parte('mao')}>
            <EquipamentoNaFrente tipo="halteres" />
          </g>
        )}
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
        {(guia.noCorpo === 'rolo-frente' || guia.noCorpo === 'rolo-atras') && (
          <RoloNaCanela atras={guia.noCorpo === 'rolo-atras'} />
        )}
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
    </>
  )
}

const LADOS = ['scale(-1 1)', 'scale(1 1)']

function DeFrente({ guia, parte }: { guia: GuiaFrente; parte: Parte }) {
  const { escala = 1, bracos } = guia
  return (
    <g transform={`translate(120 ${CHAO}) scale(${escala}) translate(0 ${-CHAO})`}>
      <ApoioLado tipo={guia.apoio} />
      {guia.polia && (
        <g {...parte('cabo')}>
          <Cabo />
        </g>
      )}
      {guia.pernas !== 'sentada' && (
        <g {...(guia.pernas === 'penduradas' ? parte('corpo') : {})}>
          <PernasFrente tipo={guia.pernas} />
        </g>
      )}
      <g {...parte('corpo')}>
        <CorpoFrente />
      </g>
      {guia.pernas === 'sentada' && <PernasFrente tipo="sentada" />}
      {LADOS.map((lado) => (
        <g key={lado} transform={lado}>
          <g {...parte('braco')}>
            <BracoLado medida={bracos} />
          </g>
          <g {...parte('antebraco')}>
            <AntebracoLado medida={bracos} />
          </g>
        </g>
      ))}
      <g {...parte('corpo')}>
        <CabecaFrente />
      </g>
      {guia.equipamento === 'barra-longa' && (
        <g {...parte('barra')}>
          <BarraLonga />
        </g>
      )}
      {guia.apoio === 'barra-fixa' && <BarraFixaNaFrente />}
      {LADOS.map((lado) => (
        <g key={lado} transform={lado}>
          <g {...parte('mao')}>
            <MaoLado />
            <EquipamentoNaFrente tipo={guia.equipamento} />
          </g>
        </g>
      ))}
    </g>
  )
}

export function CapiTreino({ guia, className }: { guia: Guia; className?: string }) {
  const reduzido = useReducedMotion() ?? false
  if (reduzido && guia.isometria)
    return (
      <div
        role="img"
        aria-label={`Capi mostrando ${guia.nome}`}
        className={cn('flex justify-center', className)}
      >
        <PoseDoGuia guia={guia} t={0} className="w-full max-w-60" />
      </div>
    )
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
  const [pausada, setPausada] = useState(false)

  useMotionValueEvent(progresso, 'change', (t) => {
    const pose = poseDoGuia(guia, t)
    for (const el of ref.current?.querySelectorAll<SVGGElement>('[data-parte]') ?? [])
      el.setAttribute('transform', transformacao(pose[el.dataset.parte ?? '']))
  })

  useEffect(() => {
    const onComplete = () => setParada(true)
    const atual = guia.isometria
      ? animate(progresso, [0, 1, 0], {
          duration: RESPIRACAO,
          ease: 'easeInOut',
          repeat: 1,
          onComplete,
        })
      : animate(progresso, [0, 1, 1, 0], {
          duration: CICLO,
          times: [0, IDA / CICLO, (IDA + PAUSA) / CICLO, 1],
          ease: [CONTROLADO, 'linear', CONTROLADO],
          repeat: REPETICOES - 1,
          repeatDelay: PAUSA,
          onComplete,
        })
    controle.current = atual
    return () => atual.stop()
  }, [progresso, rodada, guia.isometria])

  useEffect(() => {
    if (visivel && !pausada) controle.current?.play()
    else controle.current?.pause()
  }, [visivel, pausada, rodada])

  return (
    <div ref={ref} className={cn('flex flex-col items-center gap-2', className)}>
      <div role="img" aria-label={`Capi mostrando ${guia.nome}`} className="w-full max-w-60">
        <PoseDoGuia guia={guia} t={0} className="w-full" />
      </div>
      <Button
        variant="secondary"
        onClick={() => {
          if (!parada) return setPausada(!pausada)
          setParada(false)
          setRodada((n) => n + 1)
        }}
      >
        {parada ? (
          <RotateCcw aria-hidden />
        ) : pausada ? (
          <Play aria-hidden />
        ) : (
          <Pause aria-hidden />
        )}
        {parada ? 'Ver de novo' : pausada ? 'Continuar' : 'Pausar'}
      </Button>
    </div>
  )
}
