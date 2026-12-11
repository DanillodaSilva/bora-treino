import { treinoDoDia } from '@/dominio/plano'
import type { SessaoBase } from '@/dominio/estatisticas'
import { semanasSeguidas } from '@/dominio/semanas'
import { somarDias } from '@/dominio/datas'
import type { DataISO, DiaSemana, Sessao, Treino } from '@/tipos'

export interface TreinoNoWidget {
  letra: string
  nome: string
}

export interface DadosWidget {
  versao: 1
  semana: Record<`${DiaSemana}`, TreinoNoWidget | null>
  emAndamento: { data: DataISO; nome: string } | null
  feitoEm: DataISO[]
  sequencia: number
  capiPng: string
}

export interface EntradaWidget {
  treinos: Pick<Treino, 'letra' | 'nome' | 'dias' | 'ordem'>[]
  sessoes: (SessaoBase & Pick<Sessao, 'nomeTreino'>)[]
  diasPorSemana: number
  hoje: DataISO
  capiPng: string
}

const DIAS: DiaSemana[] = [1, 2, 3, 4, 5, 6, 7]

export function montarDadosWidget(e: EntradaWidget): DadosWidget {
  const semana = {} as DadosWidget['semana']
  for (const dia of DIAS) {
    const t = treinoDoDia(e.treinos, dia)
    semana[`${dia}`] = t ? { letra: t.letra, nome: t.nome } : null
  }
  const andamento = e.sessoes.find((s) => s.status === 'em_andamento')
  const desde = somarDias(e.hoje, -1)
  const feitoEm = [
    ...new Set(
      e.sessoes.filter((s) => s.status === 'concluida' && s.data >= desde).map((s) => s.data),
    ),
  ].sort()
  return {
    versao: 1,
    semana,
    emAndamento: andamento ? { data: andamento.data, nome: andamento.nomeTreino } : null,
    feitoEm,
    sequencia: semanasSeguidas(e.sessoes, e.diasPorSemana, e.hoje).semanas,
    capiPng: e.capiPng,
  }
}
