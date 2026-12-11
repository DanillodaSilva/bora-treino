import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { mola, molaSuave } from '@/app/movimento'
import { Explosao } from '@/components/shared/Explosao'
import { NOMES_ESTAGIO } from '@/dominio/mascote'
import type { ItensEquipados } from '@/dominio/loja'
import type { Humor } from '@/tipos'
import { configDoEstagio } from './estagios'
import {
  ItemAlcas,
  ItemCabeca,
  ItemCorpo,
  ItemCostas,
  ItemPescoco,
  ItemRosto,
  MANGAS,
} from './itens'
import {
  Aura,
  AuraEmbalada,
  Boca,
  Braco,
  Brilho,
  Cabeca,
  Coracao,
  Corpo,
  Gota,
  Olhos,
  Orelha,
  Sobrancelhas,
  Pernas,
} from './partes'

const NOMES_HUMOR: Record<Humor, string> = {
  feliz: 'feliz',
  orgulhosa: 'orgulhosa',
  descanso: 'descansando',
  saudade: 'com saudade',
  dormindo: 'dormindo',
  comemorando: 'comemorando',
  recorde: 'comemorando um recorde',
  voltou: 'feliz com a sua volta',
  embalada: 'embalada',
}

const ANGULOS: Record<'repouso' | 'flexao' | 'alto', number> = {
  repouso: 18,
  flexao: 90,
  alto: 165,
}

const REPETICOES = 3

const ACENO = {
  rotate: [150, 125, 150, 125, 150, 125, 150, ANGULOS.repouso],
  times: [0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.75, 1],
}

const SONO = {
  y: [0, -5, -10, 0, -5, -10, 0, -5],
  opacity: [0, 1, 0, 0, 1, 0, 0, 1],
  times: [0, 0.2, 0.4, 0.4, 0.6, 0.8, 0.8, 1],
}

export interface CapiProps {
  estagio: number
  humor: Humor
  tamanho?: number
  nome?: string
  interativa?: boolean
  silhueta?: boolean
  onToque?: () => void
  onSegurar?: () => void
  acenando?: boolean
  atencao?: number
  itens?: ItensEquipados
  className?: string
  estreia?: boolean
}

function useVisivel<T extends Element>() {
  const ref = useRef<T>(null)
  const [visivel, setVisivel] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const obs = new IntersectionObserver(([e]) => setVisivel(e.isIntersecting))
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return { ref, visivel }
}

function usePiscar(ativo: boolean) {
  const [piscando, setPiscando] = useState(false)
  useEffect(() => {
    if (!ativo) return
    let t1: ReturnType<typeof setTimeout>
    let t2: ReturnType<typeof setTimeout>
    const agendar = () => {
      t1 = setTimeout(
        () => {
          setPiscando(true)
          t2 = setTimeout(() => {
            setPiscando(false)
            agendar()
          }, 140)
        },
        3000 + Math.random() * 3000,
      )
    }
    agendar()
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [ativo])
  return piscando
}

export function Capi({
  estagio,
  humor,
  tamanho = 160,
  nome = 'Capi',
  interativa = false,
  silhueta = false,
  onToque,
  onSegurar,
  acenando = false,
  atencao = 0,
  itens = {},
  className,
  estreia = false,
}: CapiProps) {
  const cfg = configDoEstagio(estagio)
  const reduzido = useReducedMotion() ?? false
  const { ref, visivel } = useVisivel<HTMLDivElement>()
  const piscando = usePiscar(visivel && humor !== 'dormindo' && !silhueta)
  const [flexionando, setFlexionando] = useState(false)
  const [coracoes, setCoracoes] = useState(0)
  const [piscadaExtra, setPiscadaExtra] = useState(false)
  const [abrindo, setAbrindo] = useState(() => estreia && humor === 'voltou' && !reduzido)
  const segurar = useRef<{ timer: ReturnType<typeof setTimeout> | null; disparou: boolean }>({
    timer: null,
    disparou: false,
  })

  useEffect(() => {
    if (!flexionando) return
    const t = setTimeout(() => setFlexionando(false), 400)
    return () => clearTimeout(t)
  }, [flexionando])

  useEffect(() => {
    if (!atencao) return
    const t1 = setTimeout(() => setPiscadaExtra(true), 0)
    const t2 = setTimeout(() => setPiscadaExtra(false), 160)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [atencao])

  useEffect(() => {
    if (!abrindo) return
    const t = setTimeout(() => setAbrindo(false), 500)
    return () => clearTimeout(t)
  }, [abrindo])

  useEffect(() => {
    if (!coracoes) return
    const t = setTimeout(() => setCoracoes(0), 1000)
    return () => clearTimeout(t)
  }, [coracoes])

  const pose =
    humor === 'comemorando' || humor === 'recorde'
      ? 'alto'
      : humor === 'orgulhosa' || flexionando
        ? 'flexao'
        : 'repouso'
  const angulo = ANGULOS[pose]
  const flexionado = pose === 'flexao'
  const itemDir =
    humor === 'descanso' ? 'garrafa' : cfg.halter || humor === 'recorde' ? 'halter' : null
  const olhosFechados = humor === 'dormindo' || humor === 'recorde'
  const anguloDir = humor === 'descanso' && pose === 'repouso' ? 6 : angulo
  const olhar = humor === 'saudade' || atencao > 0 ? 2.5 : 0
  const animado = visivel && !reduzido && !silhueta
  const transicao = reduzido ? { duration: 0 } : mola

  function aoPressionar(e: PointerEvent) {
    if (!interativa) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    segurar.current.disparou = false
    segurar.current.timer = setTimeout(() => {
      segurar.current.disparou = true
      setCoracoes((n) => n + 1)
      onSegurar?.()
    }, 600)
  }

  function aoSoltar() {
    if (!interativa) return
    if (segurar.current.timer) clearTimeout(segurar.current.timer)
    if (!segurar.current.disparou) {
      setFlexionando(true)
      onToque?.()
    }
  }

  function aoCancelar() {
    if (segurar.current.timer) clearTimeout(segurar.current.timer)
  }

  const rotulo = `${nome}, ${NOMES_ESTAGIO[cfg.halter ? Math.round(estagio) : 0] ?? ''}, ${NOMES_HUMOR[humor]}`

  return (
    <div
      ref={ref}
      className={className}
      style={{
        position: 'relative',
        width: tamanho,
        height: tamanho,
        touchAction: interativa ? 'manipulation' : undefined,
      }}
      role={interativa ? 'button' : 'img'}
      tabIndex={interativa ? 0 : undefined}
      aria-label={interativa ? `${rotulo}. Toque para interagir` : rotulo}
      onPointerDown={aoPressionar}
      onPointerUp={aoSoltar}
      onPointerCancel={aoCancelar}
      onPointerLeave={aoCancelar}
      onKeyDown={(e) => {
        if (interativa && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          setFlexionando(true)
          onToque?.()
        }
      }}
    >
      <svg
        viewBox="0 0 200 200"
        width={tamanho}
        height={tamanho}
        aria-hidden="true"
        style={{
          overflow: 'visible',
          filter: silhueta ? 'var(--capi-silhueta)' : undefined,
        }}
      >
        {humor === 'embalada' && !silhueta && (
          <motion.g
            initial={estreia && animado ? { opacity: 0 } : false}
            animate={estreia && animado ? { opacity: [0, 0.35, 0.2] } : { opacity: 0.2 }}
            transition={estreia && animado ? { duration: 0.8, ease: 'easeOut' } : { duration: 0 }}
          >
            <AuraEmbalada />
          </motion.g>
        )}
        {cfg.aura && !silhueta && <Aura />}
        <motion.g
          animate={humor === 'comemorando' && animado ? { y: [0, -12, 0, 0] } : { y: 0 }}
          transition={
            humor === 'comemorando' && animado
              ? { duration: 1.1, times: [0, 0.3, 0.6, 1], repeat: REPETICOES - 1, ease: 'easeOut' }
              : molaSuave
          }
        >
          <g transform={`translate(100 192) scale(${cfg.escalaGeral}) translate(-100 -192)`}>
            <motion.g
              style={{ originX: 0.5, originY: 1 }}
              animate={animado ? { scaleY: [1, 1.02, 1] } : { scaleY: 1 }}
              transition={
                animado ? { duration: 3, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.15 }
              }
            >
              <g transform={`translate(0 ${-cfg.postura * 0.4})`}>
                <ItemCostas id={itens.costas} />
              </g>
              <Pernas cfg={cfg} />
              <g transform={`translate(0 ${-cfg.postura * 0.4})`}>
                <Corpo cfg={cfg} roupa={<ItemCorpo id={itens.corpo} />} />
                <ItemAlcas id={itens.costas} />
              </g>
              {(['esq', 'dir'] as const).map((lado) => {
                const x = lado === 'esq' ? 60 - cfg.ombro : 140 + cfg.ombro
                const graus = lado === 'esq' ? angulo : -anguloDir
                const acena = lado === 'esq' && acenando && animado
                return (
                  <g key={lado} transform={`translate(${x} ${124 - cfg.postura * 0.4})`}>
                    <motion.g
                      style={{ originX: 0.5, originY: 0.5 }}
                      initial={false}
                      animate={{
                        rotate: acena ? ACENO.rotate : graus,
                        scale: cfg.escalaBraco,
                      }}
                      transition={acena ? { duration: 2.4, times: ACENO.times } : transicao}
                    >
                      <Braco
                        cfg={cfg}
                        lado={lado}
                        item={
                          lado === 'dir'
                            ? itemDir
                            : itens.mao === 'garrafinha' || itens.mao === 'halter-ouro'
                              ? itens.mao
                              : null
                        }
                        flexionado={flexionado}
                        manga={itens.corpo ? MANGAS[itens.corpo] : undefined}
                        munhequeira={lado === 'esq' && itens.mao === 'munhequeira'}
                      />
                    </motion.g>
                  </g>
                )
              })}
              <g transform={`translate(0 ${-cfg.postura})`}>
                <Orelha lado="esq" caida={humor === 'saudade'} />
                <Orelha lado="dir" caida={humor === 'saudade'} />
                <Cabeca cfg={cfg} semFaixa={!!itens.cabeca && itens.cabeca !== 'coroa'} />
                <Olhos humor={humor} olhar={olhar} />
                {humor === 'embalada' && <Sobrancelhas />}
                {!olhosFechados &&
                  [80, 120].map((cx) => (
                    <motion.rect
                      key={cx}
                      x={cx - 7.5}
                      y={48 + olhar}
                      width="15"
                      height="15"
                      rx="6"
                      fill="var(--capi-pelo)"
                      style={{ originY: 0 }}
                      initial={abrindo ? { scaleY: 1 } : false}
                      animate={{
                        scaleY: piscando || piscadaExtra ? 1 : humor === 'descanso' ? 0.55 : 0,
                      }}
                      transition={abrindo ? { duration: 0.5, ease: 'easeOut' } : { duration: 0.07 }}
                    />
                  ))}
                <Boca humor={humor} />
                <ItemPescoco id={itens.pescoco} />
                <ItemRosto id={itens.rosto} />
                <ItemCabeca id={itens.cabeca} />
                {humor === 'saudade' && <Gota />}
              </g>
            </motion.g>
          </g>
        </motion.g>
        {humor === 'orgulhosa' && !silhueta && (
          <g>
            {[
              [36, 64, 8, 0],
              [168, 70, 5, 0.8],
            ].map(([x, y, r, atraso]) => (
              <motion.g
                key={x}
                animate={
                  animado ? { scale: [1, 0.7, 1], opacity: [1, 0.6, 1] } : { scale: 1, opacity: 1 }
                }
                transition={
                  animado
                    ? { duration: 1.6, repeat: REPETICOES - 1, delay: atraso }
                    : { duration: 0 }
                }
              >
                <Brilho x={x} y={y} r={r} />
              </motion.g>
            ))}
          </g>
        )}
        {humor === 'dormindo' && !silhueta && (
          <g fill="var(--muted-foreground)" fontFamily="inherit" fontWeight="800">
            {[0, 1].map((i) => (
              <motion.text
                key={i}
                x={150 + i * 14}
                y={40 - i * 14}
                fontSize={16 - i * 3}
                animate={animado ? { y: SONO.y, opacity: SONO.opacity } : { y: 0, opacity: 1 }}
                transition={
                  animado ? { duration: 6, times: SONO.times, delay: i * 1.2 } : { duration: 0 }
                }
              >
                z
              </motion.text>
            ))}
          </g>
        )}
        <AnimatePresence>
          {coracoes > 0 &&
            [70, 100, 130].map((x, i) => (
              <motion.g
                key={`${coracoes}-${x}`}
                initial={{ y: 0, opacity: 0 }}
                animate={reduzido ? { opacity: [0, 1, 0] } : { y: -50, opacity: [0, 1, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, delay: i * 0.08 }}
              >
                <Coracao x={x} y={40} />
              </motion.g>
            ))}
        </AnimatePresence>
      </svg>
      {humor === 'recorde' && estreia && !silhueta && <Explosao />}
    </div>
  )
}
