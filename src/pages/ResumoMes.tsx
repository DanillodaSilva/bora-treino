import { Pause, Play, X } from 'lucide-react'
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
  type PanInfo,
} from 'motion/react'
import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { molaSuave } from '@/app/movimento'
import { useResumoMes } from '@/app/useResumoMes'
import { cartoesDo } from '@/components/resumo/Cartoes'
import { Button } from '@/components/ui/button'
import { nomeMes } from '@/dominio/datas'
import { metaDeSeries } from '@/dominio/musculos'
import { barraStatusLaranja } from '@/nativo/barraStatus'
import { leitorDeTelaLigado } from '@/nativo/tela'
import { compartilharResumo } from '@/resumo/imagem'

const SEGUNDOS = 6
const TOQUE_MS = 250
const DISTANCIA_FECHAR = 140
const VELOCIDADE_FECHAR = 500

export default function ResumoMes() {
  const { mes = '' } = useParams()
  const dados = useResumoMes(mes)
  const navigate = useNavigate()
  const fechar = useCallback(
    () => (history.length > 1 ? navigate(-1) : navigate('/progresso', { replace: true })),
    [navigate],
  )
  useEffect(() => barraStatusLaranja(), [])

  if (dados === undefined) return <main className="min-h-dvh bg-primary" aria-busy="true" />
  if (dados === null) return <Navigate to="/progresso" replace />
  return <Stories key={mes} dados={dados} aoFechar={fechar} />
}

function Stories({
  dados: { resumo, perfil, itens },
  aoFechar,
}: {
  dados: NonNullable<ReturnType<typeof useResumoMes>>
  aoFechar: () => void
}) {
  const cartoes = cartoesDo(resumo)
  const ultimo = cartoes.length - 1
  const [indice, setIndice] = useState(0)
  const [pausado, setPausado] = useState(false)
  const [compartilhando, setCompartilhando] = useState(false)
  const segurando = useRef(false)
  const toque = useRef<{ em: number; x: number } | null>(null)
  const controle = useRef<AnimationPlaybackControls | null>(null)
  const palco = useRef<HTMLDivElement>(null)
  const progresso = useMotionValue(0)
  const y = useMotionValue(0)
  const raio = useTransform(y, [0, 80], [0, 28])
  const reduzido = useReducedMotion()
  const cartao = cartoes[indice]

  const ir = useCallback(
    (passo: number) => setIndice((i) => Math.min(ultimo, Math.max(0, i + passo))),
    [ultimo],
  )

  useEffect(() => {
    progresso.set(0)
    const c = animate(progresso, 1, {
      duration: SEGUNDOS,
      ease: 'linear',
      onComplete: () => ir(1),
    })
    controle.current = c
    return () => c.stop()
  }, [indice, progresso, ir])

  const ajustar = useCallback(() => {
    if (pausado || segurando.current || document.hidden) controle.current?.pause()
    else controle.current?.play()
  }, [pausado])

  useEffect(() => {
    ajustar()
    document.addEventListener('visibilitychange', ajustar)
    return () => document.removeEventListener('visibilitychange', ajustar)
  }, [ajustar, indice])

  useEffect(() => {
    palco.current?.focus({ preventScroll: true })
    void leitorDeTelaLigado().then((ligado) => ligado && setPausado(true))
  }, [])

  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if (e.key === 'Escape') return aoFechar()
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      setPausado(true)
      ir(e.key === 'ArrowRight' ? 1 : -1)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [aoFechar, ir])

  async function compartilhar() {
    if (compartilhando) return
    setCompartilhando(true)
    try {
      const fim = await compartilharResumo(resumo, { nome: perfil.nomeMascote, itens })
      if (fim === 'baixado') toast.success('Imagem salva nos downloads')
    } catch {
      toast.error('Não deu para gerar a imagem. Tente de novo.')
    } finally {
      setCompartilhando(false)
    }
  }

  function segurar(e: PointerEvent) {
    if ((e.target as Element).closest('button')) return
    toque.current = { em: e.timeStamp, x: e.clientX }
    segurando.current = true
    ajustar()
  }

  function soltar(e: PointerEvent<HTMLElement>) {
    const inicio = toque.current
    toque.current = null
    if (!segurando.current) return
    segurando.current = false
    ajustar()
    if (!inicio || e.type !== 'pointerup' || e.timeStamp - inicio.em > TOQUE_MS) return
    const area = e.currentTarget.getBoundingClientRect()
    ir(e.clientX >= area.x + area.width / 2 ? 1 : -1)
  }

  function aoSoltarArrasto(_: unknown, info: PanInfo) {
    segurando.current = false
    if (info.offset.y > DISTANCIA_FECHAR || info.velocity.y > VELOCIDADE_FECHAR) {
      if (reduzido) return aoFechar()
      animate(y, window.innerHeight, {
        ...molaSuave,
        velocity: info.velocity.y,
        onComplete: aoFechar,
      })
      return
    }
    animate(y, 0, { ...molaSuave, velocity: info.velocity.y })
    ajustar()
  }

  return (
    <main className="fixed inset-0 z-40 bg-background">
      <motion.div
        ref={palco}
        tabIndex={-1}
        drag="y"
        dragDirectionLock
        dragConstraints={{ top: 0 }}
        dragElastic={{ top: 0.08 }}
        dragMomentum={false}
        style={{ y, borderRadius: raio }}
        onPointerDown={segurar}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onDragStart={() => {
          toque.current = null
        }}
        onDragEnd={aoSoltarArrasto}
        onContextMenu={(e) => e.preventDefault()}
        onFocus={(e) => {
          if (e.target !== palco.current && e.target.matches(':focus-visible')) setPausado(true)
        }}
        className="mx-auto flex h-full max-w-lg touch-none flex-col overflow-hidden bg-primary px-5 [--ring:var(--primary-foreground)] pt-[max(12px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] text-primary-foreground outline-none select-none"
      >
        <div className="flex gap-1.5" aria-hidden>
          {cartoes.map((c, i) => (
            <Barra key={c.id} estado={i === indice ? progresso : i < indice ? 1 : 0} />
          ))}
        </div>
        <header className="-mr-3 flex items-center justify-end">
          <h1 className="sr-only opacity-0">Resumo de {nomeMes(resumo.inicio)}</h1>
          <span className="sr-only opacity-0" aria-live="polite">
            {cartao.titulo}, cartão {indice + 1} de {cartoes.length}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="text-primary-foreground"
            aria-label={pausado ? 'Continuar' : 'Pausar'}
            onClick={() => setPausado((p) => !p)}
          >
            {pausado ? <Play aria-hidden /> : <Pause aria-hidden />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-primary-foreground"
            aria-label="Fechar resumo"
            onClick={aoFechar}
          >
            <X aria-hidden />
          </Button>
        </header>
        <section
          key={cartao.id}
          aria-label={cartao.titulo}
          className="flex min-h-0 flex-1 flex-col"
        >
          {cartao.conteudo({
            resumo,
            capi: { nome: perfil.nomeMascote, itens },
            meta: metaDeSeries(perfil),
            compartilhando,
            aoCompartilhar: () => void compartilhar(),
            aoFechar,
          })}
        </section>
        <nav className="sr-only opacity-0" aria-label="Cartões do resumo">
          <button type="button" disabled={indice === 0} onClick={() => ir(-1)}>
            Cartão anterior
          </button>
          <button type="button" disabled={indice === ultimo} onClick={() => ir(1)}>
            Próximo cartão
          </button>
        </nav>
      </motion.div>
    </main>
  )
}

function Barra({ estado }: { estado: number | MotionValue<number> }) {
  return (
    <span className="h-1 flex-1 overflow-hidden rounded-full bg-primary-foreground/25">
      <motion.span
        className="block h-full origin-left rounded-full bg-primary-foreground"
        style={{ scaleX: estado }}
      />
    </span>
  )
}
