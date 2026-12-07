import { useEffect, useState } from 'react'
import { agora } from '@/dominio/datas'

export function useAgora(intervaloMs = 30000): Date {
  const [t, setT] = useState(() => agora())
  useEffect(() => {
    const id = setInterval(() => setT(agora()), intervaloMs)
    return () => clearInterval(id)
  }, [intervaloMs])
  return t
}
