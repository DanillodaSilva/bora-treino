import type { Perfil } from '@/tipos'

type Campos = Pick<Perfil, 'missoesDesde' | 'medalhasVistas'>

type Linha = Partial<Campos> | Record<string, unknown> | undefined

function camposDe(linha: Linha): Partial<Campos> {
  const l = (linha ?? {}) as Partial<Campos>
  return {
    missoesDesde: typeof l.missoesDesde === 'string' ? l.missoesDesde : undefined,
    medalhasVistas: Array.isArray(l.medalhasVistas) ? l.medalhasVistas : undefined,
  }
}

export function mesclarMotivacao(linhaA: Linha, linhaB: Linha): Campos {
  const a = camposDe(linhaA)
  const b = camposDe(linhaB)
  const desde = [a.missoesDesde, b.missoesDesde].filter((d): d is string => !!d).sort()[0]
  const vistas = [...new Set([...(a.medalhasVistas ?? []), ...(b.medalhasVistas ?? [])])]
  const resultado: Campos = {}
  if (desde) resultado.missoesDesde = desde
  if (vistas.length) resultado.medalhasVistas = vistas
  return resultado
}

export function acrescentaAlgo(linha: Linha, mesclado: Campos): boolean {
  const base = camposDe(linha)
  if (mesclado.missoesDesde !== base.missoesDesde) return true
  const vistas = new Set(base.medalhasVistas ?? [])
  return (mesclado.medalhasVistas ?? []).some((id) => !vistas.has(id))
}
