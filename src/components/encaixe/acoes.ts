import { toast } from 'sonner'
import { gravarTroca } from '@/db/repositorios'
import { noDia } from '@/dominio/datas'
import type { DataISO, Id } from '@/tipos'

interface Mudanca {
  treino: { id: Id; nome: string }
  de: DataISO
  anterior: DataISO
  para: DataISO | null
  hoje: DataISO
}

export async function mudarDeDia({ treino, de, anterior, para, hoje }: Mudanca): Promise<void> {
  await gravarTroca({ de, para, treinoId: treino.id })
  const quando = para === hoje ? 'hoje' : para && noDia(para)
  toast(quando ? `${treino.nome} ${quando}` : 'Tudo bem, fica para a próxima', {
    duration: 5000,
    action: {
      label: 'Desfazer',
      onClick: () => void gravarTroca({ de, para: anterior, treinoId: treino.id }),
    },
  })
}
