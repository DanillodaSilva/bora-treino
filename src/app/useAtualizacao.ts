import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useMedalhasNovas } from '@/app/useMissoes'
import { sessaoEmAndamento } from '@/db/repositorios'
import { avisar, temNova } from '@/dominio/atualizacao'
import { hojeISO } from '@/dominio/datas'
import { useAgora } from '@/lib/useAgora'
import { buscarSePrecisar, useAtualizacao } from '@/store/atualizacao'
import { useUi } from '@/store/ui'

export function useBuscaDeAtualizacao(): void {
  useEffect(() => {
    void buscarSePrecisar()
    if (!Capacitor.isNativePlatform()) return
    const ouvinte = App.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) return
      void buscarSePrecisar()
      void useAtualizacao.getState().voltouAoApp()
    })
    return () => void ouvinte.then((h) => h.remove())
  }, [])
}

export function useTemAtualizacao(): boolean {
  return temNova(useUi((s) => s.consultaAtualizacao))
}

export function useTreinoEmAndamento(): boolean | undefined {
  return useLiveQuery(async () => !!(await sessaoEmAndamento()), [])
}

export function useAvisoDeAtualizacao(): void {
  const { pathname } = useLocation()
  const hoje = hojeISO(useAgora(60_000))
  const consulta = useUi((s) => s.consultaAtualizacao)
  const avisadaEm = useUi((s) => s.atualizacaoAvisadaEm)
  const retomar = useUi((s) => s.retomarAtualizacao)
  const aberta = useAtualizacao((s) => s.aberta)
  const emAndamento = useTreinoEmAndamento()
  const medalhas = useMedalhasNovas()
  const livre = emAndamento === false && medalhas?.length === 0 && !aberta
  const volta = retomar && temNova(consulta)
  const mostrar =
    livre && (volta || avisar(consulta, { avisadaEm, hoje, emAndamento, rota: pathname }))
  useEffect(() => {
    if (!mostrar) return
    useUi.setState({ atualizacaoAvisadaEm: hoje, retomarAtualizacao: false })
    useAtualizacao.getState().abrir()
  }, [mostrar, hoje])
}
