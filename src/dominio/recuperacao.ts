import type { DataISO, Grupo, Id, Serie, Sessao } from '@/tipos'
import { diferencaDias, hojeISO, noDia, nomeDoDia } from './datas'
import { NOMES_GRUPO } from './grupos'
import { GRUPOS_MUSCULO, seriesContadas, type GrupoMusculo, type SerieMusculo } from './musculos'

const GRANDE_H = 72
const PEQUENO_H = 48
const BASE_H: Record<GrupoMusculo, number> = {
  peito: GRANDE_H,
  costas: GRANDE_H,
  quadriceps: GRANDE_H,
  posterior: GRANDE_H,
  gluteos: GRANDE_H,
  ombros: PEQUENO_H,
  biceps: PEQUENO_H,
  triceps: PEQUENO_H,
  antebraco: PEQUENO_H,
  panturrilha: PEQUENO_H,
  abdomen: PEQUENO_H,
}
const HORA_MS = 3_600_000
const DIAS_OLHADOS = 7
const PRONTO = 90
const QUASE = 50

export type EstadoMusculo = 'descansado' | 'quase' | 'cansado'
export const NOMES_ESTADO: Record<EstadoMusculo, string> = {
  descansado: 'Descansado',
  quase: 'Quase',
  cansado: 'Cansado',
}

export type SerieRecuperacao = SerieMusculo & Pick<Serie, 'leve'>
export type SessaoRecuperacao = Pick<Sessao, 'id' | 'data' | 'status' | 'fim'>

export interface TreinoQuePesa {
  sessaoId: Id
  data: DataISO
  series: number
  fimMs: number
  duraH: number
}

export interface Recuperacao {
  grupo: GrupoMusculo
  descanso: number
  estado: EstadoMusculo
  pronto: Date | null
  treinos: TreinoQuePesa[]
}

function fatorDasSeries(series: number): number {
  if (series <= 3) return 0.5
  if (series <= 6) return 0.75
  return series <= 10 ? 1 : 1.25
}

const restante = (t: TreinoQuePesa, ms: number) =>
  Math.max(0, 1 - Math.max(0, ms - t.fimMs) / HORA_MS / t.duraH)

function descansoEm(treinos: TreinoQuePesa[], ms: number): number {
  const cansaco = Math.min(
    1,
    treinos.reduce((soma, t) => soma + restante(t, ms), 0),
  )
  return Math.floor(Number(((1 - cansaco) * 100).toFixed(6)))
}

function estadoDe(descanso: number): EstadoMusculo {
  if (descanso >= PRONTO) return 'descansado'
  return descanso >= QUASE ? 'quase' : 'cansado'
}

function horaPronta(treinos: TreinoQuePesa[], agora: Date): Date | null {
  if (descansoEm(treinos, agora.getTime()) >= PRONTO) return null
  const hora = new Date(agora)
  hora.setMinutes(0, 0, 0)
  for (let h = 0; h < DIAS_OLHADOS * 24; h++) {
    hora.setHours(hora.getHours() + 1)
    if (descansoEm(treinos, hora.getTime()) >= PRONTO) return hora
  }
  return null
}

function treinosDoGrupo(
  grupo: GrupoMusculo,
  series: (SerieRecuperacao & { data: DataISO })[],
  fins: Map<Id, string | null>,
): TreinoQuePesa[] {
  const porSessao = new Map<Id, { data: DataISO; series: number; peso: number }>()
  for (const s of series) {
    if (s.grupo !== grupo) continue
    const item = porSessao.get(s.sessaoId) ?? { data: s.data, series: 0, peso: 0 }
    item.series++
    item.peso += s.leve ? 0.5 : 1
    porSessao.set(s.sessaoId, item)
  }
  return [...porSessao].map(([sessaoId, { data, series: feitas, peso }]) => ({
    sessaoId,
    data,
    series: feitas,
    fimMs: new Date(fins.get(sessaoId) ?? `${data}T12:00`).getTime(),
    duraH: BASE_H[grupo] * fatorDasSeries(Math.ceil(peso)),
  }))
}

export function recuperacaoDosMusculos(
  series: SerieRecuperacao[],
  sessoes: SessaoRecuperacao[],
  agora: Date,
): Record<GrupoMusculo, Recuperacao> {
  const ms = agora.getTime()
  const hoje = hojeISO(agora)
  const recentes = sessoes.filter((s) => diferencaDias(hoje, s.data) <= DIAS_OLHADOS)
  const contadas = seriesContadas(series, recentes)
  const fins = new Map(recentes.map((s) => [s.id, s.fim]))
  return Object.fromEntries(
    GRUPOS_MUSCULO.map((grupo) => {
      const treinos = treinosDoGrupo(grupo, contadas, fins)
        .filter((t) => restante(t, ms) > 0)
        .sort((a, b) => b.fimMs - a.fimMs)
      const descanso = descansoEm(treinos, ms)
      return [
        grupo,
        {
          grupo,
          descanso,
          estado: estadoDe(descanso),
          pronto: horaPronta(treinos, agora),
          treinos,
        },
      ]
    }),
  ) as Record<GrupoMusculo, Recuperacao>
}

function periodoDoDia(h: number): string {
  if (h < 12) return 'de manhã'
  return h < 18 ? 'à tarde' : 'à noite'
}

export function textoDoPronto(
  { estado, pronto }: Pick<Recuperacao, 'estado' | 'pronto'>,
  agora: Date,
): string | null {
  if (estado === 'descansado') return 'pronto'
  if (!pronto) return null
  const data = hojeISO(pronto)
  const dias = diferencaDias(data, hojeISO(agora))
  if (dias > 1) return `pronto ${noDia(data)}`
  return `pronto ${dias === 1 ? 'amanhã' : 'hoje'} ${periodoDoDia(pronto.getHours())}`
}

export function quandoFoi(data: DataISO, hoje: DataISO): string {
  const dias = diferencaDias(hoje, data)
  if (dias <= 0) return 'hoje'
  if (dias === 1) return 'ontem'
  return dias === 2 ? 'anteontem' : nomeDoDia(data)
}

const AINDA: Partial<Record<Grupo, string>> = {
  costas: 'ainda estão cansadas',
  ombros: 'ainda estão cansados',
  gluteos: 'ainda estão cansados',
}

export function avisoDeCansaco(
  grupos: Grupo[],
  recuperacao: Record<GrupoMusculo, Recuperacao>,
  hoje: DataISO,
): string | null {
  const [pior] = grupos
    .flatMap((g) => recuperacao[g as GrupoMusculo] ?? [])
    .filter((r) => r.estado === 'cansado')
    .sort((a, b) => a.descanso - b.descanso)
  if (!pior) return null
  const frase = AINDA[pior.grupo] ?? 'ainda está cansado'
  return `${NOMES_GRUPO[pior.grupo]} ${frase} de ${quandoFoi(pior.treinos[0].data, hoje)}.`
}
