import { CalendarHeart, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { marcarResumoVisto } from '@/db/repositorios'
import { nomeDoMes } from '@/dominio/datas'
import { resumoParaAvisar } from '@/dominio/resumoMes'
import type { DataISO, Perfil, Sessao } from '@/tipos'

interface Props {
  perfil: Perfil
  sessoes: Sessao[]
  hoje: DataISO
}

export function AvisoResumo({ perfil, sessoes, hoje }: Props) {
  const navigate = useNavigate()
  const mes = resumoParaAvisar(sessoes, perfil.resumosVistos ?? [], hoje)
  if (!mes) return null
  return (
    <section className="cartao flex items-center gap-3 p-3" aria-labelledby="titulo-aviso-resumo">
      <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-primary text-primary-foreground">
        <CalendarHeart className="size-6" aria-hidden />
      </span>
      <h2 id="titulo-aviso-resumo" className="min-w-0 flex-1 text-body font-semibold text-balance">
        Seu resumo de {nomeDoMes(`${mes}-01`)} chegou
      </h2>
      <Button
        onClick={() => {
          void marcarResumoVisto(mes)
          navigate(`/resumo/${mes}`)
        }}
      >
        Ver
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="-mr-1"
        aria-label="Dispensar aviso do resumo"
        onClick={() => void marcarResumoVisto(mes)}
      >
        <X aria-hidden />
      </Button>
    </section>
  )
}
