import { db } from '@/db/banco'
import { fichaAtiva, iniciarSessao, sessaoEmAndamento, treinosDaFicha } from '@/db/repositorios'
import { soCardio } from '@/dominio/cardio'
import { hojeISO } from '@/dominio/datas'
import { agendaDaData } from '@/dominio/plano'
import { useConta } from '@/nuvem/conta'

export async function abrirTreinoDeHoje(): Promise<string> {
  const uid = useConta.getState().usuario?.uid
  if (!uid || (await db.sync.get('estado'))?.uid !== uid) return '/'
  const atual = await sessaoEmAndamento()
  if (atual) return `/sessao/${atual.id}`
  const hoje = hojeISO()
  const feita = await db.sessoes
    .where('data')
    .equals(hoje)
    .filter((s) => s.status === 'concluida' && !soCardio(s))
    .count()
  if (feita) return '/'
  const ficha = await fichaAtiva()
  if (!ficha) return '/'
  const trocas = (await db.perfil.get('perfil'))?.trocasDeDia
  const [treino] = agendaDaData(await treinosDaFicha(ficha.id), trocas, hoje)
  if (!treino) return '/'
  const exercicios = await db.exercicios.where('treinoId').equals(treino.id).toArray()
  const sessao = await iniciarSessao(
    treino,
    exercicios.sort((a, b) => a.ordem - b.ordem),
    hoje,
  )
  return `/sessao/${sessao.id}`
}
