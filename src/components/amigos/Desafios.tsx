import { useState } from 'react'
import { type DadosJuntos, useAcaoJuntos } from '@/app/useJuntos'
import { Confirmar } from '@/components/shared/Confirmar'
import { Folha } from '@/components/shared/Folha'
import { Segmentado } from '@/components/shared/Segmentado'
import { Button } from '@/components/ui/button'
import type { Amigo } from '@/dominio/amigos'
import { diaEMes, hojeISO } from '@/dominio/datas'
import {
  type Desafio,
  faseDoDesafio,
  metaNoDesafio,
  proximaSegunda,
  SEMANAS_DESAFIO,
} from '@/dominio/juntos'
import { ITENS_DA_DUPLA, podePegar } from '@/dominio/loja'
import { ErroAmigos, nuvemAmigos } from '@/nuvem/amigos'
import { EmAndamento, Terminado } from './DesafioEmCurso'
import { CapiParada } from './PecasAmigo'

const semanas = (n: number) => `${n}\u00a0${n === 1 ? 'semana' : 'semanas'}`
const dias = (n: number) => `${n}\u00a0${n === 1 ? 'dia' : 'dias'}`

interface PropsDesafio {
  desafio: Desafio
  amigo: Amigo
  hoje: string
}

export function SecaoDesafios({ dados }: { dados: DadosJuntos }) {
  const { hoje } = dados
  const visiveis = dados.desafios.filter(({ item }) => faseDoDesafio(item, hoje) !== 'vencido')
  if (!visiveis.length) return null
  const { compras = [], desafiosCumpridos } = dados.perfil
  const temItem = ITENS_DA_DUPLA.some(
    (i) => !compras.includes(i.id) && podePegar(i, [], hoje, desafiosCumpridos),
  )
  return (
    <section className="cartao px-4 pt-4" aria-labelledby="titulo-desafios">
      <h2 id="titulo-desafios" className="text-heading">
        Desafios
      </h2>
      <ul className="divide-y divide-border">
        {visiveis.map(({ item, amigo }) => {
          const props = { desafio: item, amigo, hoje }
          const fase = faseDoDesafio(item, hoje)
          return (
            <li key={item.id} className="py-4">
              {fase === 'recebido' && <Recebido {...props} />}
              {fase === 'enviado' && <Enviado {...props} />}
              {fase === 'marcado' && <Marcado {...props} />}
              {fase === 'andamento' && <EmAndamento {...props} dados={dados} />}
              {fase === 'terminado' && <Terminado {...props} dados={dados} temItem={temItem} />}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Recebido({ desafio, amigo }: PropsDesafio) {
  const { ocupado, fazer } = useAcaoJuntos('desafio')
  const responder = (aceita: boolean) => async () => {
    if (aceita && hojeISO() >= desafio.inicio) throw new ErroAmigos('tarde')
    await nuvemAmigos().responderDesafio(desafio.id, aceita)
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <CapiParada pessoa={amigo} tamanho={56} />
        <div className="min-w-0">
          <p className="text-body font-semibold text-balance">
            {amigo.apelido} te desafiou por {semanas(desafio.semanas)}
          </p>
          <p className="text-label font-normal text-muted-foreground">
            Começa na segunda, {diaEMes(desafio.inicio)}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          disabled={ocupado}
          aria-label={`Agora não, desafio de ${amigo.apelido}`}
          onClick={() => void fazer(responder(false), 'Tudo bem, fica para outra.')}
        >
          Agora não
        </Button>
        <Button
          disabled={ocupado}
          aria-label={`Topar o desafio de ${amigo.apelido}`}
          onClick={() => void fazer(responder(true), 'Desafio aceito. Bora!')}
        >
          Topar
        </Button>
      </div>
    </div>
  )
}

function Enviado({ desafio, amigo }: PropsDesafio) {
  const { ocupado, fazer } = useAcaoJuntos('desafio')
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-body font-semibold">Esperando {amigo.apelido}</p>
        <p className="text-label font-normal text-muted-foreground">
          Desafio de {semanas(desafio.semanas)}
        </p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        disabled={ocupado}
        aria-label={`Cancelar o desafio para ${amigo.apelido}`}
        onClick={() =>
          void fazer(() => nuvemAmigos().sairDoDesafio(desafio.id), 'Desafio cancelado.')
        }
      >
        Cancelar
      </Button>
    </div>
  )
}

function Marcado({ desafio, amigo }: PropsDesafio) {
  return (
    <div className="flex items-center gap-3">
      <CapiParada pessoa={amigo} tamanho={56} />
      <div className="min-w-0 flex-1">
        <p className="text-body font-semibold text-balance">
          Desafio com {amigo.apelido}, {semanas(desafio.semanas)}
        </p>
        <p className="text-label font-normal text-muted-foreground">
          Começa na segunda, {diaEMes(desafio.inicio)}
        </p>
      </div>
      <SairDoDesafio desafio={desafio} amigo={amigo} />
    </div>
  )
}

export function SairDoDesafio({ desafio, amigo }: Pick<PropsDesafio, 'desafio' | 'amigo'>) {
  const { ocupado, fazer } = useAcaoJuntos('desafio')
  const [confirmando, setConfirmando] = useState(false)
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        disabled={ocupado}
        aria-label={`Sair do desafio com ${amigo.apelido}`}
        onClick={() => setConfirmando(true)}
      >
        Sair
      </Button>
      <Confirmar
        aberto={confirmando}
        aoFechar={() => setConfirmando(false)}
        aoConfirmar={() =>
          void fazer(() => nuvemAmigos().sairDoDesafio(desafio.id), 'Você saiu do desafio.')
        }
        titulo={`Sair do desafio com ${amigo.apelido}?`}
        descricao="Ele acaba para os dois."
        confirmar="Sair"
        cancelar="Ficar"
      />
    </>
  )
}

interface PropsFolha {
  aberta: boolean
  aoFechar: () => void
  amigo: Amigo
}

export function FolhaDesafiar(props: PropsFolha & { minhaMeta: number }) {
  return (
    <Folha
      aberta={props.aberta}
      aoFechar={props.aoFechar}
      titulo={`Desafiar ${props.amigo.apelido}`}
    >
      {props.aberta && <NovoDesafio {...props} />}
    </Folha>
  )
}

function NovoDesafio({ amigo, minhaMeta, aoFechar }: PropsFolha & { minhaMeta: number }) {
  const [quantas, setQuantas] = useState('2')
  const { ocupado, fazer } = useAcaoJuntos('desafio')
  const hoje = hojeISO()
  return (
    <div className="flex flex-col gap-4 pt-1">
      <div className="flex flex-col gap-1.5">
        <span className="text-label" aria-hidden>
          Quantas semanas?
        </span>
        <Segmentado
          rotulo="Quantas semanas?"
          opcoes={SEMANAS_DESAFIO.map((n) => ({ valor: String(n), rotulo: String(n) }))}
          valor={quantas}
          aoMudar={setQuantas}
        />
      </div>
      <div className="flex flex-col gap-1 rounded-campo bg-card-2 p-3">
        <p className="text-body font-semibold">
          Começa na segunda, {diaEMes(proximaSegunda(hoje))}
        </p>
        <p className="text-body">
          Cada um cumpre a própria meta: você {dias(metaNoDesafio(minhaMeta))}, {amigo.apelido}{' '}
          {dias(metaNoDesafio(amigo.meta ?? 2))} por semana.
        </p>
      </div>
      <p className="text-label font-normal text-muted-foreground">
        {amigo.apelido} só vê quando abrir o Bora.
      </p>
      <Button
        size="lg"
        disabled={ocupado}
        onClick={() =>
          void fazer(
            () => nuvemAmigos().desafiar(amigo.uid, Number(quantas), hoje),
            'Desafio enviado.',
          ).then((deu) => deu && aoFechar())
        }
      >
        Mandar desafio
      </Button>
    </div>
  )
}
