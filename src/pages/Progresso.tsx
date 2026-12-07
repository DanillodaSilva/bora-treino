import { ChartLine } from 'lucide-react'
import { Vazio } from '@/components/shared/Vazio'

export default function Progresso() {
  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pt-[max(20px,env(safe-area-inset-top))] pb-28">
      <h1 className="mb-4 text-title">Progresso</h1>
      <div className="cartao">
        <Vazio
          titulo="Progresso"
          texto="Gráficos de carga, corpo e constância aparecem aqui."
          icone={<ChartLine className="size-8" />}
        />
      </div>
    </main>
  )
}
