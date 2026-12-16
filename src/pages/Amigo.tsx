import { Ban, CalendarPlus, Flag, Handshake, UserMinus } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { atualizarAmigos, useAmigos } from '@/app/useAmigos'
import { useJuntos } from '@/app/useJuntos'
import { FolhaCombinar } from '@/components/amigos/Combinados'
import { FolhaDesafiar } from '@/components/amigos/Desafios'
import { PontosSemana, SeloHoje, Sequencia } from '@/components/amigos/PecasAmigo'
import { Capi } from '@/components/capi/Capi'
import { Cena, temCenario } from '@/components/capi/cenarios'
import { Confirmar } from '@/components/shared/Confirmar'
import { Folha } from '@/components/shared/Folha'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { type Motivo, MOTIVOS, textoSemana } from '@/dominio/amigos'
import { faseDoDesafio } from '@/dominio/juntos'
import { NOMES_ESTAGIO } from '@/dominio/mascote'
import { cn } from '@/lib/utils'
import { mensagemAmigos, nuvemAmigos } from '@/nuvem/amigos'

export default function PaginaAmigo() {
  const { uid } = useParams()
  const navigate = useNavigate()
  const { guardado } = useAmigos()
  const juntos = useJuntos()
  const [aberto, setAberto] = useState<
    'remover' | 'bloquear' | 'denunciar' | 'desafiar' | 'combinar' | null
  >(null)
  const [ocupado, setOcupado] = useState(false)
  const amigo = guardado?.lista.find((a) => a.uid === uid && a.situacao === 'amigo')

  if (guardado === undefined) return <main className="min-h-dvh bg-background" aria-busy="true" />
  if (!amigo) return <Navigate to="/amigos" replace />
  const { uid: alvo, apelido, estagio } = amigo
  const fechar = () => setAberto(null)
  const { cenario } = amigo.visual
  const desafiado = juntos?.desafios.some(
    ({ item }) =>
      item.uid === alvo && !['terminado', 'vencido'].includes(faseDoDesafio(item, juntos.hoje)),
  )
  const capi = (
    <Capi
      estagio={estagio}
      humor={amigo.treinouHoje ? 'orgulhosa' : 'feliz'}
      tamanho={temCenario(cenario) ? 168 : 190}
      nome={amigo.capi}
      itens={amigo.visual}
      className="relative"
    />
  )

  async function fazer(acao: () => Promise<void>, pronto: string) {
    setOcupado(true)
    try {
      await acao()
      toast.success(pronto)
      fechar()
      await atualizarAmigos()
    } catch (e) {
      toast.error(mensagemAmigos(e))
    } finally {
      setOcupado(false)
    }
  }

  async function denunciar(motivo: Motivo, bloquear: boolean) {
    await fazer(
      async () => {
        await nuvemAmigos().denunciar(alvo, motivo)
        if (bloquear) await nuvemAmigos().bloquear(alvo)
      },
      bloquear ? 'Denúncia enviada e pessoa bloqueada.' : 'Denúncia enviada.',
    )
  }

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-[max(20px,env(safe-area-inset-bottom))]">
      <TopoPilha titulo={apelido} aoVoltar={() => navigate(-1)} />

      <section className="cartao flex flex-col items-center gap-1 overflow-hidden p-4 text-center">
        {temCenario(cenario) ? (
          <Cena id={cenario} className="-mx-4 -mt-4 mb-2 h-[200px] w-[calc(100%+32px)]">
            {capi}
          </Cena>
        ) : (
          capi
        )}
        <h2 className="max-w-full truncate text-title">{amigo.capi}</h2>
        <p className="text-label text-muted-foreground">
          {NOMES_ESTAGIO[Math.min(estagio, NOMES_ESTAGIO.length - 1)]}
        </p>
      </section>

      <section className="cartao mt-3 flex flex-col gap-2.5 p-4" aria-labelledby="titulo-semana">
        <div className="flex min-h-6 items-center gap-2">
          <h2 id="titulo-semana" className="flex-1 text-heading">
            Esta semana
          </h2>
          {amigo.treinouHoje && <SeloHoje />}
        </div>
        <PontosSemana dias={amigo.dias ?? 0} meta={amigo.meta ?? 1} />
        <p className="tabular text-body">{textoSemana(amigo.dias ?? 0, amigo.meta ?? 1)}</p>
        <Sequencia amigo={amigo} />
      </section>

      {juntos && (
        <div className="mt-3 flex flex-col gap-2">
          {desafiado ? (
            <Button variant="secondary" size="lg" onClick={() => navigate('/amigos')}>
              <Handshake aria-hidden /> Ver desafio
            </Button>
          ) : (
            <Button variant="secondary" size="lg" onClick={() => setAberto('desafiar')}>
              <Handshake aria-hidden /> Desafiar
            </Button>
          )}
          <Button variant="secondary" size="lg" onClick={() => setAberto('combinar')}>
            <CalendarPlus aria-hidden /> Combinar treino
          </Button>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-1">
        <Button variant="ghost" onClick={() => setAberto('remover')}>
          <UserMinus aria-hidden /> Remover dos amigos
        </Button>
        <Button variant="ghost" className="text-perigo" onClick={() => setAberto('bloquear')}>
          <Ban aria-hidden /> Bloquear
        </Button>
        <Button variant="ghost" className="text-perigo" onClick={() => setAberto('denunciar')}>
          <Flag aria-hidden /> Denunciar
        </Button>
      </div>

      {juntos && (
        <FolhaDesafiar
          aberta={aberto === 'desafiar'}
          aoFechar={fechar}
          amigo={amigo}
          minhaMeta={juntos.perfil.diasPorSemana}
        />
      )}
      {juntos && (
        <FolhaCombinar
          aberta={aberto === 'combinar'}
          aoFechar={fechar}
          amigo={amigo}
          dados={juntos}
        />
      )}
      <Confirmar
        aberto={aberto === 'remover'}
        aoFechar={fechar}
        aoConfirmar={() =>
          void fazer(() => nuvemAmigos().remover(alvo), `${apelido} saiu da sua lista.`)
        }
        titulo={`Remover ${apelido}?`}
        descricao="Vocês deixam de ver os treinos um do outro. Ninguém é avisado."
        confirmar="Remover"
      />
      <Confirmar
        aberto={aberto === 'bloquear'}
        aoFechar={fechar}
        aoConfirmar={() => void fazer(() => nuvemAmigos().bloquear(alvo), 'Pessoa bloqueada.')}
        titulo={`Bloquear ${apelido}?`}
        descricao="A pessoa sai da sua lista e não consegue mais te encontrar, nem com o seu código. Ela não é avisada."
        confirmar="Bloquear"
        perigo
      />
      <Folha aberta={aberto === 'denunciar'} aoFechar={fechar} titulo={`Denunciar ${apelido}`}>
        <Denuncia ocupado={ocupado} aoEnviar={(m, b) => void denunciar(m, b)} />
      </Folha>
    </main>
  )
}

function Denuncia({
  ocupado,
  aoEnviar,
}: {
  ocupado: boolean
  aoEnviar: (motivo: Motivo, bloquear: boolean) => void
}) {
  const [motivo, setMotivo] = useState<Motivo | null>(null)
  const [bloquear, setBloquear] = useState(true)
  return (
    <div className="flex flex-col gap-3 pt-1">
      <fieldset>
        <legend className="mb-1.5 text-label text-muted-foreground">O que aconteceu?</legend>
        <div className="flex flex-col gap-2">
          {MOTIVOS.map((m) => (
            <label
              key={m.valor}
              className={cn(
                'flex min-h-12 cursor-pointer items-center gap-3 rounded-campo border px-3 text-body has-focus-visible:ring-2 has-focus-visible:ring-ring',
                motivo === m.valor ? 'border-primary bg-primary/10 font-semibold' : 'border-border',
              )}
            >
              <input
                type="radio"
                name="motivo"
                className="size-4.5 accent-primary"
                checked={motivo === m.valor}
                onChange={() => setMotivo(m.valor)}
              />
              {m.rotulo}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-campo bg-card-2 px-3">
        <span className="flex-1 text-body font-semibold">Bloquear também</span>
        <Switch checked={bloquear} onCheckedChange={setBloquear} />
      </label>
      <Button
        size="lg"
        disabled={!motivo || ocupado}
        onClick={() => motivo && aoEnviar(motivo, bloquear)}
      >
        Enviar denúncia
      </Button>
    </div>
  )
}
