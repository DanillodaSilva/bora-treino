import { motion } from 'motion/react'
import { useState } from 'react'
import { toast } from 'sonner'
import { mola } from '@/app/movimento'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useFichaAtiva } from '@/db/consultas'
import { NOMES_DIAS } from '@/dominio/datas'
import { diasDaFicha } from '@/dominio/lembretes'
import { cn } from '@/lib/utils'
import { abrirConfiguracoesDeNotificacao } from '@/nativo/descanso'
import { notificacoesNativas, pedirPermissaoDeNotificar } from '@/nativo/notificacoes'
import { CampoTexto } from '@/pages/entrada/componentes'
import { useUi } from '@/store/ui'
import type { DiaSemana } from '@/tipos'

const DIAS: DiaSemana[] = [1, 2, 3, 4, 5, 6, 7]

export function CartaoLembretes() {
  const ligado = useUi((s) => s.lembreteLigado)
  const hora = useUi((s) => s.lembreteHora)
  const escolhidos = useUi((s) => s.lembreteDias)
  const definir = useUi((s) => s.definirLembrete)
  const ficha = useFichaAtiva()
  const [negada, setNegada] = useState(false)
  const dias = escolhidos ?? diasDaFicha(ficha?.treinos ?? [])

  async function alternar(valor: boolean) {
    if (!valor) {
      definir({ lembreteLigado: false })
      return
    }
    if (notificacoesNativas() && !(await pedirPermissaoDeNotificar())) {
      setNegada(true)
      definir({ lembreteLigado: false })
      return
    }
    setNegada(false)
    definir({ lembreteLigado: true })
  }

  function alternarDia(dia: DiaSemana) {
    const novo = dias.includes(dia) ? dias.filter((d) => d !== dia) : [...dias, dia]
    definir({ lembreteDias: novo.sort((a, b) => a - b) })
  }

  return (
    <section className="cartao mt-3 flex flex-col gap-3 p-3" aria-labelledby="titulo-lembretes">
      <h2 id="titulo-lembretes" className="px-1 text-heading">
        Lembretes
      </h2>
      <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-campo bg-card-2 px-3">
        <span className="flex-1 text-body font-semibold">Lembrar de treinar</span>
        <Switch checked={ligado} onCheckedChange={(v) => void alternar(v)} />
      </label>

      {negada && !ligado && (
        <div className="flex flex-col gap-2 rounded-campo bg-card-2 p-3" role="status">
          <p className="text-body">Permita as notificações nas configurações do Android.</p>
          <Button
            variant="secondary"
            onClick={() =>
              abrirConfiguracoesDeNotificacao().catch(() =>
                toast.error('Não deu para abrir agora. Tente de novo.'),
              )
            }
          >
            Abrir configurações
          </Button>
        </div>
      )}

      {ligado && (
        <>
          <label className="flex items-center gap-3 px-1">
            <span className="flex-1 text-body font-semibold">Hora</span>
            <CampoTexto
              type="time"
              className="w-32 text-center tabular-nums"
              value={hora}
              required
              onChange={(e) => e.target.value && definir({ lembreteHora: e.target.value })}
            />
          </label>
          <div className="flex flex-col gap-1.5 px-1">
            <span id="rotulo-dias-lembrete" className="text-body font-semibold">
              Dias
            </span>
            <div
              role="group"
              aria-labelledby="rotulo-dias-lembrete"
              className="grid grid-cols-4 gap-1.5 min-[412px]:grid-cols-7 min-[412px]:gap-0.5"
            >
              {DIAS.map((d) => {
                const ativo = dias.includes(d)
                return (
                  <motion.button
                    key={d}
                    type="button"
                    aria-pressed={ativo}
                    aria-label={NOMES_DIAS[d].longo}
                    whileTap={{ scale: 0.94 }}
                    transition={mola}
                    onClick={() => alternarDia(d)}
                    className={cn(
                      'h-12 rounded-full text-micro transition-colors',
                      ativo
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-card-2 text-muted-foreground',
                    )}
                  >
                    {NOMES_DIAS[d].curto}
                  </motion.button>
                )
              })}
            </div>
            {dias.length === 0 && (
              <p className="text-label text-muted-foreground">
                Marque pelo menos um dia para receber o lembrete.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  )
}
