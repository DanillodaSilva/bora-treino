import type { DataISO, Grupo, Sessao, Treino } from '@/tipos'
import { diaSemana, diasDaSemana, diferencaDias, inicioSemana, somarDias } from './datas'
import { diasPlanejados } from './plano'

export type SessaoBase = Pick<Sessao, 'data' | 'status'>

export function diasTreinados(sessoes: SessaoBase[]): Set<DataISO> {
  return new Set(sessoes.filter((s) => s.status === 'concluida').map((s) => s.data))
}

export function contarNaSemana(treinados: Set<DataISO>, inicio: DataISO): number {
  return diasDaSemana(inicio).filter((d) => treinados.has(d)).length
}

export function semanasAnteriores(hoje: DataISO, quantidade: number): DataISO[] {
  const atual = inicioSemana(hoje)
  return Array.from({ length: quantidade }, (_, i) => somarDias(atual, -7 * (quantidade - i)))
}

export function aderenciaDe(treinados: number, planejados: number): number | null {
  if (planejados <= 0) return null
  return Math.min(100, Math.round((treinados / planejados) * 100))
}

export function aderencia(
  sessoes: SessaoBase[],
  treinos: Pick<Treino, 'dias'>[],
  hoje: DataISO,
): number | null {
  const planejadosSemana = diasPlanejados(treinos)
  const treinados = diasTreinados(sessoes)
  let planejados = 0
  let feitos = 0
  for (const inicio of semanasAnteriores(hoje, 4)) {
    for (const dia of diasDaSemana(inicio)) {
      if (planejadosSemana.has(diaSemana(dia))) planejados++
      if (treinados.has(dia)) feitos++
    }
  }
  return aderenciaDe(feitos, planejados)
}

export function frequenciaSemanal(
  sessoes: SessaoBase[],
  hoje: DataISO,
  semanas = 12,
): { inicio: DataISO; dias: number }[] {
  const treinados = diasTreinados(sessoes)
  const lista = [...semanasAnteriores(hoje, semanas - 1), inicioSemana(hoje)]
  return lista.map((inicio) => ({ inicio, dias: contarNaSemana(treinados, inicio) }))
}

export function semanaAtual(sessoes: SessaoBase[], hoje: DataISO): number {
  return contarNaSemana(diasTreinados(sessoes), inicioSemana(hoje))
}

export function sequencia(sessoes: SessaoBase[], meta: number, hoje: DataISO): number {
  const treinados = diasTreinados(sessoes)
  const atual = inicioSemana(hoje)
  let total = contarNaSemana(treinados, atual) >= meta ? 1 : 0
  let semana = somarDias(atual, -7)
  while (contarNaSemana(treinados, semana) >= meta) {
    total++
    semana = somarDias(semana, -7)
  }
  return total
}

export function maiorSequencia(sessoes: SessaoBase[], meta: number, hoje: DataISO): number {
  const treinados = diasTreinados(sessoes)
  if (!treinados.size) return 0
  const primeira = inicioSemana([...treinados].sort()[0])
  const atual = inicioSemana(hoje)
  let maior = 0
  let corrente = 0
  for (let semana = primeira; diferencaDias(semana, atual) <= 0; semana = somarDias(semana, 7)) {
    if (contarNaSemana(treinados, semana) >= meta) {
      corrente++
      maior = Math.max(maior, corrente)
    } else if (semana !== atual) {
      corrente = 0
    }
  }
  return maior
}

export function seriesPorGrupo(
  series: { grupo: Grupo; data: DataISO }[],
  hoje: DataISO,
): { grupo: Grupo; atual: number; media: number }[] {
  const atual = inicioSemana(hoje)
  const anteriores = semanasAnteriores(hoje, 4)
  const mapa = new Map<Grupo, { atual: number; anteriores: number }>()
  for (const s of series) {
    const semana = inicioSemana(s.data)
    const item = mapa.get(s.grupo) ?? { atual: 0, anteriores: 0 }
    if (semana === atual) item.atual++
    else if (anteriores.includes(semana)) item.anteriores++
    else continue
    mapa.set(s.grupo, item)
  }
  return [...mapa.entries()]
    .map(([grupo, v]) => ({
      grupo,
      atual: v.atual,
      media: Math.round((v.anteriores / 4) * 10) / 10,
    }))
    .sort((a, b) => b.atual - a.atual || b.media - a.media)
}

export type EstadoDia = 'treinou' | 'descanso' | 'perdido' | 'futuro'

export function estadoDoDia(
  dia: DataISO,
  hoje: DataISO,
  treinados: Set<DataISO>,
  planejados: Set<number>,
): EstadoDia {
  if (treinados.has(dia)) return 'treinou'
  if (diferencaDias(dia, hoje) > 0) return 'futuro'
  if (!planejados.has(diaSemana(dia))) return 'descanso'
  return dia === hoje ? 'futuro' : 'perdido'
}

export function mapaConstancia(
  sessoes: SessaoBase[],
  treinos: Pick<Treino, 'dias'>[],
  hoje: DataISO,
  semanas = 16,
): { data: DataISO; estado: EstadoDia }[] {
  const treinados = diasTreinados(sessoes)
  const planejados = diasPlanejados(treinos)
  const inicio = somarDias(inicioSemana(hoje), -7 * (semanas - 1))
  return Array.from({ length: semanas * 7 }, (_, i) => {
    const data = somarDias(inicio, i)
    return { data, estado: estadoDoDia(data, hoje, treinados, planejados) }
  })
}
