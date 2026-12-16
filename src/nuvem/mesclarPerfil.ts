import { acrescentaAcademia, unirAcademias } from '@/dominio/academias'
import { unirBonus } from '@/dominio/juntos'
import { acrescentaMeta, unirMetas } from '@/dominio/metas'
import { acrescentaTroca, unirTrocas } from '@/dominio/trocas'
import type { Perfil } from '@/tipos'

const LISTAS = [
  'medalhasVistas',
  'resumosVistos',
  'saudeIgnorados',
  'corpoIgnorados',
  'compras',
  'desafiosCumpridos',
] as const

type Campos = Pick<
  Perfil,
  | 'missoesDesde'
  | 'trocasDeDia'
  | 'metasCarga'
  | 'academias'
  | 'bonusJuntos'
  | (typeof LISTAS)[number]
>

type Linha = Partial<Campos> | Record<string, unknown> | undefined

function camposDe(linha: Linha): Campos {
  const l = (linha ?? {}) as Campos
  const campos: Campos = {
    missoesDesde: typeof l.missoesDesde === 'string' ? l.missoesDesde : undefined,
    trocasDeDia: Array.isArray(l.trocasDeDia) ? l.trocasDeDia : undefined,
    metasCarga: Array.isArray(l.metasCarga) ? l.metasCarga : undefined,
    academias: Array.isArray(l.academias) ? l.academias : undefined,
    bonusJuntos: Array.isArray(l.bonusJuntos) ? l.bonusJuntos : undefined,
  }
  for (const nome of LISTAS) campos[nome] = Array.isArray(l[nome]) ? l[nome] : undefined
  return campos
}

export function mesclarPerfil(linhaA: Linha, linhaB: Linha): Campos {
  const a = camposDe(linhaA)
  const b = camposDe(linhaB)
  const desde = [a.missoesDesde, b.missoesDesde].filter((d): d is string => !!d).sort()[0]
  const resultado: Campos = {}
  if (desde) resultado.missoesDesde = desde
  for (const nome of LISTAS) {
    const unidas = [...new Set([...(a[nome] ?? []), ...(b[nome] ?? [])])]
    if (unidas.length) resultado[nome] = unidas
  }
  const trocas = unirTrocas(a.trocasDeDia, b.trocasDeDia)
  if (trocas.length) resultado.trocasDeDia = trocas
  const metas = unirMetas(a.metasCarga, b.metasCarga)
  if (metas.length) resultado.metasCarga = metas
  const academias = unirAcademias(a.academias, b.academias)
  if (academias.length) resultado.academias = academias
  const bonus = unirBonus(a.bonusJuntos, b.bonusJuntos)
  if (bonus.length) resultado.bonusJuntos = bonus
  return resultado
}

export function acrescentaAlgo(linha: Linha, mesclado: Campos): boolean {
  const base = camposDe(linha)
  if (mesclado.missoesDesde !== base.missoesDesde) return true
  if (acrescentaTroca(base.trocasDeDia, mesclado.trocasDeDia ?? [])) return true
  if (acrescentaMeta(base.metasCarga, mesclado.metasCarga ?? [])) return true
  if (acrescentaAcademia(base.academias, mesclado.academias ?? [])) return true
  if ((mesclado.bonusJuntos ?? []).some((m) => !base.bonusJuntos?.some((b) => b.id === m.id)))
    return true
  return LISTAS.some((nome) => {
    const tem = new Set(base[nome] ?? [])
    return (mesclado[nome] ?? []).some((id) => !tem.has(id))
  })
}
