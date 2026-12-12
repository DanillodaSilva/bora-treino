import { db } from '@/db/banco'
import { fichaAtiva, treinosDaFicha } from '@/db/repositorios'
import { agora } from '@/dominio/datas'
import { agendaDeLembretes, diasDaFicha, IDS_LEMBRETES } from '@/dominio/lembretes'
import { useUi } from '@/store/ui'
import { notificacoesNativas, temPermissaoDeNotificar } from './notificacoes'

export const CANAL_LEMBRETES = 'lembretes'

let canalCriado = false

async function plugin() {
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  if (!canalCriado) {
    await LocalNotifications.createChannel({
      id: CANAL_LEMBRETES,
      name: 'Lembretes',
      importance: 3,
      visibility: 1,
    })
    canalCriado = true
  }
  return LocalNotifications
}

export async function cancelarLembretes(): Promise<void> {
  if (!notificacoesNativas()) return
  const ln = await plugin()
  await ln.cancel({ notifications: IDS_LEMBRETES.map((id) => ({ id })) })
}

export async function diasMarcados(): Promise<number[]> {
  const escolhidos = useUi.getState().lembreteDias
  if (escolhidos) return escolhidos
  const ficha = await fichaAtiva()
  return ficha ? diasDaFicha(await treinosDaFicha(ficha.id)) : []
}

export async function reagendarLembretes(): Promise<void> {
  if (!notificacoesNativas()) return
  const ui = useUi.getState()
  await cancelarLembretes()
  if (!ui.lembreteLigado || !(await temPermissaoDeNotificar())) return
  const ficha = await fichaAtiva()
  const [treinos, sessoes, perfil] = await Promise.all([
    ficha ? treinosDaFicha(ficha.id) : Promise.resolve([]),
    db.sessoes.toArray(),
    db.perfil.get('perfil'),
  ])
  const dias = ui.lembreteDias ?? diasDaFicha(treinos)
  const lista = agendaDeLembretes({
    hora: ui.lembreteHora,
    dias,
    treinos,
    trocas: perfil?.trocasDeDia,
    sessoes,
    nome: perfil?.nome ?? '',
    nomeCapi: perfil?.nomeMascote ?? '',
    agora: agora(),
  })
  if (!lista.length) return
  const ln = await plugin()
  await ln.schedule({
    notifications: lista.map((l) => ({
      id: l.id,
      title: l.titulo,
      body: l.corpo,
      channelId: CANAL_LEMBRETES,
      smallIcon: 'rr_ic_notificacao',
      iconColor: '#F97316',
      schedule: { at: l.em, allowWhileIdle: true },
      extra: { destino: 'hoje' },
    })),
  })
}
