import { Capacitor } from '@capacitor/core'
import { CalendarX2, ChevronLeft, ChevronRight, Loader2, Send } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useDadosDoRelatorio, useRelatorio } from '@/app/useRelatorio'
import { Segmentado } from '@/components/shared/Segmentado'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Vazio } from '@/components/shared/Vazio'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { diaEMes } from '@/dominio/datas'
import {
  moverPeriodo,
  periodoDe,
  periodoInicial,
  textoDoPeriodo,
  type Relatorio as Dados,
  type SecoesDoRelatorio,
  type TipoPeriodo,
} from '@/dominio/relatorio'
import { salvarECompartilhar } from '@/nativo/arquivos'
import { cn } from '@/lib/utils'
import type { PaginaPronta } from '@/relatorio/previa'
import { useUi } from '@/store/ui'
import type { DataISO } from '@/tipos'

const TIPOS: { valor: TipoPeriodo; rotulo: string }[] = [
  { valor: 'semana', rotulo: 'Semana' },
  { valor: 'mes', rotulo: 'Mês' },
]

const SECOES: { secao: keyof SecoesDoRelatorio; rotulo: string }[] = [
  { secao: 'evolucao', rotulo: 'Evolução das cargas' },
  { secao: 'musculos', rotulo: 'Séries por músculo' },
  { secao: 'faltas', rotulo: 'Faltas e trocas' },
  { secao: 'peso', rotulo: 'Peso e anotações' },
]

const ESPERA = 300

interface Previa {
  bytes: Uint8Array
  paginas: PaginaPronta[]
}

function usePrevia(relatorio: Dados | null, secoes: SecoesDoRelatorio, largura: number) {
  const [previa, setPrevia] = useState<(Previa & { de: unknown }) | null>(null)
  const [falhou, setFalhou] = useState<unknown>(null)
  const chave = useMemo(() => ({ relatorio, secoes, largura }), [relatorio, secoes, largura])

  useEffect(() => {
    if (!chave.relatorio?.treinos.length || !chave.largura) return
    const { relatorio: r, secoes: s, largura: l } = chave
    let vivo = true
    const espera = setTimeout(async () => {
      try {
        const [{ gerarPdf }, { desenharPaginas, soltarPaginas }] = await Promise.all([
          import('@/relatorio/pdf'),
          import('@/relatorio/previa'),
        ])
        const bytes = await gerarPdf(r, s)
        if (!vivo) return
        const paginas = await desenharPaginas(bytes, l)
        if (vivo) setPrevia({ bytes, paginas, de: chave })
        else soltarPaginas(paginas)
      } catch {
        if (vivo) setFalhou(chave)
      }
    }, ESPERA)
    return () => {
      vivo = false
      clearTimeout(espera)
    }
  }, [chave])

  useEffect(() => {
    if (!previa) return
    return () => previa.paginas.forEach((p) => URL.revokeObjectURL(p.url))
  }, [previa])

  return { previa, emDia: previa?.de === chave, falhou: falhou === chave }
}

export default function Relatorio() {
  const navigate = useNavigate()
  const dados = useDadosDoRelatorio()
  const tipo = useUi((s) => s.relatorioTipo)
  const secoes = useUi((s) => s.relatorioSecoes)
  const [data, setData] = useState<DataISO | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [largura, setLargura] = useState(0)
  const area = useRef<HTMLDivElement>(null)

  const periodo = useMemo(() => {
    if (!dados) return null
    return data
      ? periodoDe(tipo, data, dados.hoje)
      : periodoInicial(tipo, dados.sessoes, dados.hoje)
  }, [dados, data, tipo])
  const primeira = useMemo(
    () =>
      dados?.sessoes
        .filter((s) => s.status === 'concluida')
        .reduce((menor, s) => (s.data < menor ? s.data : menor), dados.hoje),
    [dados],
  )
  const relatorio = useRelatorio(dados, periodo)
  const { previa, emDia, falhou } = usePrevia(relatorio, secoes, largura)

  useEffect(() => {
    if (area.current) setLargura(area.current.clientWidth)
  }, [dados])

  const voltar = () => (history.length > 1 ? navigate(-1) : navigate('/progresso'))

  if (!dados || !periodo || !relatorio || !primeira)
    return <main className="min-h-dvh bg-background" aria-busy="true" />

  const vazio = !relatorio.treinos.length
  const andar = (passos: number) => setData(moverPeriodo(periodo, passos, dados.hoje).inicio)

  async function mandar() {
    if (!previa || !emDia || !periodo || enviando) return
    setEnviando(true)
    try {
      const nome = `bora-relatorio-${periodo.inicio}-a-${periodo.fim}.pdf`
      const fim = await salvarECompartilhar(nome, previa.bytes)
      if (fim === 'baixado' && !Capacitor.isNativePlatform())
        toast.success('Relatório salvo nos downloads')
    } catch {
      toast.error('Não deu para mandar o relatório. Tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-32">
      <TopoPilha titulo="Relatório para o treinador" aoVoltar={voltar} />
      <div className="mt-2 flex flex-col gap-3">
        <Segmentado
          rotulo="Período do relatório"
          opcoes={TIPOS}
          valor={tipo}
          aoMudar={(relatorioTipo) => {
            setData(null)
            useUi.setState({ relatorioTipo })
          }}
        />
        <div className="cartao flex items-center gap-1 p-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={tipo === 'mes' ? 'Mês anterior' : 'Semana anterior'}
            disabled={periodo.inicio <= primeira}
            onClick={() => andar(-1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <p className="min-w-0 flex-1 text-center" aria-live="polite">
            <span className="block text-body font-semibold">{textoDoPeriodo(periodo)}</span>
            {periodo.emAndamento && (
              <span className="block text-label text-muted-foreground">
                até {diaEMes(dados.hoje)}
              </span>
            )}
          </p>
          <Button
            variant="ghost"
            size="icon"
            aria-label={tipo === 'mes' ? 'Próximo mês' : 'Próxima semana'}
            disabled={periodo.fim >= dados.hoje}
            onClick={() => andar(1)}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
        <section className="cartao px-4 py-1" aria-label="O que entra no relatório">
          <div className="flex flex-col divide-y divide-border">
            {SECOES.map(({ secao, rotulo }) => (
              <label key={secao} className="flex min-h-12 items-center gap-3">
                <span className="flex-1 text-body">{rotulo}</span>
                <Switch
                  checked={secoes[secao]}
                  onCheckedChange={(ligada) =>
                    useUi.setState({ relatorioSecoes: { ...secoes, [secao]: ligada } })
                  }
                />
              </label>
            ))}
          </div>
        </section>
        <section ref={area} aria-label="Prévia do PDF" aria-busy={!vazio && !emDia && !falhou}>
          {vazio ? (
            <div className="cartao">
              <Vazio
                titulo={tipo === 'mes' ? 'Nenhum treino neste mês.' : 'Nenhum treino nesta semana.'}
                icone={<CalendarX2 className="size-8" aria-hidden />}
              />
            </div>
          ) : falhou ? (
            <p className="cartao p-4 text-center text-body text-muted-foreground">
              Não deu para montar o relatório. Mude o período e tente de novo.
            </p>
          ) : previa ? (
            <ol
              className={cn(
                'flex flex-col gap-3 transition-opacity duration-150',
                !emDia && 'opacity-50',
              )}
            >
              {previa.paginas.map((p, i) => (
                <li key={p.url}>
                  <img
                    src={p.url}
                    width={p.largura}
                    height={p.altura}
                    alt={`Página ${i + 1} de ${previa.paginas.length} do relatório`}
                    className="h-auto w-full rounded-campo border border-border bg-white"
                  />
                </li>
              ))}
            </ol>
          ) : (
            <div role="status" className="cartao grid aspect-[210/297] place-items-center">
              <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
              <span className="sr-only">Montando a prévia…</span>
            </div>
          )}
        </section>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 bg-background/90 px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] backdrop-blur-md">
        <Button
          size="lg"
          className="mx-auto flex w-full max-w-lg"
          disabled={vazio || !emDia || enviando}
          aria-busy={enviando}
          onClick={() => void mandar()}
        >
          {enviando ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
          Mandar
        </Button>
      </div>
    </main>
  )
}
