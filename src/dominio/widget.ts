import { soCardio, type DadosSoCardio } from '@/dominio/cardio'
import { agendaDaData, treinoDoDia } from '@/dominio/plano'
import { unirTrocas } from '@/dominio/trocas'
import type { SessaoBase } from '@/dominio/estatisticas'
import { semanasSeguidas } from '@/dominio/semanas'
import { somarDias } from '@/dominio/datas'
import type { DataISO, DiaSemana, Sessao, Treino, TrocaDeDia } from '@/tipos'

export interface TreinoNoWidget {
  letra: string
  nome: string
}

export interface DadosWidget {
  versao: 1
  semana: Record<`${DiaSemana}`, TreinoNoWidget | null>
  ajustes?: Record<DataISO, TreinoNoWidget | null>
  emAndamento: { data: DataISO; nome: string } | null
  feitoEm: DataISO[]
  sequencia: number
  capiPng: string
}

export interface EntradaWidget {
  treinos: Pick<Treino, 'id' | 'letra' | 'nome' | 'dias' | 'ordem'>[]
  trocas?: TrocaDeDia[]
  sessoes: (SessaoBase & Pick<Sessao, 'nomeTreino'> & DadosSoCardio)[]
  diasPorSemana: number
  hoje: DataISO
  capiPng: string
}

const DIAS: DiaSemana[] = [1, 2, 3, 4, 5, 6, 7]

const resumo = (t?: TreinoNoWidget | null): TreinoNoWidget | null =>
  t ? { letra: t.letra, nome: t.nome } : null

function ajustesDasTrocas({ treinos, trocas, hoje }: EntradaWidget): DadosWidget['ajustes'] {
  const datas = unirTrocas(trocas).flatMap((t) =>
    t.para === null || t.para === t.de ? [] : [t.de, t.para],
  )
  const futuras = [...new Set(datas)].filter((d) => d >= hoje).sort()
  if (!futuras.length) return undefined
  return Object.fromEntries(futuras.map((d) => [d, resumo(agendaDaData(treinos, trocas, d)[0])]))
}

export function montarDadosWidget(e: EntradaWidget): DadosWidget {
  const semana = {} as DadosWidget['semana']
  for (const dia of DIAS) {
    semana[`${dia}`] = resumo(treinoDoDia(e.treinos, dia))
  }
  const ajustes = ajustesDasTrocas(e)
  const andamento = e.sessoes.find((s) => s.status === 'em_andamento')
  const desde = somarDias(e.hoje, -1)
  const feitoEm = [
    ...new Set(
      e.sessoes
        .filter((s) => s.status === 'concluida' && s.data >= desde && !soCardio(s))
        .map((s) => s.data),
    ),
  ].sort()
  return {
    versao: 1,
    semana,
    ...(ajustes && { ajustes }),
    emAndamento: andamento ? { data: andamento.data, nome: andamento.nomeTreino } : null,
    feitoEm,
    sequencia: semanasSeguidas(e.sessoes, e.diasPorSemana, e.hoje).semanas,
    capiPng: e.capiPng,
  }
}
