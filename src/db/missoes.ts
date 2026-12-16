import { hojeISO } from '@/dominio/datas'
import { comLinhas } from '@/dominio/linhaDeCarga'
import { estadoMissoes, sementeMissoes, type RecompensaMissao } from '@/dominio/missoes'
import { useConta } from '@/nuvem/conta'
import type { Serie } from '@/tipos'
import { db } from './banco'

export async function recompensasDoBanco(outrasSeries?: Serie[]): Promise<RecompensaMissao[]> {
  const perfil = await db.perfil.get('perfil')
  if (!perfil?.missoesDesde) return []
  const [sessoes, series, pesagens, fichas] = await Promise.all([
    db.sessoes.toArray(),
    outrasSeries ?? db.series.toArray(),
    db.pesagens.toArray(),
    db.fichas.toArray(),
  ])
  const ficha = fichas.find((f) => f.ativa)
  const treinos = ficha ? await db.treinos.where('fichaId').equals(ficha.id).toArray() : []
  const uid = useConta.getState().usuario?.uid
  return estadoMissoes(sementeMissoes(uid, perfil.criadoEm), perfil.missoesDesde, hojeISO(), {
    sessoes,
    series: comLinhas(sessoes, series, perfil),
    pesagens,
    treinos,
    trocas: perfil.trocasDeDia,
    diasPorSemana: perfil.diasPorSemana,
  }).recompensas
}
