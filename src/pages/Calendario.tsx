import { CalendarDays } from 'lucide-react'
import { Vazio } from '@/components/shared/Vazio'

export default function Calendario() {
  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pt-[max(20px,env(safe-area-inset-top))] pb-28">
      <h1 className="mb-4 text-title">Calendário</h1>
      <div className="cartao">
        <Vazio
          titulo="Calendário"
          texto="Seus treinos mês a mês aparecem aqui."
          icone={<CalendarDays className="size-8" />}
        />
      </div>
    </main>
  )
}
