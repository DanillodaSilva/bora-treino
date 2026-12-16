import { Coins } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useJuntos } from '@/app/useJuntos'
import { useMedalhas, useMissoes } from '@/app/useMissoes'
import { Capi } from '@/components/capi/Capi'
import { Cena, temCenario } from '@/components/capi/cenarios'
import { CartaoItem, type EstadoItem } from '@/components/loja/CartaoItem'
import { ProximaTemporada } from '@/components/loja/ProximaTemporada'
import { Folha } from '@/components/shared/Folha'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Button } from '@/components/ui/button'
import { useFichaAtiva, useHistorico, usePerfil } from '@/db/consultas'
import { comprarItem, equiparItem, pegarItem, usarItemDeMedalha } from '@/db/repositorios'
import { diaEMes, hojeISO } from '@/dominio/datas'
import { diasTreinados } from '@/dominio/estatisticas'
import { fmtInteiro } from '@/dominio/formatos'
import {
  CENARIOS,
  ITENS_COMPRAVEIS,
  ITENS_DA_DUPLA,
  ITENS_DE_MEDALHA,
  ITENS_DE_TEMPORADA,
  type ItemLoja,
  itemPorId,
  NOMES_ENCAIXE,
  podePegar,
  saldoDaLoja,
  visualValido,
} from '@/dominio/loja'
import { medalhaPorId } from '@/dominio/medalhas'
import { calcularMascote } from '@/dominio/mascote'
import { diasNaTemporada, proximaTemporada, temporadaEm } from '@/dominio/temporadas'
import { useAgora } from '@/lib/useAgora'
import { cn } from '@/lib/utils'
import { vibrar } from '@/nativo/vibrar'

function fmtMoedas(n: number): string {
  return `${fmtInteiro(n)} ${n === 1 ? 'moeda' : 'moedas'}`
}

const fmtDesafios = (n: number) => `${n} ${n === 1 ? 'desafio' : 'desafios'}`

export default function Loja() {
  const navigate = useNavigate()
  const perfil = usePerfil()
  const historico = useHistorico()
  const ficha = useFichaAtiva()
  const instante = useAgora()
  const [provando, setProvando] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const medalhas = useMedalhas()

  const temJuntos = !!useJuntos()
  const missoes = useMissoes()
  const mascote = useMemo(
    () =>
      calcularMascote({
        sessoes: historico?.sessoes ?? [],
        series: historico?.series ?? [],
        diasPorSemana: perfil?.diasPorSemana ?? 3,
        treinos: ficha?.treinos ?? [],
        trocas: perfil?.trocasDeDia,
        agora: instante,
        missoes: missoes?.recompensas,
      }),
    [historico, perfil?.diasPorSemana, ficha, instante, missoes, perfil?.trocasDeDia],
  )

  const voltar = () => (history.length > 1 ? navigate(-1) : navigate('/perfil'))

  if (!perfil || !historico) return <main className="min-h-dvh bg-background" aria-busy="true" />

  const compras = perfil.compras ?? []
  const conquistadas = new Set(medalhas?.filter((m) => m.conquistada).map((m) => m.id))
  const liberados = new Set(
    ITENS_DE_MEDALHA.filter((i) => compras.includes(i.id) || conquistadas.has(i.medalha!)).map(
      (i) => i.id,
    ),
  )
  const usando = visualValido(perfil.visual, compras)
  const saldo = saldoDaLoja(historico.sessoes, perfil.diasPorSemana, compras, missoes?.recompensas)
  const provado = itemPorId(provando ?? undefined)
  const visual = provado ? { ...usando, [provado.encaixe]: provado.id } : usando
  const provandoCenario = provado?.encaixe === 'cenario'
  const cumpridos = perfil.desafiosCumpridos ?? []
  const verDupla =
    temJuntos || cumpridos.length > 0 || ITENS_DA_DUPLA.some((i) => compras.includes(i.id))

  const { sessoes } = historico
  const hoje = hojeISO(instante)
  const treinados = diasTreinados(sessoes)
  const temporada = temporadaEm(hoje)
  const tem = (i: ItemLoja) => compras.includes(i.id)
  const daTemporada = ITENS_DE_TEMPORADA.filter((i) => i.temporada === temporada?.id)
  const deOutras = ITENS_DE_TEMPORADA.filter((i) => i.temporada !== temporada?.id)
  const paraPegar = deOutras.filter((i) => !tem(i) && podePegar(i, sessoes, hoje))
  const aVenda = [...ITENS_COMPRAVEIS, ...deOutras.filter(tem)]
  const temDupla = ITENS_DA_DUPLA.some((i) => !tem(i) && podePegar(i, sessoes, hoje, cumpridos))
  const diasFeitos = (i: ItemLoja) =>
    Math.min(i.diasTreino!, diasNaTemporada(i.temporada!, treinados, hoje))

  function estadoDe(item: ItemLoja): EstadoItem {
    if (usando[item.encaixe] === item.id) return { texto: 'Usando', icone: 'uso' }
    if (item.medalha) {
      return liberados.has(item.id)
        ? { texto: 'Liberado' }
        : { texto: `Conquiste: ${medalhaPorId(item.medalha)!.nome}`, icone: 'preso' }
    }
    if (tem(item)) {
      return { texto: item.diasTreino || item.desafios ? 'Liberado' : 'Comprado' }
    }
    if (item.desafios) {
      return podePegar(item, sessoes, hoje, cumpridos)
        ? { texto: 'Pegar', icone: 'presente' }
        : { texto: `${cumpridos.length} de ${fmtDesafios(item.desafios)}`, icone: 'preso' }
    }
    if (item.diasTreino) {
      return podePegar(item, sessoes, hoje)
        ? { texto: 'Pegar', icone: 'presente' }
        : { texto: `${diasFeitos(item)} de ${item.diasTreino} dias`, icone: 'preso' }
    }
    const falta = item.preco - saldo
    return falta > 0
      ? { texto: `Faltam ${fmtMoedas(falta)}`, icone: 'preso' }
      : { texto: fmtMoedas(item.preco), icone: 'moeda' }
  }

  function detalheDe(item: ItemLoja): string {
    if (item.medalha) return 'Exclusivo de medalha'
    if (item.diasTreino) return `Treine ${item.diasTreino} dias na temporada`
    if (item.desafios) return `Cumpra ${fmtDesafios(item.desafios)}`
    return fmtMoedas(item.preco)
  }

  const provar = (item: ItemLoja) => setProvando(provando === item.id ? null : item.id)

  async function agir(fn: () => Promise<void>) {
    setOcupado(true)
    try {
      await fn()
      if (provandoCenario) setProvando(null)
    } finally {
      setOcupado(false)
    }
  }

  async function comprar() {
    if (!provado) return
    const resultado = await comprarItem(provado.id)
    if (resultado === 'comprado') {
      vibrar.sucesso()
      toast.success(provandoCenario ? 'Cenário novo!' : `${provado.nome} é seu!`)
    } else if (resultado === 'sem-saldo') {
      toast.error('Moedas insuficientes')
    } else if (resultado === 'fora-da-temporada') {
      toast.error('Este item só é vendido na temporada')
    }
  }

  function botaoDe(item: ItemLoja) {
    if (usando[item.encaixe] === item.id) {
      return (
        <Button
          variant="secondary"
          disabled={ocupado}
          onClick={() => void agir(() => equiparItem(item.encaixe, null))}
        >
          Tirar
        </Button>
      )
    }
    if (item.medalha && !liberados.has(item.id)) {
      return (
        <Button variant="secondary" onClick={() => navigate(`/medalhas?m=${item.medalha}`)}>
          Ver medalha
        </Button>
      )
    }
    if (item.medalha || tem(item)) {
      return (
        <Button
          disabled={ocupado}
          onClick={() =>
            void agir(() =>
              item.medalha ? usarItemDeMedalha(item.id) : equiparItem(item.encaixe, item.id),
            )
          }
        >
          Usar
        </Button>
      )
    }
    if (item.diasTreino || item.desafios) {
      const faltam = item.desafios
        ? item.desafios - cumpridos.length
        : item.diasTreino! - diasFeitos(item)
      const oQueFalta = item.desafios
        ? fmtDesafios(faltam)
        : `${faltam} ${faltam === 1 ? 'dia' : 'dias'}`
      return (
        <Button
          disabled={ocupado || faltam > 0}
          onClick={() =>
            void agir(async () => {
              await pegarItem(item.id)
              vibrar.sucesso()
              toast.success(`${item.nome} é seu!`)
            })
          }
        >
          {faltam > 0 ? `${faltam === 1 ? 'Falta' : 'Faltam'} ${oQueFalta}` : 'Pegar'}
        </Button>
      )
    }
    return (
      <Button disabled={ocupado || item.preco > saldo} onClick={() => void agir(comprar)}>
        {item.preco > saldo
          ? `Faltam ${fmtInteiro(item.preco - saldo)}`
          : `Comprar por ${fmtInteiro(item.preco)}`}
      </Button>
    )
  }

  const grade = (itens: ItemLoja[]) => (
    <ul className="grid grid-cols-2 gap-2">
      {itens.map((item) => {
        const preso = !!item.medalha && !liberados.has(item.id) && item.encaixe !== 'cenario'
        return (
          <li key={item.id}>
            <CartaoItem
              item={item}
              estado={estadoDe(item)}
              estagio={mascote.estagio}
              roupa={usando}
              marcado={preso ? undefined : provando === item.id}
              silhueta={preso}
              aoTocar={() => (preso ? navigate(`/medalhas?m=${item.medalha}`) : provar(item))}
            />
          </li>
        )
      })}
    </ul>
  )

  const daDupla = verDupla && (
    <section className="mt-5" aria-labelledby="titulo-dupla">
      <h2 id="titulo-dupla" className="mb-1 text-heading">
        Itens da dupla
      </h2>
      <p className="mb-2 text-label text-muted-foreground">
        Não estão à venda: vêm com os desafios que você cumpre com amigos.
      </p>
      {grade(ITENS_DA_DUPLA)}
    </section>
  )

  const capi = (
    <Capi
      estagio={mascote.estagio}
      humor="feliz"
      tamanho={temCenario(usando.cenario) ? 168 : 128}
      nome={perfil.nomeMascote}
      itens={visual}
      className={temCenario(usando.cenario) ? 'relative' : '-my-2 shrink-0'}
    />
  )

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-32">
      <TopoPilha titulo="Loja" aoVoltar={voltar} />

      <section
        className={cn(
          'cartao mt-2 flex gap-3 overflow-hidden p-4',
          temCenario(usando.cenario) ? 'flex-col' : 'items-center',
        )}
        aria-label="Visual da mascote"
      >
        {temCenario(usando.cenario) ? (
          <Cena id={usando.cenario} className="-mx-4 -mt-4 h-[200px]">
            {capi}
          </Cena>
        ) : (
          capi
        )}
        <div className="flex min-w-0 flex-col gap-1">
          <p className="tabular flex items-center gap-1.5 text-heading">
            <Coins className="size-5 shrink-0 text-recorde" aria-hidden /> {fmtMoedas(saldo)}
          </p>
          <p className="text-label text-muted-foreground" aria-live="polite">
            {provado ? `Provando: ${provado.nome}` : 'Toque num item para provar.'}
          </p>
        </div>
      </section>

      {temporada ? (
        <section className="mt-5" aria-labelledby="titulo-temporada">
          <h2 id="titulo-temporada" className="mb-2 text-heading">
            {temporada.nome} · até {diaEMes(temporada.fim)}
          </h2>
          {grade(daTemporada)}
        </section>
      ) : (
        <ProximaTemporada temporada={proximaTemporada(hoje)} estagio={mascote.estagio} />
      )}
      {paraPegar.length > 0 && (
        <section className="mt-5" aria-labelledby="titulo-ganhou">
          <h2 id="titulo-ganhou" className="mb-2 text-heading">
            Você ganhou treinando
          </h2>
          {grade(paraPegar)}
        </section>
      )}

      {temDupla && daDupla}

      <h2 className="mt-5 mb-1 text-heading">Itens</h2>
      <p className="mb-2 text-label text-muted-foreground">
        Treino concluído, dias seguidos, meta da semana, cardio e missões dão moedas.
      </p>
      {grade(aVenda)}

      <div className="mt-5 mb-1 flex min-h-12 items-center justify-between gap-2">
        <h2 className="text-heading">Cenários</h2>
        {usando.cenario && (
          <Button
            variant="ghost"
            disabled={ocupado}
            onClick={() => void agir(() => equiparItem('cenario', null))}
          >
            Sem cenário
          </Button>
        )}
      </div>
      {grade(CENARIOS)}

      {!temDupla && daDupla}

      <h2 className="mt-5 mb-1 text-heading">Exclusivos de medalha</h2>
      <p className="mb-2 text-label text-muted-foreground">
        Não estão à venda: cada um vem com uma medalha.
      </p>
      {grade(ITENS_DE_MEDALHA.filter((i) => i.encaixe !== 'cenario'))}

      {provado && !provandoCenario && (
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-lg px-4 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="cartao flex items-center gap-2 p-3 shadow-lg">
            <div className="min-w-0 flex-1">
              <p className="truncate text-label font-semibold">{provado.nome}</p>
              <p className="tabular text-micro text-muted-foreground">
                {NOMES_ENCAIXE[provado.encaixe]} · {detalheDe(provado)}
              </p>
            </div>
            {botaoDe(provado)}
          </div>
        </div>
      )}

      <Folha
        aberta={provandoCenario}
        aoFechar={() => setProvando(null)}
        titulo={provado?.nome ?? ''}
        descricao={provado && detalheDe(provado)}
      >
        {provado && provandoCenario && (
          <div className="flex flex-col gap-4 pb-2">
            <Cena id={provado.id} className="h-[240px] rounded-card">
              <Capi
                estagio={mascote.estagio}
                humor="feliz"
                tamanho={200}
                nome={perfil.nomeMascote}
                itens={usando}
                className="relative"
              />
            </Cena>
            {botaoDe(provado)}
          </div>
        )}
      </Folha>
    </main>
  )
}
