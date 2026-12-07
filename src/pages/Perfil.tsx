import { UserRound } from 'lucide-react'
import { Vazio } from '@/components/shared/Vazio'

export default function Perfil() {
  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pt-[max(20px,env(safe-area-inset-top))] pb-28">
      <h1 className="mb-4 text-title">Perfil</h1>
      <div className="cartao">
        <Vazio
          titulo="Perfil"
          texto="Seus dados, tema e backup ficam aqui."
          icone={<UserRound className="size-8" />}
        />
      </div>
    </main>
  )
}
