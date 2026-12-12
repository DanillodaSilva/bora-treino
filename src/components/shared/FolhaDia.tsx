import { CalendarCheck, CalendarHeart, Check, ChevronRight, Play } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { registrarCheckin } from '@/db/repositorios'
import { dataPorExtenso, diferencaDias } from '@/dominio/datas'
import { fmtVolume } from '@/dominio/formatos'
import { agendaDaData } from '@/dominio/plano'
import { volume } from '@/dominio/progressao'
import { vibrar } from '@/nativo/vibrar'
import type { DataISO, Serie, Sessao, Treino, TrocaDeDia } from '@/tipos'
import { Folha } from './Folha'

export const DIAS_RETROATIVOS = 7

interface Props {
  data: DataISO | null
  hoje: DataISO
  sessoes: Sessao[]
  series: Serie[]
  treinos: Treino[]
  trocas?: TrocaDeDia[]
  aoFechar: () => void
}

function minutos(s: Sessao): number | null {
  if (!s.inicio || !s.fim) return null
  return Math.max(0, Math.round((new Date(s.fim).getTime() - new Date(s.inicio).getTime()) / 60000))
}

function resumo(s: Sessao, series: Serie[]): string {
  if (s.tipo === 'checkin') return 'Check-in'
  const feitas = series.filter((x) => x.sessaoId === s.id && x.feita)
  const partes = [`${feitas.length} ${feitas.length === 1 ? 'série' : 'séries'}`]
  const { volumeKg } = volume(feitas)
  if (volumeKg > 0) partes.push(fmtVolume(volumeKg))
  const min = minutos(s)
  if (min) partes.push(`${min} min`)
  return partes.join(' · ')
}

export function FolhaDia({ data, hoje, sessoes, series, treinos, trocas, aoFechar }: Props) {
  const navigate = useNavigate()
  const [marcando, setMarcando] = useState(false)
  const doDia = data ? sessoes.filter((s) => s.data === data) : []
  const concluidas = doDia.filter((s) => s.status === 'concluida')
  const andamento = doDia.find((s) => s.status === 'em_andamento')
  const planejado = data ? (agendaDaData(treinos, trocas, data)[0] ?? null) : null
  const atras = data ? diferencaDias(hoje, data) : 0
  const podeMarcar = data !== null && atras >= 0 && atras <= DIAS_RETROATIVOS && !concluidas.length

  async function marcar() {
    if (!data) return
    setMarcando(true)
    await registrarCheckin(data, planejado)
    vibrar.sucesso()
    toast.success(atras === 0 ? 'Treino de hoje marcado' : 'Dia marcado como treinado')
    setMarcando(false)
    aoFechar()
  }

  return (
    <Folha aberta={data !== null} aoFechar={aoFechar} titulo={data ? dataPorExtenso(data) : ''}>
      <div className="flex flex-col gap-2 pb-2">
        {concluidas.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              aoFechar()
              navigate(`/sessao/${s.id}/resumo`)
            }}
            className="flex min-h-16 items-center gap-3 rounded-campo bg-card-2 p-3 text-left"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-dia-feito text-primary-foreground">
              <Check className="size-4" strokeWidth={3} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body font-semibold">{s.nomeTreino}</span>
              <span className="tabular block truncate text-label text-muted-foreground">
                {resumo(s, series)}
              </span>
            </span>
            <span className="flex shrink-0 items-center text-label text-accent-text">
              Ver detalhes <ChevronRight className="size-4" aria-hidden />
            </span>
          </button>
        ))}

        {andamento && (
          <Button
            variant="secondary"
            onClick={() => {
              aoFechar()
              navigate(`/sessao/${andamento.id}`)
            }}
          >
            <Play aria-hidden /> Continuar {andamento.nomeTreino}
          </Button>
        )}

        {!concluidas.length && (
          <div className="flex items-center gap-3 rounded-campo bg-card-2 p-3">
            <CalendarHeart className="size-5 shrink-0 text-accent-text" aria-hidden />
            <span className="text-body">
              {planejado
                ? `Planejado: Treino ${planejado.letra} · ${planejado.nome}`
                : 'Dia de descanso'}
            </span>
          </div>
        )}

        {podeMarcar && !andamento && (
          <Button onClick={() => void marcar()} disabled={marcando}>
            <CalendarCheck aria-hidden /> Marcar como treinado
          </Button>
        )}

        {data && !concluidas.length && atras > DIAS_RETROATIVOS && (
          <p className="px-1 text-label text-muted-foreground">
            Dias com mais de {DIAS_RETROATIVOS} dias ficam só para leitura.
          </p>
        )}
      </div>
    </Folha>
  )
}
