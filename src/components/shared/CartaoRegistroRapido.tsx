import { CircleCheck } from 'lucide-react'
import { toast } from 'sonner'
import { atualizarSobreposicao } from '@/app/useRegistroRapido'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { registroRapido } from '@/nativo/registroRapido'
import { useRegistroRapido } from '@/store/registroRapido'
import { useUi } from '@/store/ui'

function abrir(acao: () => Promise<void>) {
  acao().catch(() => toast.error('Não deu para abrir agora. Tente de novo.'))
}

export function CartaoRegistroRapido() {
  const ligado = useUi((s) => s.rapidoLigado)
  const definirLigado = useUi((s) => s.definirRapidoLigado)
  const sobreposicao = useRegistroRapido((s) => s.sobreposicao)

  function alternar(valor: boolean) {
    definirLigado(valor)
    void registroRapido()
      .definirLigado({ ligado: valor })
      .catch(() => undefined)
    if (valor) void atualizarSobreposicao().catch(() => undefined)
  }

  return (
    <section
      className="cartao mt-3 flex flex-col gap-3 p-3"
      aria-labelledby="titulo-registro-rapido"
    >
      <div className="flex flex-col gap-0.5 px-1">
        <h2 id="titulo-registro-rapido" className="text-heading">
          Registro rápido
        </h2>
        <p className="text-body text-muted-foreground">
          Com um treino em andamento, acenda a tela e o popup para anotar a série aparece por cima
          da tela de bloqueio. Desbloqueou, ele some.
        </p>
      </div>

      <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-campo bg-card-2 px-3">
        <span className="flex-1 text-body font-semibold">Ativar</span>
        <Switch checked={ligado} onCheckedChange={alternar} />
      </label>

      {ligado &&
        (sobreposicao ? (
          <div className="flex min-h-12 items-center gap-3 px-1" role="status">
            <CircleCheck className="size-5 shrink-0 text-sucesso" aria-hidden />
            <span className="flex-1 text-body">
              <strong className="text-sucesso">Pronto.</strong> Acenda a tela durante o treino.
            </span>
          </div>
        ) : (
          <div className="flex flex-col gap-2 rounded-campo bg-card-2 p-3">
            <p className="text-body font-semibold">Falta uma permissão</p>
            <p className="text-body text-muted-foreground">
              Toque no botão abaixo e ligue a chave do Bora em{' '}
              <strong className="text-foreground">Sobrepor a outros apps</strong>. Depois é só
              voltar.
            </p>
            <Button className="mt-1" onClick={() => abrir(registroRapido().abrirSobreposicao)}>
              Permitir
            </Button>
          </div>
        ))}

      {ligado && (
        <Button variant="secondary" onClick={() => abrir(registroRapido().testarPopup)}>
          Testar o popup
        </Button>
      )}

      <p className="px-1 text-label text-muted-foreground">
        O popup só aparece na tela de bloqueio e só com treino em andamento, nunca por cima de outro
        app. O Bora não lê a tela nem os botões, e nada sai do celular.
      </p>
    </section>
  )
}
