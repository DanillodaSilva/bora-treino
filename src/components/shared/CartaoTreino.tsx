import { Switch } from '@/components/ui/switch'
import {
  notificacoesNativas,
  pedirPermissaoDeNotificar,
  temPermissaoDeNotificar,
} from '@/nativo/notificacoes'
import { useUi } from '@/store/ui'

export function CartaoTreino() {
  const ligado = useUi((s) => s.descansoBloqueio)
  const definir = useUi((s) => s.definirDescansoBloqueio)

  async function alternar(valor: boolean) {
    definir(valor)
    if (valor && notificacoesNativas() && !(await temPermissaoDeNotificar()))
      await pedirPermissaoDeNotificar()
  }

  return (
    <section className="cartao mt-3 flex flex-col gap-2 p-3" aria-labelledby="titulo-treino">
      <h2 id="titulo-treino" className="px-1 text-heading">
        Treino
      </h2>
      <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-campo bg-card-2 px-3">
        <span className="flex flex-1 flex-col py-2">
          <span className="text-body font-semibold">Descanso na tela de bloqueio</span>
          <span className="text-label font-normal text-muted-foreground">
            Mostra o tempo contando e vibra no fim.
          </span>
        </span>
        <Switch checked={ligado} onCheckedChange={(v) => void alternar(v)} />
      </label>
    </section>
  )
}
