import type { Academia, Id, Perfil, Sessao } from '@/tipos'
import { normalizarNome } from './formatos'

export const MAX_ACADEMIAS = 10
export const NOME_ACADEMIA = { min: 2, max: 30 }

type ComAcademias = Pick<Perfil, 'academias' | 'academiaAtual'> | null | undefined
type SessaoNaAcademia = Pick<Sessao, 'data' | 'inicio' | 'academiaId'>

const maisAntiga = (a: Academia, b: Academia) =>
  a.criadaEm.localeCompare(b.criadaEm) || a.id.localeCompare(b.id)

export function academiasVisiveis(perfil: ComAcademias): Academia[] {
  return (perfil?.academias ?? []).filter((a) => !a.apagada).sort(maisAntiga)
}

export function principalDe(academias: Academia[] = []): Academia | null {
  return academias.filter((a) => a.principal).sort(maisAntiga)[0] ?? null
}

export function academiaDoTreino(
  perfil: ComAcademias,
  academiaId: Id | null | undefined,
): Academia | null {
  const academias = perfil?.academias ?? []
  return academias.find((a) => a.id === academiaId) ?? principalDe(academias)
}

export function academiaDeAgora(
  perfil: ComAcademias,
  sessoes: SessaoNaAcademia[] = [],
): Academia | null {
  const visiveis = academiasVisiveis(perfil)
  const atual = visiveis.find((a) => a.id === perfil?.academiaAtual)
  if (atual) return atual
  const quando = (s: SessaoNaAcademia) => `${s.data}|${s.inicio ?? ''}`
  const ultima = sessoes
    .filter((s) => visiveis.some((a) => a.id === s.academiaId))
    .reduce<SessaoNaAcademia | null>((m, s) => (m && quando(m) >= quando(s) ? m : s), null)
  return visiveis.find((a) => a.id === ultima?.academiaId) ?? visiveis[0] ?? null
}

export function limparNomeDaAcademia(nome: string): string {
  return nome.trim().replace(/\s+/g, ' ')
}

export function erroDoNome(nome: string, outras: Academia[]): string | null {
  const limpo = limparNomeDaAcademia(nome)
  if (limpo.length < NOME_ACADEMIA.min) return 'Escreva pelo menos 2 letras.'
  if (limpo.length > NOME_ACADEMIA.max) return 'Use até 30 letras.'
  const igual = outras.some((a) => normalizarNome(a.nome) === normalizarNome(limpo))
  return igual ? 'Você já tem uma academia com esse nome.' : null
}

function umaPrincipal(academias: Academia[]): Academia[] {
  const principal = principalDe(academias)
  return academias.map((a) => (a.principal && a !== principal ? { ...a, principal: false } : a))
}

export function unirAcademias(...listas: (Academia[] | undefined)[]): Academia[] {
  const porId = new Map<string, Academia>()
  const texto = (a: Academia) => JSON.stringify([a.atualizadaEm, a.nome, !!a.apagada, a.principal])
  for (const nova of listas.flatMap((l) => l ?? [])) {
    const atual = porId.get(nova.id)
    if (!atual || texto(nova) > texto(atual)) porId.set(nova.id, nova)
  }
  return umaPrincipal([...porId.values()].sort(maisAntiga))
}

export function acrescentaAcademia(base: Academia[] | undefined, unidas: Academia[]): boolean {
  const marca = (a: Academia) => `${a.atualizadaEm}|${a.nome}|${!!a.apagada}|${a.principal}`
  const tem = new Map((base ?? []).map((a) => [a.id, marca(a)]))
  return unidas.some((a) => tem.get(a.id) !== marca(a))
}
