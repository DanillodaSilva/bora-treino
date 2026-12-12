import { CalendarClock, CalendarX, Check } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { registrarCheckin } from '@/db/repositorios'
import { noDia } from '@/dominio/datas'
import type { TreinoPerdido } from '@/dominio/encaixe'
import type { DataISO, Treino } from '@/tipos'
import { mudarDeDia } from './acoes'
import { ListaDias } from './ListaDias'

interface Props {
  perdido: TreinoPerdido<Treino>
  hoje: DataISO
  aoEncaixar?: () => void
}

export function CartaoEncaixe({ perdido, hoje, aoEncaixar }: Props) {
  const [outras, setOutras] = useState(false)
  const { treino, de, planejado, sugestao, candidatos } = perdido

  function mudar(para: DataISO | null) {
    setOutras(false)
    aoEncaixar?.()
    void mudarDeDia({ treino, de, anterior: planejado, para, hoje })
  }

  async function jaFiz() {
    setOutras(false)
    await registrarCheckin(planejado, treino)
    toast.success('Dia marcado como treinado')
  }

  return (
    <section className="cartao flex flex-col gap-3 p-4" aria-labelledby="titulo-encaixe">
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-primary/12 text-accent-text">
          <CalendarClock className="size-6" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 id="titulo-encaixe" className="text-heading break-words">
            Faltou o Treino {treino.letra} · {treino.nome} {noDia(planejado)}
          </h2>
          <p className="text-body text-muted-foreground">
            {sugestao === hoje ? 'Dá para fazer hoje.' : `Dá para encaixar ${noDia(sugestao)}.`}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button className="px-2" onClick={() => mudar(sugestao)}>
          Encaixar
        </Button>
        <Button variant="secondary" className="px-2" onClick={() => setOutras(true)}>
          Outras opções
        </Button>
      </div>

      <Folha aberta={outras} aoFechar={() => setOutras(false)} titulo="Outras opções">
        <div className="flex flex-col gap-2 pb-2">
          <ListaDias dias={candidatos} hoje={hoje} aoEscolher={mudar} />
          <Button variant="secondary" className="mt-2" onClick={() => void jaFiz()}>
            <Check aria-hidden /> Já fiz e não marquei
          </Button>
          <Button variant="ghost" onClick={() => mudar(null)}>
            <CalendarX aria-hidden /> Deixar pra lá
          </Button>
        </div>
      </Folha>
    </section>
  )
}
