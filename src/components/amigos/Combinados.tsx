import { CalendarCheck, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { type DadosJuntos, useAcaoJuntos } from '@/app/useJuntos'
import { useVisualCapi } from '@/app/useMissoes'
import { Confirmar } from '@/components/shared/Confirmar'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { dispensarJuntos } from '@/db/juntos'
import { academiaDeAgora } from '@/dominio/academias'
import type { Amigo } from '@/dominio/amigos'
import { agora, hojeISO, somarDias } from '@/dominio/datas'
import {
  asHoras,
  bonusQueValem,
  type Combinado,
  diaDoCombinado,
  DIAS_PARA_COMBINAR,
  erroDoOnde,
  faseDoCombinado,
  horaCurta,
  horasPara,
  horaSugerida,
  ONDE_MAX,
  ondeSugerido,
} from '@/dominio/juntos'
import { reagendarCombinados } from '@/nativo/lembretes'
import {
  notificacoesNativas,
  pedirPermissaoDeNotificar,
  temPermissaoDeNotificar,
} from '@/nativo/notificacoes'
import { ErroAmigos, nuvemAmigos } from '@/nuvem/amigos'
import { Campo } from '@/pages/entrada/componentes'
import { useUi } from '@/store/ui'
import { CapiParada } from './PecasAmigo'

const SELETOR =
  'h-12 w-full rounded-campo border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

const detalhes = (c: Combinado, hoje: string) =>
  [diaDoCombinado(c.data, hoje), horaCurta(c.hora), c.onde].filter(Boolean).join(', ')

interface PropsCombinado {
  combinado: Combinado
  amigo: Amigo
  hoje: string
}

export function SecaoCombinados({ dados }: { dados: DadosJuntos }) {
  const { hoje } = dados
  const visiveis = dados.combinados.filter(({ item }) => faseDoCombinado(item, hoje) !== 'passou')
  if (!visiveis.length) return null
  return (
    <section className="cartao px-4 pt-4" aria-labelledby="titulo-combinados">
      <h2 id="titulo-combinados" className="text-heading">
        Combinados
      </h2>
      <ul className="divide-y divide-border">
        {visiveis.map(({ item, amigo }) => {
          const props = { combinado: item, amigo, hoje }
          const fase = faseDoCombinado(item, hoje)
          return (
            <li key={item.id} className="py-4">
              {fase === 'recebido' && <Recebido {...props} />}
              {fase === 'enviado' && <Enviado {...props} />}
              {fase === 'marcado' && <Marcado {...props} />}
              {fase === 'feito' && <TreinaramJuntos combinado={item} amigo={amigo} dados={dados} />}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function AvisoPrivado({ apelido }: { apelido?: string }) {
  return (
    <p className="text-label font-normal text-muted-foreground">
      Se os dois treinarem, o Bora conta para os dois. Se só um treinar, ninguém fica sabendo por
      aqui.{apelido && ` ${apelido} só vê quando abrir o Bora.`}
    </p>
  )
}

function LigarLembretes() {
  const [falta, setFalta] = useState(false)
  useEffect(() => {
    if (notificacoesNativas()) void temPermissaoDeNotificar().then((tem) => setFalta(!tem))
  }, [])
  if (!falta) return null
  return (
    <Button
      variant="secondary"
      onClick={() =>
        void pedirPermissaoDeNotificar().then((deu) => {
          setFalta(!deu)
          if (deu) void reagendarCombinados().catch(() => undefined)
          else toast.error('Permita as notificações nas configurações do Android.')
        })
      }
    >
      Ligar lembretes
    </Button>
  )
}

function Recebido({ combinado, amigo, hoje }: PropsCombinado) {
  const { ocupado, fazer } = useAcaoJuntos('combinado')
  const responder = (aceita: boolean) => async () => {
    if (aceita && hojeISO() > combinado.data) throw new ErroAmigos('tarde')
    await nuvemAmigos().responderCombinado(combinado.id, aceita)
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <CapiParada pessoa={amigo} tamanho={56} />
        <p className="min-w-0 text-body font-semibold text-balance">
          {amigo.apelido} te chamou: {detalhes(combinado, hoje)}
        </p>
      </div>
      <AvisoPrivado />
      <LigarLembretes />
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          disabled={ocupado}
          aria-label={`Não vai dar, convite de ${amigo.apelido}`}
          onClick={() => void fazer(responder(false), 'Tudo bem, fica para outra.')}
        >
          Não vai dar
        </Button>
        <Button
          disabled={ocupado}
          aria-label={`Topar o treino com ${amigo.apelido}`}
          onClick={() => void fazer(responder(true), 'Treino combinado!')}
        >
          Topar
        </Button>
      </div>
    </div>
  )
}

function Enviado({ combinado, amigo, hoje }: PropsCombinado) {
  const { ocupado, fazer } = useAcaoJuntos('combinado')
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-body font-semibold">Esperando {amigo.apelido}</p>
        <p className="text-label font-normal text-muted-foreground">
          {maiuscula(detalhes(combinado, hoje))}
        </p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        disabled={ocupado}
        aria-label={`Cancelar o convite para ${amigo.apelido}`}
        onClick={() =>
          void fazer(() => nuvemAmigos().cancelarCombinado(combinado.id), 'Convite cancelado.')
        }
      >
        Cancelar
      </Button>
    </div>
  )
}

function Marcado({ combinado, amigo, hoje }: PropsCombinado) {
  const { ocupado, fazer } = useAcaoJuntos('combinado')
  const [confirmando, setConfirmando] = useState(false)
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-primary/12 text-accent-text">
        <CalendarCheck className="size-6" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-body font-semibold text-balance">
          Com {amigo.apelido}, {diaDoCombinado(combinado.data, hoje)} {asHoras(combinado.hora)}
        </p>
        {combinado.onde && (
          <p className="text-label font-normal text-muted-foreground">{combinado.onde}</p>
        )}
      </div>
      <Button
        variant="ghost"
        size="sm"
        disabled={ocupado}
        aria-label={`Cancelar o treino com ${amigo.apelido}`}
        onClick={() => setConfirmando(true)}
      >
        Cancelar
      </Button>
      <Confirmar
        aberto={confirmando}
        aoFechar={() => setConfirmando(false)}
        aoConfirmar={() =>
          void fazer(() => nuvemAmigos().cancelarCombinado(combinado.id), 'Treino cancelado.')
        }
        titulo={`Cancelar o treino com ${amigo.apelido}?`}
        descricao="Ele some para os dois."
        confirmar="Cancelar treino"
        cancelar="Voltar"
      />
    </div>
  )
}

export function TreinaramJuntos({
  combinado,
  amigo,
  dados,
}: {
  combinado: Combinado
  amigo: Amigo
  dados: DadosJuntos
}) {
  const { nome, estagio, itens } = useVisualCapi()
  const bonus = bonusQueValem(dados.perfil.bonusJuntos).find((b) => b.id === combinado.id)
  return (
    <div className="flex items-start gap-3">
      <div className="flex shrink-0 items-end -space-x-5">
        <CapiParada pessoa={{ apelido: 'Você', capi: nome, estagio, visual: itens }} tamanho={64} />
        <CapiParada pessoa={amigo} tamanho={64} />
      </div>
      <div className="min-w-0 flex-1 self-center">
        <p className="text-label text-muted-foreground">Com {amigo.apelido}</p>
        <p className="text-body font-semibold text-balance">
          Vocês dois treinaram!{' '}
          {bonus && <span className="whitespace-nowrap">+{bonus.moedas} moedas</span>}
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="-mt-2 -mr-3"
        aria-label={`Fechar o treino com ${amigo.apelido}`}
        onClick={() => void dispensarJuntos(combinado.id)}
      >
        <X aria-hidden />
      </Button>
    </div>
  )
}

interface PropsFolha {
  aberta: boolean
  aoFechar: () => void
  amigo: Amigo
  dados: DadosJuntos
}

export function FolhaCombinar(props: PropsFolha) {
  return (
    <Folha
      aberta={props.aberta}
      aoFechar={props.aoFechar}
      titulo={`Combinar com ${props.amigo.apelido}`}
    >
      {props.aberta && <NovoCombinado {...props} />}
    </Folha>
  )
}

function NovoCombinado({ amigo, dados, aoFechar }: PropsFolha) {
  const { ocupado, fazer } = useAcaoJuntos('combinado')
  const preferida = useUi((s) => s.lembreteHora)
  const [abertaEm] = useState(agora)
  const hoje = hojeISO(abertaEm)
  const dias = Array.from({ length: DIAS_PARA_COMBINAR + 1 }, (_, i) => somarDias(hoje, i)).filter(
    (dia) => horasPara(dia, abertaEm).length,
  )
  const [data, setData] = useState(dias[0])
  const [escolhida, setEscolhida] = useState(preferida)
  const [onde, setOnde] = useState(() =>
    ondeSugerido(academiaDeAgora(dados.perfil, dados.sessoes)?.nome),
  )
  const [erro, setErro] = useState<string | null>(null)
  const campoOnde = useRef<HTMLInputElement>(null)
  const horas = horasPara(data, abertaEm)
  const hora = horaSugerida(escolhida, horas)!

  async function chamar(e: FormEvent) {
    e.preventDefault()
    const problema = erroDoOnde(onde)
    setErro(problema)
    if (problema) return campoOnde.current?.focus()
    const deu = await fazer(async () => {
      if (!horasPara(data, agora()).includes(hora)) throw new ErroAmigos('tarde')
      await nuvemAmigos().combinar(amigo.uid, { data, hora, onde: onde.trim() || null }, hojeISO())
    }, 'Convite enviado.')
    if (deu) aoFechar()
  }

  return (
    <form className="flex flex-col gap-3 pt-1" onSubmit={(e) => void chamar(e)} noValidate>
      <Campo rotulo="Dia">
        <select className={SELETOR} value={data} onChange={(e) => setData(e.target.value)}>
          {dias.map((dia) => (
            <option key={dia} value={dia}>
              {maiuscula(diaDoCombinado(dia, hoje))}
            </option>
          ))}
        </select>
      </Campo>
      <Campo rotulo="Hora">
        <select
          className={`${SELETOR} tabular-nums`}
          value={hora}
          onChange={(e) => setEscolhida(e.target.value)}
        >
          {horas.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
      </Campo>
      <Campo rotulo="Onde (opcional)" erro={erro ?? undefined}>
        <input
          ref={campoOnde}
          className={SELETOR}
          name="onde"
          value={onde}
          onChange={(e) => setOnde(e.target.value)}
          maxLength={ONDE_MAX}
          autoComplete="off"
          aria-invalid={!!erro}
        />
      </Campo>
      <AvisoPrivado apelido={amigo.apelido} />
      <LigarLembretes />
      <Button type="submit" size="lg" disabled={ocupado}>
        Chamar {amigo.apelido}
      </Button>
    </form>
  )
}
