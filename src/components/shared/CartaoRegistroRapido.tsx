import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import type { ModoRegistroRapido } from '@/dominio/registroRapido'
import { cn } from '@/lib/utils'
import { registroRapido } from '@/nativo/registroRapido'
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
  return (
    <Folha aberta={aberta} aoFechar={aoFechar} titulo="Não achou a tecla lateral?">
      <ol className="flex flex-col gap-5 pt-2 pb-4">
        <Passo numero={1}>
          <p>
            Abra <strong>Configurações</strong> e procure por <strong>Tecla lateral</strong> (no
            Samsung fica em <strong>Recursos avançados</strong>).
          </p>
        </Passo>
        <Passo numero={2}>
          <p>
            Ligue <strong>Pressionar duas vezes</strong>, toque em <strong>Abrir app</strong> e
            escolha <strong>Bora Série</strong>.
          </p>
        </Passo>
        <Passo numero={3}>
          <p>
            Em celulares que não são Samsung, o botão de ligar costuma abrir só a câmera. Nesse
            caso, use o popup pelo Bora.
          </p>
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
  const [guia, setGuia] = useState(false)

  function alternar(valor: boolean) {
    definirLigado(valor)
    void registroRapido()
      .definirLigado({ ligado: valor })
      .catch(() => undefined)
  }

  async function configurar() {
    const resposta = await registroRapido()
      .abrirTeclaLateral()
      .catch(() => null)
    if (resposta?.tela === 'teclaLateral') return
    setGuia(true)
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

  return (
    <section
      className="cartao mt-3 flex flex-col gap-3 p-3"
      aria-labelledby="titulo-registro-rapido"
    >
      <div className="flex flex-col gap-0.5 px-1">
        <h2 id="titulo-registro-rapido" className="text-heading">
          Dois toques no botão de ligar
        </h2>
        <p className="text-body text-muted-foreground">
          Abrem o popup para anotar a série, mesmo com o celular bloqueado.
        </p>
      </div>

      <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-campo bg-card-2 px-3">
        <span className="flex-1 text-body font-semibold">Ativar</span>
        <Switch checked={ligado} onCheckedChange={alternar} />
      </label>

      {ligado && (
        <>
          <div className="flex flex-col gap-2 rounded-campo bg-card-2 p-3">
            <p className="text-body font-semibold">Falta só um passo no celular</p>
            <ol className="flex list-decimal flex-col gap-1 pl-5 text-body text-muted-foreground">
              <li>Toque em Configurar o botão de ligar.</li>
              <li>
                Ligue <strong className="text-foreground">Pressionar duas vezes</strong> e toque em{' '}
                <strong className="text-foreground">Abrir app</strong>.
              </li>
              <li>
                Escolha <strong className="text-foreground">Bora Série</strong>.
              </li>
            </ol>
            <Button className="mt-1" onClick={() => void configurar()}>
              Configurar o botão de ligar
            </Button>
          </div>

          <div className="flex flex-col gap-1.5">
            <span id="titulo-modo-rapido" className="px-1 text-label text-muted-foreground">
              Quando funciona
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

          <Button variant="secondary" onClick={() => abrir(registroRapido().testarPopup)}>
            Testar o popup
          </Button>
        </>
      )}

      <p className="px-1 text-label text-muted-foreground">
        Quem abre o popup é o próprio celular. O Bora não lê botões nem a tela, não pede permissão
        especial e nada sai do celular.
      </p>

      <GuiaRegistroRapido aberta={guia} aoFechar={() => setGuia(false)} />
    </section>
  )
}
