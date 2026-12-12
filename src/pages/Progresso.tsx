import { ChevronRight, Dumbbell } from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Barras } from '@/components/graficos/Barras'
import { MapaConstancia } from '@/components/graficos/MapaConstancia'
import { Mini } from '@/components/graficos/Mini'
import { COR } from '@/components/graficos/tema'
import { PainelMusculos } from '@/components/musculos/PainelMusculos'
import { CartaoNumero } from '@/components/shared/CartaoNumero'
import { Vazio } from '@/components/shared/Vazio'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  useFichaAtiva,
  useHistorico,
  usePerfil,
  type FichaCompleta,
  type Historico,
} from '@/db/consultas'
import { dataCurta, hojeISO } from '@/dominio/datas'
import { destaquesCargas, frequenciaSemanal, mapaConstancia } from '@/dominio/estatisticas'
import { semanasSeguidas } from '@/dominio/semanas'
import { fmtInteiro, fmtVolume } from '@/dominio/formatos'
import {
  historicoPorChave,
  textoDaMelhor,
  variacaoPct,
  type PontoExercicio,
} from '@/dominio/progressao'
import { useAgora } from '@/lib/useAgora'
import type { DataISO, Perfil } from '@/tipos'
import { PainelCorpo } from './Corpo'

const ABAS = ['musculos', 'cargas', 'corpo', 'constancia'] as const
type Aba = (typeof ABAS)[number]

export default function Progresso() {
  const perfil = usePerfil()
  const ficha = useFichaAtiva()
  const historico = useHistorico()
  const hoje = hojeISO(useAgora())
  const [busca, setBusca] = useSearchParams()
  const aba: Aba = ABAS.find((a) => a === busca.get('aba')) ?? 'musculos'

  if (!perfil || ficha === undefined || !historico)
    return <main className="min-h-dvh bg-background" aria-busy="true" />

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pt-[max(20px,env(safe-area-inset-top))] pb-28">
      <h1 className="mb-3 text-title">Progresso</h1>
      <Tabs value={aba} onValueChange={(v) => setBusca({ aba: v }, { replace: true })}>
        <TabsList className="grid h-12 w-full grid-cols-4 rounded-botao bg-card-2 p-1">
          <TabsTrigger value="musculos" className="h-full min-w-0 rounded-campo px-1 text-label">
            Músculos
          </TabsTrigger>
          <TabsTrigger value="cargas" className="h-full min-w-0 rounded-campo px-1 text-label">
            Cargas
          </TabsTrigger>
          <TabsTrigger value="corpo" className="h-full min-w-0 rounded-campo px-1 text-label">
            Corpo
          </TabsTrigger>
          <TabsTrigger value="constancia" className="h-full min-w-0 rounded-campo px-1 text-label">
            Constância
          </TabsTrigger>
        </TabsList>
        <TabsContent value="musculos" className="mt-2">
          <PainelMusculos perfil={perfil} ficha={ficha} historico={historico} hoje={hoje} />
        </TabsContent>
        <TabsContent value="cargas" className="mt-2">
          <Cargas ficha={ficha} historico={historico} hoje={hoje} />
        </TabsContent>
        <TabsContent value="corpo" className="mt-2">
          <PainelCorpo perfil={perfil} hoje={hoje} />
        </TabsContent>
        <TabsContent value="constancia" className="mt-2">
          <Constancia perfil={perfil} ficha={ficha} historico={historico} hoje={hoje} />
        </TabsContent>
      </Tabs>
    </main>
  )
}

interface ItemExercicio {
  chave: string
  nome: string
  valores: number[]
  variacao: number | null
  ultimo: string | undefined
  sessoes: number
}

function valorDoPonto(p: PontoExercicio): number | null {
  if (p.formato === 'tempo') return p.segundos ?? null
  return p.formato === 'corpo' ? (p.reps ?? null) : p.e1rm
}

function textoDoPonto(p: PontoExercicio, e1rm: number | undefined): string | undefined {
  if (p.formato) {
    const { cargaKg, reps = null, ajusteKg, segundos } = p
    const daSerie =
      p.formato === 'corpo' ? { cargaKg: null, reps, ajusteKg } : { cargaKg, reps, segundos }
    return `Última: ${textoDaMelhor(daSerie)}`
  }
  return e1rm === undefined ? undefined : `1RM est. ${fmtInteiro(e1rm)} kg`
}

function Cargas({
  ficha,
  historico,
  hoje,
}: {
  ficha: FichaCompleta | null
  historico: Historico
  hoje: DataISO
}) {
  const navigate = useNavigate()
  const { destaques, itens } = useMemo(() => {
    const porChave = historicoPorChave(historico.sessoes, historico.series)
    const datas = new Map(
      historico.sessoes.filter((s) => s.status === 'concluida').map((s) => [s.id, s.data]),
    )
    const datasRecorde = [...porChave.values()].flatMap((pts) =>
      pts.filter((p) => p.recorde).map((p) => p.data),
    )
    const destaques = destaquesCargas(
      historico.sessoes,
      historico.series,
      datas,
      datasRecorde,
      hoje,
    )

    const nomes = new Map<string, string>()
    const daFicha: string[] = []
    for (const t of ficha?.treinos ?? []) {
      for (const e of ficha?.exercicios[t.id] ?? []) {
        if (nomes.has(e.chave)) continue
        nomes.set(e.chave, e.nome)
        daFicha.push(e.chave)
      }
    }
    const ultimaData = (c: string) => porChave.get(c)?.at(-1)?.data ?? ''
    const antigos = [...porChave.keys()]
      .filter((c) => !nomes.has(c))
      .sort((a, b) => ultimaData(b).localeCompare(ultimaData(a)))
    for (const s of historico.series) if (!nomes.has(s.chave)) nomes.set(s.chave, s.nomeExercicio)

    const itens: ItemExercicio[] = [...daFicha, ...antigos].map((chave) => {
      const pts = porChave.get(chave) ?? []
      const ultimo = pts.at(-1)
      const valores = pts.flatMap((p) => valorDoPonto(p) ?? [])
      return {
        chave,
        nome: nomes.get(chave) ?? chave,
        valores: valores.slice(-12),
        variacao: ultimo?.formato ? null : variacaoPct(pts),
        ultimo: ultimo && textoDoPonto(ultimo, valores.at(-1)),
        sessoes: pts.length,
      }
    })
    return { destaques, itens, daFicha: daFicha.length }
  }, [ficha, historico, hoje])

  return (
    <div className="flex flex-col gap-3">
      <section className="grid grid-cols-2 gap-2" aria-label="Destaques">
        <CartaoNumero rotulo="Treinos" valor={fmtInteiro(destaques.treinos)} />
        <CartaoNumero
          rotulo="Recordes no mês"
          valor={destaques.recordesMes}
          destaque={destaques.recordesMes > 0 ? 'recorde' : undefined}
        />
        <CartaoNumero
          className="col-span-2"
          rotulo="Volume das últimas 4 semanas"
          valor={fmtVolume(destaques.volume4s)}
        />
      </section>

      {itens.length ? (
        <section className="cartao flex flex-col p-1.5" aria-label="Exercícios">
          <ul className="flex flex-col">
            {itens.map((it) => (
              <li key={it.chave} className="border-t border-border first:border-t-0">
                <button
                  type="button"
                  onClick={() => navigate(`/progresso/exercicio/${encodeURIComponent(it.chave)}`)}
                  className="flex min-h-16 w-full items-center gap-3 rounded-campo px-2.5 py-2 text-left"
                >
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-body font-semibold">{it.nome}</span>
                    <span className="tabular block text-label text-muted-foreground">
                      {it.variacao !== null ? (
                        <span className={it.variacao > 0 ? 'text-sucesso' : undefined}>
                          {it.variacao > 0 ? '+' : ''}
                          {it.variacao}% desde o início
                        </span>
                      ) : it.ultimo ? (
                        it.ultimo
                      ) : it.sessoes ? (
                        `${it.sessoes} ${it.sessoes === 1 ? 'treino' : 'treinos'}`
                      ) : (
                        'Sem registros ainda'
                      )}
                    </span>
                  </span>
                  <Mini valores={it.valores} />
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="cartao">
          <Vazio
            titulo="Nada para mostrar ainda"
            texto="Registre seus treinos e a evolução de cada exercício aparece aqui."
            icone={<Dumbbell className="size-8" aria-hidden />}
          />
        </section>
      )}
    </div>
  )
}

function Constancia({
  perfil,
  ficha,
  historico,
  hoje,
}: {
  perfil: Perfil
  ficha: FichaCompleta | null
  historico: Historico
  hoje: DataISO
}) {
  const dados = useMemo(() => {
    const desde = hojeISO(new Date(perfil.criadoEm))
    const treinos = ficha?.treinos ?? []
    const seguidas = semanasSeguidas(historico.sessoes, perfil.diasPorSemana, hoje)
    return {
      semanas: frequenciaSemanal(historico.sessoes, hoje, 12).map((w) => ({
        rotulo: dataCurta(w.inicio),
        dias: w.dias,
      })),
      mapa: mapaConstancia(historico.sessoes, treinos, hoje, 16, desde, perfil.trocasDeDia),
      atual: seguidas.semanas,
      maior: seguidas.maior,
    }
  }, [perfil, ficha, historico, hoje])

  const semanas = (n: number) => (n === 1 ? 'semana' : 'semanas')

  return (
    <div className="flex flex-col gap-3">
      <section className="grid grid-cols-2 gap-2" aria-label="Sequências">
        <CartaoNumero rotulo="Sequência atual" valor={dados.atual} unidade={semanas(dados.atual)} />
        <CartaoNumero
          rotulo="Maior sequência"
          valor={dados.maior}
          unidade={semanas(dados.maior)}
          destaque={dados.maior > 0 ? 'recorde' : undefined}
        />
      </section>

      <section className="cartao flex flex-col gap-2 p-3" aria-labelledby="titulo-semanas">
        <h2 id="titulo-semanas" className="px-1 text-heading">
          Dias treinados por semana
        </h2>
        <Barras
          titulo="Dias treinados por semana nas últimas 12 semanas"
          dados={dados.semanas}
          series={[{ chave: 'dias', nome: 'Dias treinados', cor: COR.serie1 }]}
          formatar={(v) => String(v)}
          meta={{ valor: perfil.diasPorSemana, rotulo: `Meta ${perfil.diasPorSemana}` }}
          rotuloDica={(r) => `Semana de ${r}`}
        />
      </section>

      <section className="cartao flex flex-col gap-2 p-3" aria-labelledby="titulo-mapa">
        <h2 id="titulo-mapa" className="px-1 text-heading">
          Mapa de constância
        </h2>
        <p className="px-1 text-label text-muted-foreground">Últimas 16 semanas</p>
        <MapaConstancia dias={dados.mapa} />
      </section>
    </div>
  )
}
