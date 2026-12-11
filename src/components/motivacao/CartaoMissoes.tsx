import {
  CalendarCheck,
  CalendarDays,
  Check,
  Footprints,
  HeartPulse,
  LayoutGrid,
  ListChecks,
  Scale,
  Smartphone,
  Sunrise,
  Target,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { DUR_BASE, EASE_SAIDA } from '@/app/movimento'
import { diferencaDias, somarDias } from '@/dominio/datas'
import { fmtInteiro } from '@/dominio/formatos'
import { MISSAO, type IdMissao, type SemanaMissoes } from '@/dominio/missoes'
import { cn } from '@/lib/utils'
import { useUi } from '@/store/ui'

export const ICONES_MISSAO: Record<IdMissao, LucideIcon> = {
  meta: CalendarCheck,
  recorde: Trophy,
  pesar: Scale,
  cardio: HeartPulse,
  completo: ListChecks,
  'volume-mais': TrendingUp,
  pernas: Footprints,
  'dia-certo': CalendarDays,
  cedo: Sunrise,
  grupos: LayoutGrid,
  popup: Smartphone,
  abdomen: Target,
}

function rodape(semana: SemanaMissoes, hoje: string): string {
  if (semana.todas) return `Todas cumpridas · +${MISSAO.bonusTodas} moedas`
  const dias = diferencaDias(somarDias(semana.inicio, 6), hoje) + 1
  const prazo = dias <= 1 ? 'Último dia' : `Faltam ${dias} dias`
  return `${prazo} · Todas: +${MISSAO.bonusTodas} moedas`
}

function placar(id: IdMissao, atual: number, alvo: number): string {
  if (id === 'volume-mais') return `${fmtInteiro(atual)}/${fmtInteiro(alvo)} kg`
  return `${atual}/${alvo}`
}

export function CartaoMissoes({ semana, hoje }: { semana: SemanaMissoes; hoje: string }) {
  const reduzido = useReducedMotion() ?? false
  const [cascata] = useState(() => !reduzido && useUi.getState().missoesVistas !== semana.inicio)
  useEffect(() => {
    useUi.getState().marcarMissoesVistas(semana.inicio)
  }, [semana.inicio])

  return (
    <section className="cartao p-4" aria-labelledby="titulo-missoes">
      <h2 id="titulo-missoes" className="text-heading">
        Missões da semana
      </h2>
      <ul className="mt-3 flex flex-col gap-3.5">
        {semana.missoes.map((m, i) => {
          const Icone = m.concluida ? Check : ICONES_MISSAO[m.id]
          const fracao = m.concluida ? 1 : Math.min(1, m.atual / Math.max(1, m.alvo))
          return (
            <motion.li
              key={m.id}
              className="flex items-center gap-3"
              initial={cascata ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DUR_BASE, ease: EASE_SAIDA, delay: cascata ? i * 0.04 : 0 }}
            >
              <span
                className={cn(
                  'grid size-10 shrink-0 place-items-center rounded-botao',
                  m.concluida ? 'bg-sucesso/15 text-sucesso' : 'bg-card-2 text-accent-text',
                )}
              >
                <Icone className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p
                    className={cn(
                      'min-w-0 text-body font-semibold',
                      m.concluida && 'text-muted-foreground line-through',
                    )}
                  >
                    {m.texto}
                    {m.concluida && <span className="sr-only"> (cumprida)</span>}
                  </p>
                  <span
                    className={cn(
                      'tabular shrink-0 text-label',
                      m.concluida ? 'font-bold text-sucesso' : 'text-muted-foreground',
                    )}
                  >
                    {m.concluida ? `+${MISSAO.moedas}` : placar(m.id, m.atual, m.alvo)}
                  </span>
                </div>
                <div
                  className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-xp-trilho"
                  role="progressbar"
                  aria-label={m.texto}
                  aria-valuemin={0}
                  aria-valuemax={m.alvo}
                  aria-valuenow={Math.min(m.atual, m.alvo)}
                >
                  <div
                    className={cn(
                      'h-full w-full origin-left rounded-full',
                      m.concluida ? 'bg-sucesso' : 'bg-primary',
                    )}
                    style={{ transform: `scaleX(${fracao})` }}
                  />
                </div>
              </div>
            </motion.li>
          )
        })}
      </ul>
      <p className="mt-3.5 text-label text-muted-foreground">{rodape(semana, hoje)}</p>
    </section>
  )
}
