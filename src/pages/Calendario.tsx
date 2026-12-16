import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarioMes } from '@/components/shared/CalendarioMes'
import { CartaoNumero } from '@/components/shared/CartaoNumero'
import { FolhaDia } from '@/components/shared/FolhaDia'
import { Vazio } from '@/components/shared/Vazio'
import { Button } from '@/components/ui/button'
import { useFichaAtiva, useHistorico, usePerfil, type FichaCompleta } from '@/db/consultas'
import { definirTreinoDoDia } from '@/db/repositorios'
import { hojeISO, inicioMes, NOMES_DIAS, nomeMes, somarMeses } from '@/dominio/datas'
import { diasTreinados, resumoDoMes } from '@/dominio/estatisticas'
import { semanasSeguidas } from '@/dominio/semanas'
import { fmtPct } from '@/dominio/formatos'
import { useAgora } from '@/lib/useAgora'
import { cn } from '@/lib/utils'
import type { DataISO, DiaSemana } from '@/tipos'

const SEMANA: DiaSemana[] = [1, 2, 3, 4, 5, 6, 7]

const LEGENDA = [
  { rotulo: 'Feito', classe: 'bg-dia-feito' },
  { rotulo: 'Planejado', classe: 'border-[1.5px] border-dia-planejado' },
  { rotulo: 'Não feito', classe: 'border-[1.5px] border-dashed border-dia-perdido' },
]

export default function Calendario() {
  const perfil = usePerfil()
  const ficha = useFichaAtiva()
  const historico = useHistorico()
  const hoje = hojeISO(useAgora())
  const [mes, setMes] = useState(() => inicioMes(hoje))
  const [direcao, setDirecao] = useState(0)
  const [diaAberto, setDiaAberto] = useState<DataISO | null>(null)

  const treinos = useMemo(() => ficha?.treinos ?? [], [ficha])
  const sessoes = useMemo(() => historico?.sessoes ?? [], [historico])
  const series = useMemo(() => historico?.series ?? [], [historico])
  const treinados = useMemo(() => diasTreinados(sessoes), [sessoes])
  const trocas = perfil?.trocasDeDia
  const desde = perfil ? hojeISO(new Date(perfil.criadoEm)) : undefined
  const doMes = useMemo(
    () => resumoDoMes(sessoes, treinos, mes, hoje, desde, trocas),
    [sessoes, treinos, mes, hoje, desde, trocas],
  )
  const semanas = useMemo(
    () => semanasSeguidas(sessoes, perfil?.diasPorSemana ?? 3, hoje).semanas,
    [sessoes, perfil, hoje],
  )

  function mudarMes(delta: number) {
    setDirecao(delta)
    setMes((m) => somarMeses(m, delta))
  }

  const mesAtual = inicioMes(hoje)
  const noMesAtual = mes === mesAtual

  if (perfil === undefined || ficha === undefined || historico === undefined)
    return <main className="min-h-dvh bg-background" aria-busy="true" />

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pt-[max(20px,env(safe-area-inset-top))] pb-28">
      <h1 className="mb-3 text-title">Calendário</h1>

      <section className="cartao flex flex-col gap-2 p-3" aria-label="Mês">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Mês anterior"
            onClick={() => mudarMes(-1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <h2 className="flex-1 text-center text-heading" aria-live="polite">
            {nomeMes(mes)}
          </h2>
          <Button variant="ghost" size="icon" aria-label="Próximo mês" onClick={() => mudarMes(1)}>
            <ChevronRight aria-hidden />
          </Button>
        </div>
        <CalendarioMes
          mes={mes}
          direcao={direcao}
          hoje={hoje}
          desde={desde}
          treinados={treinados}
          treinos={treinos}
          trocas={trocas}
          aoSelecionar={setDiaAberto}
          aoMudarMes={mudarMes}
        />
        <div className="flex items-center gap-3 px-1 pt-1">
          <ul className="flex flex-1 flex-wrap gap-x-3 gap-y-1" aria-label="Legenda">
            {LEGENDA.map((l) => (
              <li
                key={l.rotulo}
                className="flex items-center gap-1.5 text-micro text-muted-foreground"
              >
                <span className={cn('size-3 rounded-full', l.classe)} aria-hidden />
                {l.rotulo}
              </li>
            ))}
          </ul>
          {!noMesAtual && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setDirecao(mes < mesAtual ? 1 : -1)
                setMes(mesAtual)
              }}
            >
              Hoje
            </Button>
          )}
        </div>
      </section>

      <section
        className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-2"
        aria-label="Resumo do mês"
      >
        <CartaoNumero rotulo="Treinos no mês" valor={doMes.treinos} />
        <CartaoNumero
          rotulo="Aderência"
          valor={doMes.aderencia === null ? '–' : fmtPct(doMes.aderencia)}
        />
        <CartaoNumero
          rotulo="Sequência"
          valor={semanas}
          unidade={semanas === 1 ? 'semana' : 'semanas'}
        />
      </section>

      {ficha ? <SemanaDaFicha completa={ficha} /> : <SemFicha />}

      <FolhaDia
        data={diaAberto}
        hoje={hoje}
        sessoes={sessoes}
        series={series}
        treinos={treinos}
        exercicios={ficha?.exercicios ?? {}}
        trocas={trocas}
        perfil={perfil}
        aoFechar={() => setDiaAberto(null)}
      />
    </main>
  )
}

function SemanaDaFicha({ completa }: { completa: FichaCompleta }) {
  const { ficha, treinos } = completa
  return (
    <section className="cartao mt-3 flex flex-col p-3" aria-labelledby="titulo-semana">
      <h2 id="titulo-semana" className="px-1 pb-1 text-heading">
        Semana da ficha
      </h2>
      <p className="px-1 pb-2 text-label text-muted-foreground">
        Escolha o treino de cada dia. Muda os dias da ficha ativa.
      </p>
      <ul className="flex flex-col">
        {SEMANA.map((dia) => {
          const atual = [...treinos]
            .sort((a, b) => a.ordem - b.ordem)
            .find((t) => t.dias.includes(dia))
          const id = `dia-${dia}`
          return (
            <li
              key={dia}
              className="flex min-h-14 items-center gap-3 border-t border-border px-1 first:border-t-0"
            >
              <label htmlFor={id} className="w-20 text-body font-semibold">
                {NOMES_DIAS[dia].longo}
              </label>
              <select
                id={id}
                value={atual?.id ?? ''}
                onChange={(e) => void definirTreinoDoDia(ficha.id, dia, e.target.value || null)}
                className={cn(
                  'h-12 min-w-0 flex-1 rounded-campo border border-input bg-card px-3 text-body outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  !atual && 'text-muted-foreground',
                )}
              >
                <option value="">Descanso</option>
                {treinos.map((t) => (
                  <option key={t.id} value={t.id}>
                    Treino {t.letra} · {t.nome}
                  </option>
                ))}
              </select>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function SemFicha() {
  const navigate = useNavigate()
  return (
    <section className="cartao mt-3">
      <Vazio
        titulo="Sem ficha ativa"
        texto="Monte ou importe uma ficha para planejar a semana."
        icone={<CalendarDays className="size-8" aria-hidden />}
      >
        <Button onClick={() => navigate('/ficha')}>Ver ficha</Button>
      </Vazio>
    </section>
  )
}
