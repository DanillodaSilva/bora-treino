import type { DataISO, Pesagem, Serie, Sessao } from '@/tipos'
import { diferencaDias, inicioMes, inicioSemana, somarDias } from './datas'
import { diasTreinados } from './estatisticas'
import { LIMITES, ordemSessao, sessoesComRecorde } from './mascote'
import type { SemanaMissoes } from './missoes'
import { volumeDaSerie } from './progressao'
import { semanasSeguidas } from './semanas'

export type NivelMedalha = 'bronze' | 'prata' | 'ouro'
export type GrupoMedalha =
  | 'Treinos'
  | 'Constância'
  | 'Recordes'
  | 'Volume e cardio'
  | 'Missões'
  | 'Corpo e Capi'
  | 'Horários'

export interface Medalha {
  id: string
  nome: string
  nivel: NivelMedalha
  grupo: GrupoMedalha
  condicao: string
  alvo: number
}

export interface EstadoMedalha {
  id: string
  conquistada: boolean
  conquistadaEm: DataISO | null
  atual: number
  alvo: number
}

export const GRUPOS_MEDALHA: GrupoMedalha[] = [
  'Treinos',
  'Constância',
  'Recordes',
  'Volume e cardio',
  'Missões',
  'Corpo e Capi',
  'Horários',
]

export const MEDALHAS: Medalha[] = [
  {
    id: 'treino-1',
    nome: 'Primeiro treino',
    nivel: 'bronze',
    grupo: 'Treinos',
    condicao: 'Conclua 1 treino',
    alvo: 1,
  },
  {
    id: 'treino-10',
    nome: '10 treinos',
    nivel: 'bronze',
    grupo: 'Treinos',
    condicao: 'Conclua 10 treinos',
    alvo: 10,
  },
  {
    id: 'treino-50',
    nome: '50 treinos',
    nivel: 'prata',
    grupo: 'Treinos',
    condicao: 'Conclua 50 treinos',
    alvo: 50,
  },
  {
    id: 'treino-100',
    nome: '100 treinos',
    nivel: 'ouro',
    grupo: 'Treinos',
    condicao: 'Conclua 100 treinos',
    alvo: 100,
  },
  {
    id: 'treino-250',
    nome: '250 treinos',
    nivel: 'ouro',
    grupo: 'Treinos',
    condicao: 'Conclua 250 treinos',
    alvo: 250,
  },
  {
    id: 'semanas-4',
    nome: 'Um mês firme',
    nivel: 'bronze',
    grupo: 'Constância',
    condicao: 'Bata a meta 4 semanas seguidas',
    alvo: 4,
  },
  {
    id: 'semanas-12',
    nome: 'Três meses firme',
    nivel: 'prata',
    grupo: 'Constância',
    condicao: 'Bata a meta 12 semanas seguidas',
    alvo: 12,
  },
  {
    id: 'semanas-26',
    nome: 'Meio ano firme',
    nivel: 'ouro',
    grupo: 'Constância',
    condicao: 'Bata a meta 26 semanas seguidas',
    alvo: 26,
  },
  {
    id: 'recorde-1',
    nome: 'Primeiro recorde',
    nivel: 'bronze',
    grupo: 'Recordes',
    condicao: 'Bata 1 recorde',
    alvo: 1,
  },
  {
    id: 'recorde-10',
    nome: '10 recordes',
    nivel: 'prata',
    grupo: 'Recordes',
    condicao: 'Bata recorde em 10 treinos',
    alvo: 10,
  },
  {
    id: 'recorde-50',
    nome: '50 recordes',
    nivel: 'ouro',
    grupo: 'Recordes',
    condicao: 'Bata recorde em 50 treinos',
    alvo: 50,
  },
  {
    id: 'tonelada',
    nome: 'Uma tonelada',
    nivel: 'bronze',
    grupo: 'Volume e cardio',
    condicao: 'Levante 1.000 kg num mês',
    alvo: 1000,
  },
  {
    id: 'dez-toneladas',
    nome: 'Dez toneladas',
    nivel: 'ouro',
    grupo: 'Volume e cardio',
    condicao: 'Levante 10.000 kg num mês',
    alvo: 10000,
  },
  {
    id: 'cardio-300',
    nome: 'Fôlego',
    nivel: 'prata',
    grupo: 'Volume e cardio',
    condicao: 'Faça 300 min de cardio num mês',
    alvo: 300,
  },
  {
    id: 'missoes-1',
    nome: 'Semana perfeita',
    nivel: 'bronze',
    grupo: 'Missões',
    condicao: 'Cumpra as 3 missões de uma semana',
    alvo: 1,
  },
  {
    id: 'missoes-4',
    nome: 'Quatro semanas perfeitas',
    nivel: 'ouro',
    grupo: 'Missões',
    condicao: 'Cumpra as 3 missões em 4 semanas',
    alvo: 4,
  },
  {
    id: 'peso-8',
    nome: 'Na balança',
    nivel: 'prata',
    grupo: 'Corpo e Capi',
    condicao: 'Registre seu peso 8 semanas seguidas',
    alvo: 8,
  },
  {
    id: 'forte',
    nome: 'Capi Forte',
    nivel: 'prata',
    grupo: 'Corpo e Capi',
    condicao: 'Leve a Capi ao estágio Forte',
    alvo: LIMITES[5],
  },
  {
    id: 'tita',
    nome: 'Capi Titã',
    nivel: 'ouro',
    grupo: 'Corpo e Capi',
    condicao: 'Leve a Capi ao estágio Titã',
    alvo: LIMITES[9],
  },
  {
    id: 'madrugador',
    nome: 'Madrugador',
    nivel: 'bronze',
    grupo: 'Horários',
    condicao: 'Comece um treino antes das 7h',
    alvo: 1,
  },
  {
    id: 'coruja',
    nome: 'Coruja',
    nivel: 'bronze',
    grupo: 'Horários',
    condicao: 'Comece um treino às 21h ou depois',
    alvo: 1,
  },
]

export function medalhaPorId(id: string): Medalha | undefined {
  return MEDALHAS.find((m) => m.id === id)
}

export interface EntradaMedalhas {
  sessoes: (Pick<Sessao, 'id' | 'data' | 'tipo' | 'status' | 'inicio' | 'fim'> & {
    cardioMin?: number | null
  })[]
  series: Pick<
    Serie,
    | 'sessaoId'
    | 'chave'
    | 'cargaKg'
    | 'reps'
    | 'feita'
    | 'corpoKg'
    | 'ajusteKg'
    | 'segundos'
    | 'quedas'
  >[]
  pesagens: Pick<Pesagem, 'data'>[]
  diasPorSemana: number
  hoje: DataISO
  missoes: SemanaMissoes[]
  xpPorDia: { data: DataISO; total: number }[]
  vistas?: readonly string[]
}

interface Marca {
  atual: number
  em: DataISO | null
}

function enesimo(datas: DataISO[], n: number): Marca {
  return { atual: datas.length, em: datas.length >= n ? datas[n - 1] : null }
}

function porMes(eventos: { data: DataISO; valor: number }[], alvo: number): Marca {
  const somas = new Map<DataISO, number>()
  let maior = 0
  let em: DataISO | null = null
  for (const e of eventos) {
    const mes = inicioMes(e.data)
    const soma = (somas.get(mes) ?? 0) + e.valor
    somas.set(mes, soma)
    maior = Math.max(maior, soma)
    if (em === null && soma >= alvo) em = e.data
  }
  return { atual: Math.round(maior), em }
}

function horaDe(iso: string | null | undefined): number | null {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d.getHours()
}

export function calcularMedalhas(e: EntradaMedalhas): EstadoMedalha[] {
  const concluidas = e.sessoes.filter((s) => s.status === 'concluida').sort(ordemSessao)
  const datasTreino = concluidas.map((s) => s.data)
  const recordes = sessoesComRecorde(concluidas, e.series)
  const datasRecorde = concluidas.filter((s) => recordes.has(s.id)).map((s) => s.data)

  const feitasPorSessao = new Map<string, number>()
  for (const s of e.series) {
    if (!s.feita) continue
    feitasPorSessao.set(s.sessaoId, (feitasPorSessao.get(s.sessaoId) ?? 0) + volumeDaSerie(s))
  }
  const volumes = concluidas.map((s) => ({ data: s.data, valor: feitasPorSessao.get(s.id) ?? 0 }))
  const cardio = concluidas.map((s) => ({ data: s.data, valor: s.cardioMin ?? 0 }))

  const semanas = semanasSeguidas(e.sessoes, e.diasPorSemana, e.hoje)
  const treinados = [...diasTreinados(e.sessoes)].sort()
  const diaDaMeta = (inicio: DataISO) =>
    treinados.filter((d) => {
      const x = diferencaDias(d, inicio)
      return x >= 0 && x < 7
    })[e.diasPorSemana - 1] ?? inicio
  const sequencia = (n: number): Marca => {
    const semana = semanas.historico.find((s) => s.estado === 'cumprida' && s.semanas >= n)
    return { atual: semanas.maior, em: semana ? diaDaMeta(semana.inicio) : null }
  }

  const perfeitas = e.missoes.filter((s) => s.todas).map((s) => s.todasEm!)

  const semanasPeso = [...new Set(e.pesagens.map((p) => inicioSemana(p.data)))].sort()
  const primeiraPesagem = new Map<DataISO, DataISO>()
  for (const p of [...e.pesagens].sort((a, b) => a.data.localeCompare(b.data))) {
    const s = inicioSemana(p.data)
    if (!primeiraPesagem.has(s)) primeiraPesagem.set(s, p.data)
  }
  let pesoMaior = 0
  let pesoEm: DataISO | null = null
  let corrida = 0
  semanasPeso.forEach((s, i) => {
    corrida = i > 0 && somarDias(semanasPeso[i - 1], 7) === s ? corrida + 1 : 1
    pesoMaior = Math.max(pesoMaior, corrida)
    if (pesoEm === null && corrida >= 8) pesoEm = primeiraPesagem.get(s)!
  })

  const xpEm = (alvo: number): Marca => {
    let xp = 0
    for (const g of e.xpPorDia) {
      xp += g.total
      if (xp >= alvo) return { atual: alvo, em: g.data }
    }
    return { atual: xp, em: null }
  }

  const horario = (teste: (h: number) => boolean): Marca => {
    const s = concluidas.find((x) => {
      const h = horaDe(x.inicio)
      return h !== null && teste(h)
    })
    return { atual: s ? 1 : 0, em: s?.data ?? null }
  }

  const marcas: Record<string, Marca> = {
    'treino-1': enesimo(datasTreino, 1),
    'treino-10': enesimo(datasTreino, 10),
    'treino-50': enesimo(datasTreino, 50),
    'treino-100': enesimo(datasTreino, 100),
    'treino-250': enesimo(datasTreino, 250),
    'semanas-4': sequencia(4),
    'semanas-12': sequencia(12),
    'semanas-26': sequencia(26),
    'recorde-1': enesimo(datasRecorde, 1),
    'recorde-10': enesimo(datasRecorde, 10),
    'recorde-50': enesimo(datasRecorde, 50),
    tonelada: porMes(volumes, 1000),
    'dez-toneladas': porMes(volumes, 10000),
    'cardio-300': porMes(cardio, 300),
    'missoes-1': enesimo(perfeitas, 1),
    'missoes-4': enesimo(perfeitas, 4),
    'peso-8': { atual: pesoMaior, em: pesoEm },
    forte: xpEm(LIMITES[5]),
    tita: xpEm(LIMITES[9]),
    madrugador: horario((h) => h < 7),
    coruja: horario((h) => h >= 21),
  }

  return MEDALHAS.map((m) => {
    const marca = marcas[m.id]
    return {
      id: m.id,
      conquistada: marca.em !== null || !!e.vistas?.includes(m.id),
      conquistadaEm: marca.em,
      atual: Math.min(marca.atual, m.alvo),
      alvo: m.alvo,
    }
  })
}

export function medalhasNovas(
  estados: readonly Pick<EstadoMedalha, 'id' | 'conquistada'>[],
  vistas: readonly string[],
): string[] {
  return estados.filter((e) => e.conquistada && !vistas.includes(e.id)).map((e) => e.id)
}
