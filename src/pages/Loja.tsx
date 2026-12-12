import { Check, Coins, Lock } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useMedalhas, useMissoes } from '@/app/useMissoes'
import { Capi } from '@/components/capi/Capi'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Button } from '@/components/ui/button'
import { useFichaAtiva, useHistorico, usePerfil } from '@/db/consultas'
import { comprarItem, equiparItem, usarItemDeMedalha } from '@/db/repositorios'
import { fmtInteiro } from '@/dominio/formatos'
import {
  ITENS_COMPRAVEIS,
  ITENS_DE_MEDALHA,
  itemPorId,
  NOMES_ENCAIXE,
  saldoDaLoja,
  visualValido,
} from '@/dominio/loja'
import { medalhaPorId } from '@/dominio/medalhas'
import { calcularMascote } from '@/dominio/mascote'
import { useAgora } from '@/lib/useAgora'
import { cn } from '@/lib/utils'
import { vibrar } from '@/nativo/vibrar'

function fmtMoedas(n: number): string {
  return `${fmtInteiro(n)} ${n === 1 ? 'moeda' : 'moedas'}`
}

export default function Loja() {
  const navigate = useNavigate()
  const perfil = usePerfil()
  const historico = useHistorico()
  const ficha = useFichaAtiva()
  const instante = useAgora()
  const [provando, setProvando] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const medalhas = useMedalhas()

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

  async function agir(fn: () => Promise<void>) {
    setOcupado(true)
    try {
      await fn()
    } finally {
      setOcupado(false)
    }
  }

  async function comprar() {
    if (!provado) return
    const resultado = await comprarItem(provado.id)
    if (resultado === 'comprado') {
      vibrar.sucesso()
      toast.success(`${provado.nome} é seu!`)
    } else if (resultado === 'sem-saldo') {
      toast.error('Moedas insuficientes')
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-32">
      <TopoPilha titulo="Loja" aoVoltar={voltar} />

      <section className="cartao mt-2 flex items-center gap-3 p-4" aria-label="Visual da mascote">
        <Capi
          estagio={mascote.estagio}
          humor="feliz"
          tamanho={128}
          nome={perfil.nomeMascote}
          itens={visual}
          className="-my-2 shrink-0"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="tabular flex items-center gap-1.5 text-heading">
            <Coins className="size-5 shrink-0 text-recorde" aria-hidden /> {fmtMoedas(saldo)}
          </p>
          <p className="text-label text-muted-foreground" aria-live="polite">
            {provado ? `Provando: ${provado.nome}` : 'Toque num item para provar.'}
          </p>
        </div>
      </section>

      <p className="mt-3 mb-2 text-label text-muted-foreground">
        Treino concluído, dias seguidos, meta da semana, cardio e missões dão moedas.
      </p>

      <ul className="grid grid-cols-2 gap-2">
        {ITENS_COMPRAVEIS.map((item) => {
          const comprado = compras.includes(item.id)
          const emUso = usando[item.encaixe] === item.id
          const falta = item.preco - saldo
          const estado = emUso
            ? 'Usando'
            : comprado
              ? 'Comprado'
              : falta > 0
                ? `Faltam ${fmtMoedas(falta)}`
                : fmtMoedas(item.preco)
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={provando === item.id}
                aria-label={`${item.nome}, ${NOMES_ENCAIXE[item.encaixe].toLowerCase()}, ${estado}`}
                onClick={() => setProvando(provando === item.id ? null : item.id)}
                className={cn(
                  'cartao flex w-full flex-col items-center gap-0.5 px-2 pt-1 pb-3 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  provando === item.id && 'ring-2 ring-primary',
                )}
              >
                <Capi
                  estagio={mascote.estagio}
                  humor="feliz"
                  tamanho={88}
                  itens={{ [item.encaixe]: item.id }}
                />
                <span className="text-label font-semibold">{item.nome}</span>
                <span className="tabular flex items-center gap-1 text-micro text-muted-foreground">
                  {emUso ? (
                    <Check className="size-3.5 text-sucesso" aria-hidden />
                  ) : comprado ? null : falta > 0 ? (
                    <Lock className="size-3 shrink-0" aria-hidden />
                  ) : (
                    <Coins className="size-3.5 text-recorde" aria-hidden />
                  )}
                  {estado}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <h2 className="mt-5 mb-1 text-heading">Exclusivos de medalha</h2>
      <p className="mb-2 text-label text-muted-foreground">
        Não estão à venda: cada um vem com uma medalha.
      </p>
      <ul className="grid grid-cols-2 gap-2">
        {ITENS_DE_MEDALHA.map((item) => {
          const medalha = medalhaPorId(item.medalha!)!
          const liberado = liberados.has(item.id)
          const emUso = usando[item.encaixe] === item.id
          const estado = emUso ? 'Usando' : liberado ? 'Liberado' : `Conquiste: ${medalha.nome}`
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={liberado ? provando === item.id : undefined}
                aria-label={`${item.nome}, ${NOMES_ENCAIXE[item.encaixe].toLowerCase()}, ${estado}`}
                onClick={() =>
                  liberado
                    ? setProvando(provando === item.id ? null : item.id)
                    : navigate(`/medalhas?m=${medalha.id}`)
                }
                className={cn(
                  'cartao flex h-full w-full flex-col items-center gap-0.5 px-2 pt-1 pb-3 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  provando === item.id && 'ring-2 ring-primary',
                )}
              >
                <Capi
                  estagio={mascote.estagio}
                  humor="feliz"
                  tamanho={88}
                  itens={{ [item.encaixe]: item.id }}
                  silhueta={!liberado}
                />
                <span className="text-label font-semibold">{item.nome}</span>
                <span className="flex items-center gap-1 text-micro text-muted-foreground">
                  {emUso ? (
                    <Check className="size-3.5 text-sucesso" aria-hidden />
                  ) : liberado ? null : (
                    <Lock className="size-3 shrink-0" aria-hidden />
                  )}
                  {estado}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {provado && (
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-lg px-4 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="cartao flex items-center gap-2 p-3 shadow-lg">
            <div className="min-w-0 flex-1">
              <p className="truncate text-label font-semibold">{provado.nome}</p>
              <p className="tabular text-micro text-muted-foreground">
                {NOMES_ENCAIXE[provado.encaixe]} ·{' '}
                {provado.medalha ? 'Exclusivo de medalha' : fmtMoedas(provado.preco)}
              </p>
            </div>
            {usando[provado.encaixe] === provado.id ? (
              <Button
                variant="secondary"
                disabled={ocupado}
                onClick={() => void agir(() => equiparItem(provado.encaixe, null))}
              >
                Tirar
              </Button>
            ) : provado.medalha ? (
              <Button
                disabled={ocupado}
                onClick={() => void agir(() => usarItemDeMedalha(provado.id))}
              >
                Usar
              </Button>
            ) : compras.includes(provado.id) ? (
              <Button
                disabled={ocupado}
                onClick={() => void agir(() => equiparItem(provado.encaixe, provado.id))}
              >
                Usar
              </Button>
            ) : (
              <Button
                disabled={ocupado || provado.preco > saldo}
                onClick={() => void agir(comprar)}
              >
                {provado.preco > saldo
                  ? `Faltam ${fmtInteiro(provado.preco - saldo)}`
                  : `Comprar por ${fmtInteiro(provado.preco)}`}
              </Button>
            )}
          </div>
        </div>
      )}
    </main>
  )
}
