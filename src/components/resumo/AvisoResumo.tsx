import { CalendarHeart, X } from 'lucide-react'
import { useId } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { marcarResumoVisto } from '@/db/repositorios'
import { nomeDoMes } from '@/dominio/datas'
import { resumoParaAvisar } from '@/dominio/resumoMes'
import { retrospectivaParaAvisar } from '@/dominio/retrospectiva'
import type { DataISO, Perfil, Sessao } from '@/tipos'

interface Props {
  perfil: Perfil
  sessoes: Sessao[]
  hoje: DataISO
}

export function AvisoResumo({ perfil, sessoes, hoje }: Props) {
  const mes = resumoParaAvisar(sessoes, perfil.resumosVistos ?? [], hoje)
  if (!mes) return null
  return (
    <Aviso
      titulo={`Seu resumo de ${nomeDoMes(`${mes}-01`)} chegou`}
      para={`/resumo/${mes}`}
      aoVer={() => void marcarResumoVisto(mes)}
      rotuloFechar="Dispensar aviso do resumo"
      aoFechar={() => void marcarResumoVisto(mes)}
    />
  )
}

export function AvisoRetrospectiva({ perfil, sessoes, hoje }: Props) {
  const ano = retrospectivaParaAvisar(sessoes, perfil.resumosVistos ?? [], hoje)
  if (!ano) return null
  return (
    <Aviso
      titulo={`Sua retrospectiva de ${ano} está pronta`}
      detalhe={hoje.startsWith(String(ano)) ? 'Com os seus números até agora.' : undefined}
      para={`/retrospectiva/${ano}`}
      rotuloFechar="Dispensar aviso da retrospectiva"
      aoFechar={() => void marcarResumoVisto(String(ano))}
    />
  )
}

function Aviso(props: {
  titulo: string
  detalhe?: string
  para: string
  aoVer?: () => void
  rotuloFechar: string
  aoFechar: () => void
}) {
  const navigate = useNavigate()
  const id = useId()
  return (
    <section className="cartao flex items-center gap-3 p-3" aria-labelledby={id}>
      <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-primary text-primary-foreground">
        <CalendarHeart className="size-6" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 id={id} className="text-body font-semibold text-balance">
          {props.titulo}
        </h2>
        {props.detalhe && <p className="text-label text-muted-foreground">{props.detalhe}</p>}
      </div>
      <Button
        onClick={() => {
          props.aoVer?.()
          navigate(props.para)
        }}
      >
        Ver
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="-mr-1"
        aria-label={props.rotuloFechar}
        onClick={props.aoFechar}
      >
        <X aria-hidden />
      </Button>
    </section>
  )
}
