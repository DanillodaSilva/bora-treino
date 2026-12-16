import { ChevronRight, Settings2, UserPlus, WifiOff } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { molaSuave } from '@/app/movimento'
import { atualizarAmigos, useAmigos } from '@/app/useAmigos'
import { useJuntos } from '@/app/useJuntos'
import { SecaoCombinados } from '@/components/amigos/Combinados'
import { SecaoDesafios } from '@/components/amigos/Desafios'
import { EntradaAmigos } from '@/components/amigos/EntradaAmigos'
import { FolhaAjustes, FolhaConvidar, FolhaPedido } from '@/components/amigos/FolhasAmigos'
import { CapiParada, PontosSemana, SeloHoje, Sequencia } from '@/components/amigos/PecasAmigo'
import { Vazio } from '@/components/shared/Vazio'
import { Button } from '@/components/ui/button'
import { usePerfil } from '@/db/consultas'
import {
  type Amigo,
  extrairCodigo,
  ordenarAmigos,
  textoAtualizado,
  textoSemana,
} from '@/dominio/amigos'
import { useAgora } from '@/lib/useAgora'
import { mensagemAmigos, nuvemAmigos } from '@/nuvem/amigos'

export default function Amigos() {
  const perfil = usePerfil()
  const { guardado, erro, atualizar } = useAmigos()
  const juntos = useJuntos()
  const instante = useAgora(30_000)
  const [params, setParams] = useSearchParams()
  const [folha, setFolha] = useState<'convidar' | 'ajustes' | null>(null)
  const convite = extrairCodigo(params.get('convite') ?? '')
  const cartao = guardado?.cartao ?? null

  function abrirConvite(codigo: string | null) {
    setFolha(null)
    setParams(codigo ? { convite: codigo } : {}, { replace: true })
  }

  const lista = guardado?.lista ?? []
  const amigos = ordenarAmigos(lista.filter((a) => a.situacao === 'amigo'))
  const recebidos = lista.filter((a) => a.situacao === 'recebido')
  const enviados = lista.filter((a) => a.situacao === 'enviado')
  const carregando = !perfil || guardado === undefined || (guardado === null && !erro)

  return (
    <main
      className="mx-auto min-h-dvh max-w-lg bg-background px-4 pt-[max(20px,env(safe-area-inset-top))] pb-28"
      aria-busy={carregando}
    >
      <div className="mb-3 flex items-center gap-2">
        <h1 className="flex-1 text-title">Amigos</h1>
        {cartao && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Ajustes de Amigos"
            className="-my-2 -mr-2"
            onClick={() => setFolha('ajustes')}
          >
            <Settings2 aria-hidden />
          </Button>
        )}
      </div>

      {erro && (
        <div
          role="status"
          className="mb-3 flex items-center gap-2 rounded-campo bg-card-2 py-2 pr-1 pl-3"
        >
          <WifiOff className="size-5 shrink-0 text-aviso" aria-hidden />
          <p className="min-w-0 flex-1 text-label">
            {erro}
            {cartao && (
              <span className="block font-normal text-muted-foreground">
                {textoAtualizado(guardado?.em ?? null, instante)}
              </span>
            )}
          </p>
          <Button variant="ghost" size="sm" onClick={() => void atualizar()}>
            Tentar
          </Button>
        </div>
      )}

      {perfil && guardado && !cartao && <EntradaAmigos perfil={perfil} convidado={!!convite} />}

      {cartao && (
        <div className="flex flex-col gap-3">
          {juntos && <SecaoDesafios dados={juntos} />}
          {juntos && <SecaoCombinados dados={juntos} />}
          {recebidos.length > 0 && (
            <section className="cartao p-4" aria-labelledby="titulo-pedidos">
              <h2 id="titulo-pedidos" className="text-heading">
                {recebidos.length === 1 ? 'Pedido de amizade' : 'Pedidos de amizade'}
              </h2>
              <ul className="divide-y divide-border">
                {recebidos.map((a) => (
                  <PedidoRecebido key={a.uid} amigo={a} />
                ))}
              </ul>
            </section>
          )}

          {amigos.length > 0 ? (
            <>
              <ul className="flex flex-col gap-2">
                {amigos.map((a) => (
                  <ItemAmigo key={a.uid} amigo={a} />
                ))}
              </ul>
              <Button size="lg" onClick={() => setFolha('convidar')}>
                <UserPlus aria-hidden /> Adicionar amigo
              </Button>
            </>
          ) : (
            <section className="cartao p-2">
              <Vazio
                titulo="Chame alguém para treinar"
                texto="Mande o convite pelo WhatsApp. Quando a pessoa aceitar, ela aparece aqui."
                icone={<UserPlus className="size-9" aria-hidden />}
              >
                <Button size="lg" onClick={() => setFolha('convidar')}>
                  Adicionar amigo
                </Button>
              </Vazio>
            </section>
          )}

          {enviados.length > 0 && (
            <section aria-labelledby="titulo-enviados" className="px-1 pt-1">
              <h2 id="titulo-enviados" className="text-label text-muted-foreground">
                Esperando resposta
              </h2>
              <ul>
                {enviados.map((a) => (
                  <PedidoEnviado key={a.uid} amigo={a} />
                ))}
              </ul>
            </section>
          )}
          <FolhaConvidar
            aberta={folha === 'convidar'}
            aoFechar={() => setFolha(null)}
            codigo={cartao.codigo}
            aoUsarCodigo={abrirConvite}
          />
          <FolhaAjustes
            aberta={folha === 'ajustes'}
            aoFechar={() => setFolha(null)}
            cartao={cartao}
          />
          <FolhaPedido codigo={convite} aoFechar={() => abrirConvite(null)} />
        </div>
      )}
    </main>
  )
}

function ItemAmigo({ amigo }: { amigo: Amigo }) {
  return (
    <motion.li whileTap={{ scale: 0.98 }} transition={molaSuave}>
      <Link
        to={`/amigos/${amigo.uid}`}
        className="cartao flex items-center gap-3 py-2 pr-3 pl-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <CapiParada pessoa={amigo} tamanho={72} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 truncate text-heading">{amigo.apelido}</p>
            {amigo.treinouHoje && <SeloHoje />}
          </div>
          <PontosSemana dias={amigo.dias ?? 0} meta={amigo.meta ?? 1} />
          <p className="tabular text-label font-normal text-muted-foreground">
            {textoSemana(amigo.dias ?? 0, amigo.meta ?? 1)}
          </p>
          <Sequencia amigo={amigo} />
        </div>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </motion.li>
  )
}

function useAcao() {
  const [ocupado, setOcupado] = useState(false)
  async function fazer(acao: () => Promise<void>, pronto: string) {
    setOcupado(true)
    try {
      await acao()
      toast.success(pronto)
      await atualizarAmigos()
    } catch (e) {
      toast.error(mensagemAmigos(e))
    } finally {
      setOcupado(false)
    }
  }
  return { ocupado, fazer }
}

function PedidoRecebido({ amigo }: { amigo: Amigo }) {
  const { ocupado, fazer } = useAcao()
  return (
    <li className="flex flex-col gap-2 py-3 last:pb-0">
      <div className="flex items-center gap-3">
        <CapiParada pessoa={amigo} tamanho={56} />
        <div className="min-w-0">
          <p className="truncate text-body font-semibold">{amigo.apelido}</p>
          <p className="truncate text-label font-normal text-muted-foreground">
            Capi: {amigo.capi}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          disabled={ocupado}
          aria-label={`Recusar ${amigo.apelido}`}
          onClick={() => void fazer(() => nuvemAmigos().remover(amigo.uid), 'Pedido recusado.')}
        >
          Recusar
        </Button>
        <Button
          disabled={ocupado}
          aria-label={`Aceitar ${amigo.apelido}`}
          onClick={() =>
            void fazer(
              () => nuvemAmigos().aceitar(amigo.uid),
              `Agora você e ${amigo.apelido} são amigos.`,
            )
          }
        >
          Aceitar
        </Button>
      </div>
    </li>
  )
}

function PedidoEnviado({ amigo }: { amigo: Amigo }) {
  const { ocupado, fazer } = useAcao()
  return (
    <li className="flex min-h-12 items-center gap-2">
      <span className="min-w-0 flex-1 truncate text-body">{amigo.apelido}</span>
      <Button
        variant="ghost"
        size="sm"
        disabled={ocupado}
        aria-label={`Cancelar pedido para ${amigo.apelido}`}
        onClick={() => void fazer(() => nuvemAmigos().remover(amigo.uid), 'Pedido cancelado.')}
      >
        Cancelar
      </Button>
    </li>
  )
}
