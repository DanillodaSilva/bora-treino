import { BellRing } from 'lucide-react'
import { useEffect, useState } from 'react'
import { mostrarDescansoAtual } from '@/app/useDescansoNativo'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { podePerguntarDescanso } from '@/dominio/descanso'
import {
  notificacoesNativas,
  pedirPermissaoDeNotificar,
  temPermissaoDeNotificar,
} from '@/nativo/notificacoes'
import { useDescanso } from '@/store/descanso'
import { useUi } from '@/store/ui'

function previaAtiva(): boolean {
  if (!import.meta.env.DEV || typeof location === 'undefined') return false
  const local = ['localhost', '127.0.0.1'].includes(location.hostname)
  return local && new URLSearchParams(location.search).has('folhaDescanso')
}

async function devePerguntar(): Promise<boolean> {
  const ui = useUi.getState()
  if (!notificacoesNativas() || !ui.descansoBloqueio) return false
  if (!podePerguntarDescanso(ui.descansoPerguntadoEm, Date.now())) return false
  return !(await temPermissaoDeNotificar())
}

export function FolhaPermissaoDescanso() {
  const [aberta, setAberta] = useState(previaAtiva)

  useEffect(
    () =>
      useDescanso.subscribe((s, antes) => {
        if (s.fimEm === null || antes.fimEm !== null) return
        void devePerguntar().then((sim) => sim && setAberta(true))
      }),
    [],
  )

  async function permitir() {
    useUi.getState().marcarDescansoPerguntado()
    setAberta(false)
    if (await pedirPermissaoDeNotificar()) await mostrarDescansoAtual().catch(() => undefined)
  }

  function agoraNao() {
    useUi.getState().marcarDescansoPerguntado()
    setAberta(false)
  }

  return (
    <Folha
      aberta={aberta}
      aoFechar={agoraNao}
      titulo="Quer ver o descanso na tela de bloqueio?"
      descricao="O Bora mostra o tempo contando e vibra no fim."
    >
      <div className="flex flex-col items-center gap-2 pt-2 pb-2">
        <BellRing className="mb-2 size-10 text-accent-text" aria-hidden />
        <Button size="lg" className="w-full" onClick={() => void permitir()}>
          Permitir
        </Button>
        <Button size="lg" variant="ghost" className="w-full" onClick={agoraNao}>
          Agora não
        </Button>
      </div>
    </Folha>
  )
}
