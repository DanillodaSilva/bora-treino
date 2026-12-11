import { Flame, Shield } from 'lucide-react'
import { motion } from 'motion/react'
import { molaSuave } from '@/app/movimento'
import { Folha } from '@/components/shared/Folha'
import { dataCurta, somarDias } from '@/dominio/datas'
import type { ResultadoSemanas, Semana } from '@/dominio/semanas'
import { cn } from '@/lib/utils'

export function textoSemanas(n: number): string {
  return `${n} ${n === 1 ? 'semana seguida' : 'semanas seguidas'}`
}

export function Escudos({ quantidade, className }: { quantidade: number; className?: string }) {
  if (!quantidade) return null
  return (
    <span className={cn('flex items-center gap-0.5 text-info', className)} aria-hidden>
      {Array.from({ length: quantidade }, (_, i) => (
        <Shield key={i} className="size-4 fill-current" />
      ))}
    </span>
  )
}

export function ChipSemanas({ dados, onAbrir }: { dados: ResultadoSemanas; onAbrir: () => void }) {
  const escudos = dados.escudos
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      transition={molaSuave}
      onClick={onAbrir}
      className="flex min-h-12 max-w-full items-center gap-1.5 self-start rounded-full bg-card-2 px-3.5 text-label font-bold"
      aria-label={`${textoSemanas(dados.semanas)}${escudos ? `, ${escudos} ${escudos === 1 ? 'escudo' : 'escudos'}` : ''}. Ver detalhes`}
    >
      <Flame className="size-4 shrink-0 text-accent-text" aria-hidden />
      <span className="truncate">{textoSemanas(dados.semanas)}</span>
      <Escudos quantidade={escudos} className="ml-0.5" />
    </motion.button>
  )
}

const ROTULO_ESTADO: Record<Semana['estado'] | 'vazia', string> = {
  cumprida: 'meta batida',
  protegida: 'salva pelo escudo',
  falhou: 'meta não batida',
  atual: 'em andamento',
  vazia: 'sem treinos',
}

function ultimas12(dados: ResultadoSemanas): (Semana | { inicio: string; estado: 'vazia' })[] {
  const atual = dados.historico.at(-1)!.inicio
  const porInicio = new Map(dados.historico.map((s) => [s.inicio, s]))
  return Array.from({ length: 12 }, (_, i) => {
    const inicio = somarDias(atual, -7 * (11 - i))
    return porInicio.get(inicio) ?? { inicio, estado: 'vazia' as const }
  })
}

export function FolhaSemanas(props: {
  aberta: boolean
  aoFechar: () => void
  dados: ResultadoSemanas
  meta: number
}) {
  const { dados } = props
  return (
    <Folha aberta={props.aberta} aoFechar={props.aoFechar} titulo="Semanas seguidas">
      <div className="flex flex-col gap-4 pb-4">
        <div className="flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-primary/12 text-accent-text">
            <Flame className="size-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-title">{textoSemanas(dados.semanas)}</p>
            <p className="flex items-center gap-1.5 text-label text-muted-foreground">
              {dados.escudos
                ? `${dados.escudos} ${dados.escudos === 1 ? 'escudo guardado' : 'escudos guardados'}`
                : 'Nenhum escudo guardado'}
              <Escudos quantidade={dados.escudos} />
            </p>
          </div>
        </div>

        <div>
          <ol className="grid grid-cols-6 gap-2" aria-label="Últimas 12 semanas">
            {ultimas12(dados).map((s) => (
              <li
                key={s.inicio}
                aria-label={`Semana de ${dataCurta(s.inicio)}: ${ROTULO_ESTADO[s.estado]}`}
                className={cn(
                  'grid aspect-square place-items-center rounded-[10px]',
                  s.estado === 'cumprida' && 'bg-primary text-primary-foreground',
                  s.estado === 'protegida' && 'bg-info/15 text-info',
                  (s.estado === 'falhou' || s.estado === 'vazia') && 'bg-xp-trilho',
                  s.estado === 'atual' && 'border-2 border-dashed border-border',
                )}
              >
                {s.estado === 'protegida' && <Shield className="size-5 fill-current" aria-hidden />}
              </li>
            ))}
          </ol>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-label text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <span className="size-3 rounded-[4px] bg-primary" aria-hidden /> Meta batida
            </li>
            <li className="flex items-center gap-1.5">
              <Shield className="size-3.5 fill-current text-info" aria-hidden /> Escudo
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-3 rounded-[4px] bg-xp-trilho" aria-hidden /> Não bateu
            </li>
          </ul>
        </div>

        <p className="text-body text-muted-foreground">
          Bata a meta da semana para somar. A cada 4 semanas você ganha um escudo (até 2), que salva
          a sequência numa semana difícil.
        </p>
        <p className="rounded-campo bg-card-2 px-3 py-2.5 text-body font-semibold">
          Esta semana: {Math.min(dados.diasEstaSemana, props.meta)} de {props.meta}{' '}
          {props.meta === 1 ? 'treino' : 'treinos'}
        </p>
      </div>
    </Folha>
  )
}
