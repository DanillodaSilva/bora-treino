import { App } from '@capacitor/app'
import { useEffect } from 'react'
import { db } from '@/db/banco'
import { apagarPassos, gravarPassos, importarPesos } from '@/db/saude'
import { agora, hojeISO, somarDias } from '@/dominio/datas'
import { DIAS_SAUDE, INTERVALO_LEITURA_MS, lerPesosDesde } from '@/dominio/saude'
import { saude } from '@/nativo/saude'
import { useSaude } from '@/store/saude'
import { useUi } from '@/store/ui'

const conectado = () => {
  const { estado, permissao } = useSaude.getState()
  return estado === 'disponivel' && (permissao.peso || permissao.passos)
}

async function conferir(): Promise<void> {
  const { estado } = await saude().disponibilidade()
  const permissao =
    estado === 'disponivel' ? await saude().temPermissao() : { peso: false, passos: false }
  useSaude.setState({ estado, permissao })
}

export async function lerSaude(): Promise<void> {
  if (useSaude.getState().lendo || !(await db.perfil.get('perfil'))) return
  useSaude.setState({ lendo: true })
  try {
    const instante = agora()
    const { permissao } = useSaude.getState()
    if (permissao.peso) {
      const desde = lerPesosDesde(useUi.getState().saudeLidaEm, instante).toISOString()
      const { pesos } = await saude().lerPesos({ desde, ate: instante.toISOString() })
      await importarPesos(pesos)
    }
    if (permissao.passos) {
      const hoje = hojeISO(instante)
      const desde = somarDias(hoje, 1 - DIAS_SAUDE)
      const { passos } = await saude().lerPassosPorDia({ desde, ate: hoje })
      await gravarPassos(passos, instante.toISOString())
    }
    useUi.setState({ saudeLidaEm: instante.toISOString() })
  } finally {
    useSaude.setState({ lendo: false })
  }
}

export async function atualizarSaude(): Promise<void> {
  await conferir()
  const { saudeLigada, saudeLidaEm } = useUi.getState()
  if (!saudeLigada || !conectado()) return
  const passou = saudeLidaEm ? agora().getTime() - Date.parse(saudeLidaEm) : Infinity
  if (passou >= 0 && passou < INTERVALO_LEITURA_MS) return
  await lerSaude()
}

export async function conectarSaude(): Promise<boolean> {
  useSaude.setState({ permissao: await saude().pedirPermissao() })
  if (!conectado()) return false
  useUi.setState({ saudeLigada: true, saudeLidaEm: null })
  await lerSaude()
  return true
}

export async function desconectarSaude(): Promise<void> {
  useUi.setState({ saudeLigada: false, saudeLidaEm: null })
  await apagarPassos()
  await saude().abrirConfiguracoes()
}

export function useSaudeLigada(): boolean {
  const ligada = useUi((s) => s.saudeLigada)
  const { estado, permissao } = useSaude()
  return ligada && estado === 'disponivel' && (permissao.peso || permissao.passos)
}

export function useLeituraSaude(): void {
  useEffect(() => {
    const atualizar = () => void atualizarSaude().catch(() => undefined)
    atualizar()
    const ouvinte = App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) atualizar()
    })
    return () => void ouvinte.then((h) => h.remove())
  }, [])
}
