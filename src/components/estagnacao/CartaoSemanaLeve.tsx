import { Feather } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { encerrarSemanaLeve } from '@/db/evolucao'
import { dataCurta } from '@/dominio/datas'
import type { SemanaLeve } from '@/tipos'

export function CartaoSemanaLeve({ semana }: { semana: SemanaLeve }) {
  async function encerrar() {
    await encerrarSemanaLeve(semana.chave)
    toast.success('Voltou ao normal')
  }

  return (
    <section className="cartao flex flex-col gap-3 p-4" aria-labelledby="titulo-leve">
      <div>
        <h2 id="titulo-leve" className="flex items-center gap-2 text-heading">
          <Feather className="size-5 shrink-0 text-accent-text" aria-hidden /> Semana leve
        </h2>
        <p className="text-body text-muted-foreground">
          Até {dataCurta(semana.ate)}, com 10% menos carga e 1 série a menos neste exercício.
        </p>
      </div>
      <Button variant="secondary" onClick={() => void encerrar()}>
        Voltar ao normal agora
      </Button>
    </section>
  )
}
