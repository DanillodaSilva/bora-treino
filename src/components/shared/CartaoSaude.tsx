import { CircleCheck, HeartPulse } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { conectarSaude, desconectarSaude, lerSaude, useSaudeLigada } from '@/app/useSaude'
import { Confirmar } from '@/components/shared/Confirmar'
import { Button } from '@/components/ui/button'
import { textoUltimaLeitura } from '@/dominio/saude'
import { useAgora } from '@/lib/useAgora'
import { saude } from '@/nativo/saude'
import { useSaude } from '@/store/saude'
import { useUi } from '@/store/ui'

const falhou = () => toast.error('Não deu agora. Tente de novo.')

export function CartaoSaude() {
  const { estado, permissao, lendo } = useSaude()
  const ligada = useSaudeLigada()
  if (estado === 'indisponivel') return null

  async function conectar() {
    try {
      if (await conectarSaude()) return
      toast('Nada foi liberado.', {
        description: 'Dá para permitir direto no Health Connect.',
        action: {
          label: 'Abrir',
          onClick: () => void saude().abrirConfiguracoes().catch(falhou),
        },
      })
    } catch {
      falhou()
    }
  }

  return (
    <section className="cartao mt-3 flex flex-col gap-3 p-3" aria-labelledby="titulo-saude">
      <h2 id="titulo-saude" className="flex items-center gap-2 px-1 text-heading">
        <HeartPulse className="size-5 text-accent-text" aria-hidden /> Health Connect
      </h2>

      {estado === 'precisa_instalar' ? (
        <>
          <p className="px-1 text-body text-muted-foreground">Instale o Health Connect para usar</p>
          <Button onClick={() => void saude().abrirInstalacao().catch(falhou)}>Instalar</Button>
        </>
      ) : ligada ? (
        <Conectado {...permissao} lendo={lendo} aoLiberar={() => void conectar()} />
      ) : (
        <>
          <p className="px-1 text-body text-muted-foreground">
            Puxar peso e passos do Health Connect
          </p>
          <Button onClick={() => void conectar()}>Conectar</Button>
        </>
      )}

      <p className="px-1 text-label text-muted-foreground">
        O Bora só lê o seu peso e os seus passos. Não escreve nada no Health Connect.
      </p>
    </section>
  )
}

interface PropsConectado {
  peso: boolean
  passos: boolean
  lendo: boolean
  aoLiberar: () => void
}

function Conectado({ peso, passos, lendo, aoLiberar }: PropsConectado) {
  const ultima = useUi((s) => s.saudeLidaEm)
  const instante = useAgora()
  const [saindo, setSaindo] = useState(false)
  const lidos = peso && passos ? 'peso e passos' : peso ? 'peso' : 'passos'
  return (
    <>
      <div className="flex min-h-12 items-center gap-3 px-1">
        <CircleCheck className="size-5 shrink-0 text-sucesso" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-body font-semibold">Conectado · {lidos}</p>
          <p className="tabular text-label text-muted-foreground" aria-live="polite">
            {lendo ? 'Lendo…' : textoUltimaLeitura(ultima, instante)}
          </p>
        </div>
      </div>
      {!(peso && passos) && (
        <Button variant="secondary" onClick={aoLiberar}>
          Permitir {peso ? 'passos' : 'peso'}
        </Button>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" disabled={lendo} onClick={() => void lerSaude().catch(falhou)}>
          Ler agora
        </Button>
        <Button variant="ghost" onClick={() => setSaindo(true)}>
          Desconectar
        </Button>
      </div>
      <Confirmar
        aberto={saindo}
        aoFechar={() => setSaindo(false)}
        aoConfirmar={() => void desconectarSaude().catch(falhou)}
        titulo="Desconectar do Health Connect?"
        descricao="O Bora para de ler agora. Na próxima tela, toque no Bora e tire as permissões. Os pesos já importados continuam aqui."
        confirmar="Abrir Health Connect"
      />
    </>
  )
}
