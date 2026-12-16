import { normalizarNome } from '@/dominio/formatos'
import { periodoDe, type EntradaRelatorio } from '@/dominio/relatorio'
import type { DataISO, DiaSemana, ExercicioPlano, Perfil, Serie, Sessao, Treino } from '@/tipos'

export const perfil = (extra: Partial<Perfil> = {}): Perfil => ({
  id: 'perfil',
  nome: 'Dan',
  nascimento: '1990-05-10',
  alturaCm: 178,
  pesoMetaKg: 78,
  objetivo: 'hipertrofia',
  diasPorSemana: 4,
  experiencia: 'intermediario',
  nomeMascote: 'Capi',
  criadoEm: '2026-01-01T12:00:00Z',
  ...extra,
})

export const treino = (letra: string, nome: string, dias: DiaSemana[]): Treino => ({
  id: `t${letra}`,
  fichaId: 'f1',
  letra,
  nome,
  dias,
  ordem: letra.charCodeAt(0),
})

export const plano = (
  treinoId: string,
  ordem: number,
  nome: string,
  extra: Partial<ExercicioPlano> = {},
): ExercicioPlano => ({
  atualizadoEm: '2026-01-01T12:00:00Z',
  id: `${treinoId}-${ordem}`,
  treinoId,
  ordem,
  nome,
  chave: normalizarNome(nome),
  grupo: 'peito',
  series: 3,
  repsMin: 8,
  repsMax: 12,
  repsTexto: null,
  descansoSeg: 90,
  cargaInicialKg: null,
  incrementoKg: 2.5,
  observacao: null,
  ...extra,
})

export const sessao = (id: string, data: DataISO, extra: Partial<Sessao> = {}): Sessao => ({
  id,
  data,
  treinoId: 'tA',
  nomeTreino: 'Peito e tríceps',
  tipo: 'completa',
  status: 'concluida',
  inicio: `${data}T07:00:00`,
  fim: `${data}T07:58:00`,
  sensacao: null,
  notas: null,
  ...extra,
})

export const series = (
  sessaoId: string,
  nome: string,
  valores: (Partial<Serie> | [number | null, number])[],
  extra: Partial<Serie & { linha: string }> = {},
): (Serie & { linha?: string })[] =>
  valores.map((v, ordem) => ({
    id: `${sessaoId}-${nome}-${ordem}`,
    sessaoId,
    exercicioId: null,
    nomeExercicio: nome,
    chave: normalizarNome(nome),
    grupo: 'peito',
    ordemExercicio: 0,
    ordem,
    cargaKg: null,
    reps: null,
    feita: true,
    feitaEm: null,
    ...(Array.isArray(v) ? { cargaKg: v[0], reps: v[1] } : v),
    ...extra,
  }))

export function entrada(parcial: Partial<EntradaRelatorio> = {}): EntradaRelatorio {
  const hoje = parcial.hoje ?? '2027-02-08'
  return {
    periodo: periodoDe('semana', '2027-02-03', hoje),
    hoje,
    perfil: perfil(),
    ficha: {
      id: 'f1',
      nome: 'Superior e inferior',
      inicio: '2026-11-02',
      ativa: true,
      origem: 'manual',
      observacoes: null,
      criadaEm: '2026-11-02T12:00:00Z',
    },
    treinos: [
      treino('A', 'Peito e tríceps', [1]),
      treino('B', 'Costas e bíceps', [3]),
      treino('C', 'Pernas', [5]),
    ],
    exercicios: [],
    sessoes: [],
    series: [],
    pesagens: [],
    ...parcial,
  }
}
