import { ChevronRight, CircleCheck, TriangleAlert } from 'lucide-react'
import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react'
import { toast } from 'sonner'
import { atualizarEstadoServico } from '@/app/useRegistroRapido'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import type { ModoRegistroRapido } from '@/dominio/registroRapido'
import { cn } from '@/lib/utils'
import { registroRapido } from '@/nativo/registroRapido'
import { useRegistroRapido } from '@/store/registroRapido'
import { useUi } from '@/store/ui'

const FOCO = 'outline-none focus-visible:ring-2 focus-visible:ring-ring'

function abrir(acao: () => Promise<void>) {
  acao().catch(() => toast.error('Não deu para abrir agora. Tente de novo.'))
}

const MODOS: { valor: ModoRegistroRapido; rotulo: string }[] = [
  { valor: 'andamento', rotulo: 'Só com treino em andamento' },
  { valor: 'diaTodo', rotulo: 'O dia todo em dia de treino' },
]

function Passo({ numero, children }: { numero: number; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden
        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-card-2 text-label font-bold tabular-nums"
      >
        {numero}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2 pt-0.5 text-body">{children}</div>
    </li>
  )
}

export function GuiaRegistroRapido({
  aberta,
  aoFechar,
}: {
  aberta: boolean
  aoFechar: () => void
}) {
  const plugin = registroRapido()
  return (
    <Folha aberta={aberta} aoFechar={aoFechar} titulo="Como ativar o cartão">
      <ol className="flex flex-col gap-5 pt-2 pb-4">
        <Passo numero={1}>
          <p>
            Toque em <strong>Abrir configurações do app</strong>, entre em{' '}
            <strong>Notificações</strong> e permita as notificações do Bora.
          </p>
          <Button
            variant="secondary"
            className="self-start"
            onClick={() => abrir(plugin.abrirInfoApp)}
          >
            Abrir configurações do app
          </Button>
        </Passo>
        <Passo numero={2}>
          <p>
            Nas configurações do celular, em <strong>Tela de bloqueio</strong> (ou{' '}
            <strong>Notificações</strong>), deixe ligado <strong>mostrar conteúdo</strong> das
            notificações. Sem isso o cartão aparece sem a série.
          </p>
        </Passo>
        <Passo numero={3}>
          <p>
            Com <strong>Não perturbe</strong> ou o modo <strong>Sono</strong> ligado, muitos
            celulares escondem as notificações da tela de bloqueio. Desligue ou libere o Bora nas
            exceções.
          </p>
        </Passo>
        <Passo numero={4}>
          <p>Comece um treino. O cartão aparece na tela de bloqueio com a próxima série.</p>
        </Passo>
      </ol>
    </Folha>
  )
}

export function CartaoRegistroRapido() {
  const ligado = useUi((s) => s.rapidoLigado)
  const modo = useUi((s) => s.rapidoModo)
  const definirLigado = useUi((s) => s.definirRapidoLigado)
  const definirModo = useUi((s) => s.definirRapidoModo)
  const notificacoes = useRegistroRapido((s) => s.notificacoes)
  const [guia, setGuia] = useState(false)

  useEffect(() => {
    void atualizarEstadoServico().catch(() => undefined)
  }, [])

  async function alternar(valor: boolean) {
    definirLigado(valor)
    const plugin = registroRapido()
    await plugin.definirLigado({ ligado: valor }).catch(() => undefined)
    if (!valor) return
    const estado = await plugin.pedirNotificacoes().catch(() => ({ notificacoes: false }))
    useRegistroRapido.getState().definirNotificacoes(estado.notificacoes)
    if (!estado.notificacoes) setGuia(true)
  }

  async function testarCartao() {
    const estado = await registroRapido()
      .testarCartao()
      .catch(() => null)
    if (!estado) {
      toast.error('Não deu para mostrar o cartão agora. Tente de novo.')
      return
    }
    useRegistroRapido.getState().definirNotificacoes(estado.notificacoes)
    if (!estado.notificacoes) {
      setGuia(true)
      return
    }
    toast('Cartão de teste enviado. Bloqueie o celular e acenda a tela para ver.')
  }

  function setas(e: KeyboardEvent<HTMLDivElement>) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    const atual = MODOS.findIndex((m) => m.valor === modo)
    const passo = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1
    const proximo = MODOS[(atual + passo + MODOS.length) % MODOS.length]
    definirModo(proximo.valor)
    e.currentTarget.querySelector<HTMLButtonElement>(`[data-modo="${proximo.valor}"]`)?.focus()
  }

  const status = (
    <>
      {notificacoes ? (
        <CircleCheck className="size-5 shrink-0 text-sucesso" aria-hidden />
      ) : (
        <TriangleAlert className="size-5 shrink-0 text-perigo" aria-hidden />
      )}
      <span className="flex-1 text-body">
        Notificações:{' '}
        <strong className={notificacoes ? 'text-sucesso' : 'text-perigo'}>
          {notificacoes ? 'permitidas' : 'bloqueadas'}
        </strong>
      </span>
    </>
  )

  return (
    <section
      className="cartao mt-3 flex flex-col gap-3 p-3"
      aria-labelledby="titulo-registro-rapido"
    >
      <div className="flex flex-col gap-0.5 px-1">
        <h2 id="titulo-registro-rapido" className="text-heading">
          Cartão na tela de bloqueio
        </h2>
        <p className="text-body text-muted-foreground">
          Mostra a próxima série sem desbloquear o celular. <strong>Feita</strong> anota com a carga
          sugerida e <strong>Ajustar</strong> abre o popup para mudar.
        </p>
      </div>

      <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-campo bg-card-2 px-3">
        <span className="flex-1 text-body font-semibold">Ativar</span>
        <Switch checked={ligado} onCheckedChange={(v) => void alternar(v)} />
      </label>

      <div className="flex flex-col gap-1.5">
        <span id="titulo-modo-rapido" className="px-1 text-label text-muted-foreground">
          Quando mostrar
        </span>
        <div
          role="radiogroup"
          aria-labelledby="titulo-modo-rapido"
          onKeyDown={setas}
          className="grid grid-cols-2 gap-1 rounded-botao bg-card-2 p-1"
        >
          {MODOS.map(({ valor, rotulo }) => (
            <button
              key={valor}
              type="button"
              role="radio"
              data-modo={valor}
              aria-checked={modo === valor}
              tabIndex={modo === valor ? 0 : -1}
              onClick={() => definirModo(valor)}
              className={cn(
                'flex min-h-12 items-center justify-center rounded-campo px-2 py-1.5 text-center text-label leading-tight transition-colors',
                FOCO,
                modo === valor
                  ? 'bg-card font-semibold text-foreground shadow-sm'
                  : 'text-muted-foreground',
              )}
            >
              {rotulo}
            </button>
          ))}
        </div>
      </div>

      {notificacoes ? (
        <div className="flex min-h-12 items-center gap-3 px-1" role="status">
          {status}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setGuia(true)}
          className={cn(
            '-mx-0.5 flex min-h-12 items-center gap-3 rounded-campo px-1.5 text-left active:bg-card-2',
            FOCO,
          )}
        >
          {status}
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      )}

      <Button variant="secondary" onClick={() => void testarCartao()}>
        Mostrar cartão de teste
      </Button>

      <div className="flex flex-col gap-1 px-1 text-label text-muted-foreground">
        <p>
          O cartão mostra só o exercício, a carga e as repetições. O Bora não pede acesso especial
          ao celular e nada sai dele.
        </p>
      </div>

      <GuiaRegistroRapido aberta={guia} aoFechar={() => setGuia(false)} />
    </section>
  )
}
