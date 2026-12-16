import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useFotos } from '@/app/useFotos'
import { Button } from '@/components/ui/button'
import type { DataISO } from '@/tipos'
import { FolhaAdicionarFoto } from './FolhaAdicionarFoto'
import { GradeDeFotos } from './GradeDeFotos'

export function CartaoFotos({ hoje }: { hoje: DataISO }) {
  const navigate = useNavigate()
  const fotos = useFotos()
  const [adicionando, setAdicionando] = useState(false)
  if (!fotos) return null

  return (
    <section className="cartao flex flex-col gap-3 p-4" aria-labelledby="titulo-fotos">
      <div className="-my-1 flex min-h-12 items-center justify-between gap-2">
        <h2 id="titulo-fotos" className="text-heading">
          Fotos de evolução
        </h2>
        {fotos.length > 0 && (
          <Button
            variant="ghost"
            className="-mr-3 text-accent-text"
            onClick={() => navigate('/corpo/fotos')}
          >
            Ver todas
          </Button>
        )}
      </div>
      {fotos.length ? (
        <GradeDeFotos
          fotos={fotos.slice(0, 3)}
          aoTocar={(f) => navigate(`/corpo/fotos?foto=${f.id}`)}
        />
      ) : (
        <p className="text-body text-muted-foreground">
          Se quiser, guarde fotos para comparar depois. Elas ficam só neste celular.
        </p>
      )}
      <Button variant="secondary" onClick={() => setAdicionando(true)}>
        <Plus aria-hidden /> Adicionar foto
      </Button>
      <FolhaAdicionarFoto aberta={adicionando} hoje={hoje} aoFechar={() => setAdicionando(false)} />
    </section>
  )
}
