import { Store, X } from 'lucide-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { temporadaEm } from '@/dominio/temporadas'
import { useUi } from '@/store/ui'
import type { DataISO } from '@/tipos'

export function AvisoTemporada({ hoje }: { hoje: DataISO }) {
  const navigate = useNavigate()
  const aviso = useUi((s) => s.avisoTemporada)
  const marcar = useUi((s) => s.marcarAvisoTemporada)
  const temporada = temporadaEm(hoje)
  const chave = temporada && `${temporada.id}-${temporada.edicao}`
  const novo = !!chave && aviso?.chave !== chave

  useEffect(() => {
    if (novo) marcar({ chave, dia: hoje, fechado: false })
  }, [novo, chave, hoje, marcar])

  if (!temporada || !chave) return null
  if (!novo && (aviso?.fechado || aviso?.dia !== hoje)) return null
  const fechar = () => marcar({ chave, dia: hoje, fechado: true })

  return (
    <section
      className="cartao flex items-center gap-3 p-3"
      aria-labelledby="titulo-aviso-temporada"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-primary text-primary-foreground">
        <Store className="size-6" aria-hidden />
      </span>
      <h2
        id="titulo-aviso-temporada"
        className="min-w-0 flex-1 text-body font-semibold text-balance"
      >
        A temporada de {temporada.nome} chegou à loja
      </h2>
      <Button
        onClick={() => {
          fechar()
          navigate('/loja')
        }}
      >
        Ver
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="-mr-1"
        aria-label="Dispensar aviso da temporada"
        onClick={fechar}
      >
        <X aria-hidden />
      </Button>
    </section>
  )
}
