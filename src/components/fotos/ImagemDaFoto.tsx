import { useEffect, useState } from 'react'
import { dataDaFoto, NOME_DA_POSE } from '@/dominio/fotos'
import { cn } from '@/lib/utils'
import { enderecoDaFoto } from '@/nativo/fotos'
import type { Foto } from '@/tipos'

export const descricaoDaFoto = (foto: Foto) =>
  `${NOME_DA_POSE[foto.pose]}, ${dataDaFoto(foto.data)}`

interface Props {
  foto: Foto
  mini?: boolean
  decorativa?: boolean
  className?: string
}

export function ImagemDaFoto({ foto, mini = false, decorativa = false, className }: Props) {
  const [pronta, setPronta] = useState<{ chave: string; url: string } | null>(null)
  const chave = `${foto.id}-${mini}`

  useEffect(() => {
    let vivo = true
    enderecoDaFoto(foto.id, mini).then(
      (url) => vivo && setPronta({ chave, url }),
      () => undefined,
    )
    return () => {
      vivo = false
    }
  }, [foto.id, mini, chave])

  if (pronta?.chave !== chave) return <span className={cn('block bg-card-2', className)} />
  return (
    <img
      src={pronta.url}
      width={foto.largura}
      height={foto.altura}
      alt={decorativa ? '' : descricaoDaFoto(foto)}
      loading={mini ? 'lazy' : undefined}
      draggable={false}
      className={className}
    />
  )
}
