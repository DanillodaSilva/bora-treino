import {
  CircleAlert,
  CircleCheck,
  CloudUpload,
  Loader2,
  LogOut,
  RefreshCw,
  UserX,
  WifiOff,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useEstadoSync } from '@/db/consultas'
import { fotosDaConta } from '@/db/fotos'
import { useAgora } from '@/lib/useAgora'
import { cn } from '@/lib/utils'
import { sincronizar as aplicarFilaRapida } from '@/app/useRegistroRapido'
import { registroRapidoDisponivel } from '@/nativo/registroRapido'
import { useConta } from '@/nuvem/conta'
import { sincronizarAgora, useMotor } from '@/nuvem/motor'
import { prepararSaida, sairDaConta } from '@/nuvem/sair'
import { statusDaNuvem, type TipoStatus } from '@/nuvem/status'

const ICONES: Record<TipoStatus, typeof CircleCheck> = {
  salvo: CircleCheck,
  esperando: CloudUpload,
  offline: WifiOff,
  sincronizando: Loader2,
  erro: CircleAlert,
}

const CORES: Record<TipoStatus, string> = {
  salvo: 'text-sucesso',
  esperando: 'text-aviso',
  offline: 'text-aviso',
  sincronizando: 'text-muted-foreground',
  erro: 'text-perigo',
}

function Avatar({ nome, foto }: { nome: string; foto: string | null }) {
  const [falhou, setFalhou] = useState(false)
  if (foto && !falhou)
    return (
      <img
        src={foto}
        alt=""
        referrerPolicy="no-referrer"
        className="size-12 shrink-0 rounded-full object-cover"
        onError={() => setFalhou(true)}
      />
    )
  return (
    <span
      aria-hidden
      className="grid size-12 shrink-0 place-items-center rounded-full bg-primary/14 text-heading text-accent-text"
    >
      {nome.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}

interface AvisoDeSaida {
  pendentes: number
  fotos: boolean
}

function textoDosPendentes(pendentes: number): string {
  return pendentes === 1
    ? '1 alteração ainda não foi para a nuvem. Se sair agora, ela se perde.'
    : `${pendentes} alterações ainda não foram para a nuvem. Se sair agora, elas se perdem.`
}

export function CartaoConta() {
  const navigate = useNavigate()
  const usuario = useConta((c) => c.usuario)
  const estado = useEstadoSync()
  const sincronizando = useMotor((m) => m.sincronizando)
  const online = useMotor((m) => m.online)
  const instante = useAgora(30_000)
  const [saindo, setSaindo] = useState(false)
  const [aviso, setAviso] = useState<AvisoDeSaida | null>(null)

  if (!usuario) return null
  const status = statusDaNuvem(estado, sincronizando, online, instante)
  const Icone = ICONES[status.tipo]

  async function agora() {
    const r = await sincronizarAgora()
    if (r && !r.ok && r.erro === 'outro') toast.error('Não deu para salvar na nuvem agora.')
  }

  async function sair(forcar = false) {
    setSaindo(true)
    try {
      if (!forcar) {
        const preparo = await prepararSaida(() =>
          registroRapidoDisponivel() ? aplicarFilaRapida() : Promise.resolve(),
        )
        const pendentes = preparo.pronto ? 0 : preparo.pendentes
        const fotos = (await fotosDaConta(usuario?.uid ?? null)).length > 0
        if (pendentes || fotos) {
          setAviso({ pendentes, fotos })
          return
        }
      }
      setAviso(null)
      await sairDaConta()
    } catch {
      toast.error('Não deu para sair agora. Tente de novo.')
    } finally {
      setSaindo(false)
    }
  }

  return (
    <section className="cartao mt-3 flex flex-col gap-3 p-4" aria-labelledby="titulo-conta">
      <h2 id="titulo-conta" className="sr-only">
        Conta
      </h2>
      <div className="flex items-center gap-3">
        <Avatar nome={usuario.nome} foto={usuario.foto} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-heading">{usuario.nome}</p>
          <p className="truncate text-label font-normal text-muted-foreground">{usuario.email}</p>
        </div>
      </div>
      <div
        className={cn(
          'flex min-h-12 items-center gap-2 rounded-campo bg-muted px-3',
          CORES[status.tipo],
        )}
      >
        <Icone
          className={cn('size-5 shrink-0', status.tipo === 'sincronizando' && 'animate-spin')}
          aria-hidden
        />
        <span className="min-w-0 flex-1 text-label font-medium" aria-hidden>
          {saindo && status.tipo === 'sincronizando' ? 'Salvando na nuvem…' : status.texto}
        </span>
        <span role="status" className="sr-only">
          {saindo && status.tipo === 'sincronizando'
            ? 'Salvando na nuvem…'
            : status.texto.split(' · ')[0]}
        </span>
        {status.tipo === 'erro' && (
          <Button variant="ghost" className="-mr-2 text-perigo" onClick={() => void agora()}>
            Tentar de novo
          </Button>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Button
          variant="secondary"
          size="lg"
          disabled={sincronizando || saindo}
          onClick={() => void agora()}
        >
          <RefreshCw className={cn(sincronizando && 'animate-spin')} aria-hidden />
          Sincronizar agora
        </Button>
        <Button variant="ghost" size="lg" disabled={saindo} onClick={() => void sair()}>
          {saindo ? <Loader2 className="animate-spin" aria-hidden /> : <LogOut aria-hidden />}
          Sair da conta
        </Button>
        <Button
          variant="ghost"
          size="lg"
          className="text-perigo"
          disabled={saindo}
          onClick={() => navigate('/excluir-conta')}
        >
          <UserX aria-hidden />
          Excluir conta
        </Button>
      </div>
      <Dialog open={aviso !== null} onOpenChange={(v) => !v && setAviso(null)}>
        <DialogContent showCloseButton={false} className="max-w-sm">
          <DialogHeader className="text-left">
            <DialogTitle className="text-heading">Sair da conta?</DialogTitle>
            <DialogDescription asChild className="text-body">
              <div className="flex flex-col gap-2">
                {!!aviso?.pendentes && <p>{textoDosPendentes(aviso.pendentes)}</p>}
                {aviso?.fotos && (
                  <p>
                    Suas fotos de evolução continuam neste celular, escondidas até você entrar de
                    novo.
                  </p>
                )}
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button autoFocus onClick={() => setAviso(null)}>
              Ficar
            </Button>
            <Button variant="ghost" className="text-perigo" onClick={() => void sair(true)}>
              {aviso?.pendentes ? 'Sair mesmo assim' : 'Sair'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
