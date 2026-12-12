export const MAX_NO_CONJUNTO = 3
export const DESCANSO_PADRAO = 90

interface ComConjunto {
  conjunto?: string | null
}

export function agruparConjuntos<E extends ComConjunto>(exercicios: E[]): E[][] {
  const grupos: E[][] = []
  for (const e of exercicios) {
    const atual = grupos[grupos.length - 1]
    const junta =
      !!e.conjunto && atual?.[0].conjunto === e.conjunto && atual.length < MAX_NO_CONJUNTO
    if (junta) atual.push(e)
    else grupos.push([e])
  }
  return grupos
}

export function normalizarConjuntos<E extends ComConjunto>(exercicios: E[]): E[] {
  const posicoes = new Map<string, number[]>()
  exercicios.forEach((e, i) => {
    if (e.conjunto) posicoes.set(e.conjunto, [...(posicoes.get(e.conjunto) ?? []), i])
  })
  const valido = (id: string) => {
    const p = posicoes.get(id)!
    return p.length >= 2 && p.length <= MAX_NO_CONJUNTO && p[p.length - 1] - p[0] === p.length - 1
  }
  return exercicios.map((e) => (e.conjunto && !valido(e.conjunto) ? { ...e, conjunto: null } : e))
}

interface Juntavel extends ComConjunto {
  id: string
}

function vizinhos<E extends Juntavel>(exercicios: E[], id: string): [E[], E[]] | null {
  const grupos = agruparConjuntos(exercicios)
  const i = grupos.findIndex((g) => g[g.length - 1].id === id)
  if (i < 0 || !grupos[i + 1]) return null
  return grupos[i].length + grupos[i + 1].length > MAX_NO_CONJUNTO
    ? null
    : [grupos[i], grupos[i + 1]]
}

export function podeJuntar<E extends Juntavel>(exercicios: E[], id: string): boolean {
  return vizinhos(exercicios, id) !== null
}

export function juntarComProximo<E extends Juntavel>(
  exercicios: E[],
  id: string,
  novoConjunto: string,
): E[] {
  const grupos = vizinhos(exercicios, id)
  if (!grupos) return exercicios
  const membros = new Set(grupos.flat().map((e) => e.id))
  return exercicios.map((e) => (membros.has(e.id) ? { ...e, conjunto: novoConjunto } : e))
}

export function separarDoConjunto<E extends Juntavel>(exercicios: E[], id: string): E[] {
  return normalizarConjuntos(exercicios.map((e) => (e.id === id ? { ...e, conjunto: null } : e)))
}

export function nomeDoConjunto(membros: number): string {
  return membros >= 3 ? 'Tri-set' : 'Bi-set'
}

export interface BlocoOrdem extends ComConjunto {
  series: unknown[]
}

export interface Passo<B extends BlocoOrdem> {
  bloco: B
  serie: B['series'][number]
  indice: number
  rodada: number
  rodadas: number
  membros: B[]
}

export function ordemDeExecucao<B extends BlocoOrdem>(blocos: B[]): Passo<B>[] {
  return agruparConjuntos(blocos).flatMap((membros) => {
    const rodadas = Math.max(...membros.map((b) => b.series.length))
    return Array.from({ length: rodadas }, (_, r) =>
      membros
        .filter((b) => r < b.series.length)
        .map((bloco) => ({
          bloco,
          serie: bloco.series[r],
          indice: r,
          rodada: r + 1,
          rodadas,
          membros,
        })),
    ).flat()
  })
}

interface BlocoMarcado extends ComConjunto {
  series: { id: string; feita: boolean }[]
  descansoSeg?: number | null
}

export interface DepoisDeMarcar<B extends BlocoMarcado> {
  descansoSeg: number | null
  proxima: Passo<B> | null
}

export function depoisDeMarcar<B extends BlocoMarcado>(
  blocos: B[],
  feitaId: string,
): DepoisDeMarcar<B> {
  const passos = ordemDeExecucao(blocos)
  const pendente = (p: Passo<B>) => !p.serie.feita && p.serie.id !== feitaId
  const marcada = passos.find((p) => p.serie.id === feitaId)
  const daRodada = marcada
    ? passos.filter((p) => p.membros === marcada.membros && p.rodada === marcada.rodada)
    : []
  const proximaDaRodada = daRodada.find(pendente)
  const descansos = daRodada.flatMap((p) => p.bloco.descansoSeg ?? [])
  return {
    descansoSeg: proximaDaRodada
      ? null
      : descansos.length
        ? Math.max(...descansos)
        : DESCANSO_PADRAO,
    proxima: proximaDaRodada ?? passos.find(pendente) ?? null,
  }
}
