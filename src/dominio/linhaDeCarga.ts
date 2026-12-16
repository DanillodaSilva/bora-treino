import type { Academia, ExercicioPlano, Id, MetaCarga, Perfil, Sessao } from '@/tipos'
import { academiaDoTreino, principalDe } from './academias'
import { noCatalogo } from './equivalentes'

const SEPARADOS = new Set(['maquina', 'polia', 'smith'])
const PALAVRAS =
  /maquina|polia|cabo|pulley|cross|smith|hack|leg press|cadeira|mesa|peck|voador|articulad/
const COM_ACADEMIA = /^(.+)@([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/

export type PerfilDasLinhas =
  Pick<Perfil, 'academias' | 'cargaPorAcademia' | 'unidades'> | null | undefined

export function separa(perfil: PerfilDasLinhas, chave: string): boolean {
  const escolhida = perfil?.cargaPorAcademia?.[chave]
  if (escolhida !== undefined) return escolhida
  const doCatalogo = noCatalogo(chave)
  if (doCatalogo) return SEPARADOS.has(doCatalogo.equipamento)
  return perfil?.unidades?.[chave]?.unidade === 'placa' || PALAVRAS.test(chave)
}

export function linhaDeCarga(
  perfil: PerfilDasLinhas,
  chave: string,
  academiaId: Id | null | undefined,
): string {
  if (!academiaId || !perfil?.academias?.length) return chave
  if (principalDe(perfil.academias)?.id === academiaId || !separa(perfil, chave)) return chave
  return `${chave}@${academiaId}`
}

export function partesDaLinha(linha: string): { chave: string; academiaId: Id | null } {
  const partes = COM_ACADEMIA.exec(linha)
  return partes ? { chave: partes[1], academiaId: partes[2] } : { chave: linha, academiaId: null }
}

export interface ComLinha {
  chave: string
  linha?: string
}

export function linhaDe(serie: ComLinha): string {
  return serie.linha ?? serie.chave
}

export function comLinhas<T extends ComLinha & { sessaoId: Id }>(
  sessoes: Pick<Sessao, 'id' | 'academiaId'>[],
  series: T[],
  perfil: PerfilDasLinhas,
): T[] {
  const principal = principalDe(perfil?.academias)
  const fora = new Map(
    sessoes.flatMap((s) =>
      s.academiaId && s.academiaId !== principal?.id ? [[s.id, s.academiaId] as const] : [],
    ),
  )
  if (!fora.size || !perfil?.academias?.length) return series
  const separados = new Map<string, boolean>()
  return series.map((s) => {
    const academiaId = fora.get(s.sessaoId)
    if (!academiaId) return s
    let separado = separados.get(s.chave)
    if (separado === undefined) separados.set(s.chave, (separado = separa(perfil, s.chave)))
    return separado ? { ...s, linha: `${s.chave}@${academiaId}` } : s
  })
}

export function linhaDaMeta(
  perfil: PerfilDasLinhas,
  meta: Pick<MetaCarga, 'chave' | 'academiaId'>,
): string {
  return linhaDeCarga(perfil, meta.chave, meta.academiaId)
}

export function metaDaAcademia(
  perfil: PerfilDasLinhas,
  meta: Pick<MetaCarga, 'chave' | 'academiaId'>,
  academiaId: Id | null | undefined,
): boolean {
  return linhaDaMeta(perfil, meta) === linhaDeCarga(perfil, meta.chave, academiaId)
}

export function planoNaLinha<T extends Pick<ExercicioPlano, 'chave' | 'recomecarCom'>>(
  perfil: PerfilDasLinhas,
  plano: T,
  linha: string,
): T {
  const { recomecarCom } = plano
  if (!recomecarCom) return plano
  const daLinha = linhaDeCarga(perfil, plano.chave, recomecarCom.academiaId) === linha
  return daLinha ? plano : { ...plano, recomecarCom: null }
}

export function academiaDaLinha(perfil: PerfilDasLinhas, linha: string): Academia | null {
  const { chave, academiaId } = partesDaLinha(linha)
  const escolhivel = (perfil?.academias?.length ?? 0) > 1 && separa(perfil, chave)
  return escolhivel ? academiaDoTreino(perfil, academiaId) : null
}

export function nomeNaLinha(perfil: PerfilDasLinhas, nome: string, linha: string): string {
  const academia = academiaDaLinha(perfil, linha)
  return academia ? `${nome} · ${academia.nome}` : nome
}

export function caminhoDoExercicio(perfil: PerfilDasLinhas, linha: string): string {
  const academia = academiaDaLinha(perfil, linha)
  const caminho = `/progresso/exercicio/${encodeURIComponent(partesDaLinha(linha).chave)}`
  return academia ? `${caminho}?academia=${academia.id}` : caminho
}
