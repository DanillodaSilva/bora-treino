import { ArrowRight } from 'lucide-react'
import { motion, useReducedMotion, type Variants } from 'motion/react'
import type { ReactNode } from 'react'
import { DUR_BASE, EASE_SAIDA } from '@/app/movimento'
import { Capi } from '@/components/capi/Capi'
import { MedalhaIcone } from '@/components/motivacao/MedalhaIcone'
import { NOMES_ESTAGIO } from '@/dominio/mascote'
import { medalhaPorId } from '@/dominio/medalhas'
import { cn } from '@/lib/utils'
import type { ItensEquipados } from '@/tipos'

export interface CapiDoCartao {
  nome: string
  itens: ItensEquipados
}

const CASCATA: Variants = { visivel: { transition: { staggerChildren: 0.06 } } }
const ITEM: Variants = {
  escondido: { opacity: 0, y: 14 },
  visivel: { opacity: 1, y: 0, transition: { duration: DUR_BASE, ease: EASE_SAIDA } },
}

export function Cascata({ children }: { children: ReactNode }) {
  const reduzido = useReducedMotion()
  return (
    <motion.div
      className="flex min-h-0 flex-1 flex-col justify-center gap-6"
      variants={CASCATA}
      initial={reduzido ? false : 'escondido'}
      animate="visivel"
    >
      {children}
    </motion.div>
  )
}

export function Item({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={ITEM} className={className}>
      {children}
    </motion.div>
  )
}

export function Bloco({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Item className={cn('rounded-card bg-[var(--p-laranja-700)] p-4 text-white', className)}>
      {children}
    </Item>
  )
}

export const Gigante = ({ children }: { children: ReactNode }) => (
  <span className="tabular block text-[clamp(4rem,24vw,6.5rem)] leading-none font-extrabold tracking-[-0.04em]">
    {children}
  </span>
)

export const Frase = ({ children }: { children: ReactNode }) => (
  <span className="block text-title">{children}</span>
)

export function EstagiosDaCapi({
  antes,
  depois,
  capi,
}: {
  antes: number
  depois: number
  capi: CapiDoCartao
}) {
  const evoluiu = depois > antes
  const figura = (estagio: number, humor: 'feliz' | 'orgulhosa') => (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
      <span className="rounded-full bg-[var(--p-laranja-100)] p-2">
        <Capi
          estagio={estagio}
          humor={humor}
          nome={capi.nome}
          itens={capi.itens}
          tamanho={evoluiu ? 104 : 150}
        />
      </span>
      <span className="text-label">{NOMES_ESTAGIO[estagio]}</span>
    </div>
  )
  return (
    <Bloco className="flex items-center justify-center gap-2 py-5">
      {evoluiu && (
        <>
          {figura(antes, 'feliz')}
          <ArrowRight className="mb-5 size-7 shrink-0" aria-label="para" />
        </>
      )}
      {figura(depois, 'orgulhosa')}
    </Bloco>
  )
}

export function MedalhasGanhas({ ids, rotulo }: { ids: string[]; rotulo: string }) {
  const conquistadas = ids.flatMap((id) => medalhaPorId(id) ?? []).slice(0, 4)
  if (!conquistadas.length) return null
  return (
    <Item>
      <ul className="grid grid-cols-4 gap-2" aria-label={rotulo}>
        {conquistadas.map((m) => (
          <li key={m.id} className="flex min-w-0 flex-col items-center gap-1 text-center">
            <MedalhaIcone nivel={m.nivel} conquistada tamanho={48} />
            <span className="text-micro leading-tight text-balance">{m.nome}</span>
          </li>
        ))}
      </ul>
    </Item>
  )
}
