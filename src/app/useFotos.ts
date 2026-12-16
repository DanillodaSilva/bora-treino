import { Capacitor } from '@capacitor/core'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo } from 'react'
import { toast } from 'sonner'
import { fotosDaConta } from '@/db/fotos'
import { maisNovasPrimeiro } from '@/dominio/fotos'
import { apagarTemporarios, fotoInterrompida } from '@/nativo/camera'
import { apagarCopias } from '@/nativo/fotos'
import { useConta } from '@/nuvem/conta'
import type { Foto } from '@/tipos'

export const useContaDasFotos = () => useConta((c) => c.usuario?.uid ?? null)

export function useFotos(): Foto[] | undefined {
  const conta = useContaDasFotos()
  const fotos = useLiveQuery(() => fotosDaConta(conta), [conta])
  return useMemo(
    () => fotos && maisNovasPrimeiro(fotos.filter((f) => f.conta === conta)),
    [fotos, conta],
  )
}

export function useFotosAoAbrir(): void {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    void apagarCopias()
    if (!fotoInterrompida()) return
    void apagarTemporarios()
    toast('O celular fechou o Bora antes de guardar a foto. Tire de novo.', {
      action: {
        label: 'Abrir fotos',
        onClick: () =>
          void import('./router').then(({ router }) => router.navigate('/corpo/fotos')),
      },
    })
  }, [])
}
