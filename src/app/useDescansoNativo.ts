import { App } from '@capacitor/app'
import { useEffect } from 'react'
import { agora } from '@/dominio/datas'
import { descansoNativo } from '@/nativo/descanso'
import { notificacoesNativas } from '@/nativo/notificacoes'
import { useDescanso } from '@/store/descanso'
import { useUi } from '@/store/ui'

export const TITULO_DESCANSO = 'Descanso'
export const TITULO_FIM = 'Descanso acabou'

function opcoesAtuais() {
  const s = useDescanso.getState()
  if (s.fimEm === null) return null
  return {
    fimEm: s.fimEm,
    titulo: TITULO_DESCANSO,
    texto: s.aviso?.texto ?? '',
    fimTitulo: TITULO_FIM,
    fimTexto: s.aviso?.fimTexto ?? '',
    sessaoId: s.sessaoId ?? '',
  }
}

export async function mostrarDescansoAtual(): Promise<void> {
  const opcoes = opcoesAtuais()
  if (opcoes && useUi.getState().descansoBloqueio) await descansoNativo().mostrar(opcoes)
}

export function useDescansoNativo(): void {
  useEffect(() => {
    if (!notificacoesNativas()) return
    const plugin = descansoNativo()
    const ignorar = () => undefined

    const desligar = useDescanso.subscribe((s, antes) => {
      if (s.fimEm === null) {
        if (antes.fimEm !== null) void plugin.encerrar().catch(ignorar)
        return
      }
      if (!useUi.getState().descansoBloqueio) return
      if (antes.fimEm === null || s.sessaoId !== antes.sessaoId) {
        void mostrarDescansoAtual().catch(ignorar)
      } else if (s.fimEm !== antes.fimEm) {
        void plugin.atualizar({ fimEm: s.fimEm }).catch(ignorar)
      }
    })

    const desligarPreferencia = useUi.subscribe((s, antes) => {
      if (!s.descansoBloqueio && antes.descansoBloqueio) void plugin.encerrar().catch(ignorar)
    })

    async function conferir() {
      const local = useDescanso.getState()
      if (local.fimEm === null || !useUi.getState().descansoBloqueio) return
      const { fimEm } = await plugin.estado()
      if (fimEm === null) {
        if (local.fimEm > agora().getTime()) local.encerrar()
      } else local.definirFim(fimEm)
    }

    const ouvintes = [
      plugin.addListener('acao', ({ tipo }) => {
        const estado = useDescanso.getState()
        if (tipo === 'somar30') estado.somar(30)
        else estado.encerrar()
      }),
      App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) void conferir().catch(ignorar)
      }),
    ]

    return () => {
      desligar()
      desligarPreferencia()
      for (const o of ouvintes) void o.then((h) => h.remove())
    }
  }, [])
}
