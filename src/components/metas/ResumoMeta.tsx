import { motion } from 'motion/react'
import { DUR_LENTA, EASE_SAIDA } from '@/app/movimento'
import type { SituacaoDaMeta } from '@/dominio/metas'

interface Props {
  situacao: SituacaoDaMeta
  rotulo: string
}

export function ResumoMeta({ situacao, rotulo }: Props) {
  const { aviso, pct, hoje, previsao } = situacao
  if (aviso) return <span className="text-label text-muted-foreground">{aviso}</span>
  return (
    <span className="flex flex-col gap-1.5">
      <span
        className="block h-2.5 overflow-hidden rounded-full bg-xp-trilho"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={rotulo}
      >
        <motion.span
          className="block h-full w-full origin-left rounded-full"
          style={{ background: 'var(--xp-barra)' }}
          initial={false}
          animate={{ scaleX: pct / 100 }}
          transition={{ duration: DUR_LENTA, ease: EASE_SAIDA }}
        />
      </span>
      <span className="tabular flex justify-between gap-3 text-label text-muted-foreground">
        <span>{hoje ?? 'Ainda sem marca neste alvo'}</span>
        <span>{pct}%</span>
      </span>
      {previsao && <span className="text-label">{previsao}</span>}
    </span>
  )
}
