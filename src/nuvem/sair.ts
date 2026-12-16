import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { HORA_PADRAO } from '@/dominio/lembretes'
import { descansoNativo } from '@/nativo/descanso'
import { cancelarCombinados, cancelarLembretes } from '@/nativo/lembretes'
import { registroRapido } from '@/nativo/registroRapido'
import { widgetNativo } from '@/nativo/widget'
import { useCronometroSerie } from '@/store/cronometroSerie'
import { useDescanso } from '@/store/descanso'
import { useUi } from '@/store/ui'
import { sairDoLogin } from './conta'
import { desligarNuvem, sincronizarAgora } from './motor'
import { contarPendentes } from './sincronizar'

export async function pendenciasAtuais(): Promise<number> {
  const estado = await db.sync.get('estado')
  return estado ? contarPendentes(db, estado) : 0
}

export type PreparoSaida = { pronto: true } | { pronto: false; pendentes: number }

export async function prepararSaida(aplicarFila: () => Promise<unknown>): Promise<PreparoSaida> {
  await aplicarFila().catch(() => undefined)
  if ((await pendenciasAtuais()) === 0) return { pronto: true }
  await sincronizarAgora()
  const pendentes = await pendenciasAtuais()
  return pendentes === 0 ? { pronto: true } : { pronto: false, pendentes }
}

async function descartarFila() {
  const plugin = registroRapido()
  const { pendentes } = await plugin.lerPendentes()
  if (pendentes.length) await plugin.confirmar({ ids: pendentes.map((e) => e.id) })
}

const UI_INICIAL = {
  tema: 'sistema',
  rapidoLigado: false,
  rapidoModo: 'andamento',
  dicaVolumeVista: false,
  descansoBloqueio: true,
  descansoPerguntadoEm: null,
  lembreteLigado: false,
  lembreteHora: HORA_PADRAO,
  lembreteDias: null,
  saudeLigada: false,
  saudeLidaEm: null,
  avisoFotosVisto: false,
  ultimaPose: 'frente',
} as const

export async function limparLocal(): Promise<void> {
  desligarNuvem()
  useDescanso.getState().encerrar()
  useCronometroSerie.getState().encerrar()
  await descansoNativo()
    .encerrar()
    .catch(() => undefined)
  await widgetNativo()
    .limpar()
    .catch(() => undefined)
  await cancelarLembretes().catch(() => undefined)
  await cancelarCombinados().catch(() => undefined)
  useDescanso.persist.clearStorage()
  useUi.setState(UI_INICIAL)
  useUi.persist.clearStorage()
  await descartarFila().catch(() => undefined)
  await apagarTudo()
}

export async function sairDaConta(): Promise<void> {
  await sairDoLogin()
  await limparLocal()
}
