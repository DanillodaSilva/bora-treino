import type { DataISO, Id, TrocaDeDia } from '@/tipos'
import { inicioSemana, somarDias } from './datas'

export const DIAS_GUARDADOS = 400

const chave = (t: TrocaDeDia) => `${t.de}|${t.treinoId}`

export function unirTrocas(...listas: (TrocaDeDia[] | undefined)[]): TrocaDeDia[] {
  const porChave = new Map<string, TrocaDeDia>()
  for (const troca of listas.flatMap((l) => l ?? [])) {
    const atual = porChave.get(chave(troca))
    if (!atual || troca.em > atual.em) porChave.set(chave(troca), troca)
  }
  const trocas = [...porChave.values()].sort((a, b) => chave(a).localeCompare(chave(b)))
  const ultima = trocas.at(-1)
  if (!ultima) return []
  const limite = somarDias(ultima.de, -DIAS_GUARDADOS)
  return trocas.filter((t) => t.de >= limite)
}

export function acrescentaTroca(base: TrocaDeDia[] | undefined, novas: TrocaDeDia[]): boolean {
  const tem = new Map((base ?? []).map((t) => [chave(t), t.em]))
  return novas.some((t) => tem.get(chave(t)) !== t.em)
}

export function anteciparTroca(
  trocas: TrocaDeDia[] | undefined,
  treinoId: Id,
  feitoEm: DataISO,
  em: string,
): TrocaDeDia | null {
  const semana = inicioSemana(feitoEm)
  const proxima = unirTrocas(trocas)
    .filter(
      (t) =>
        t.treinoId === treinoId &&
        inicioSemana(t.de) === semana &&
        t.para !== null &&
        t.para > feitoEm,
    )
    .sort((a, b) => a.para!.localeCompare(b.para!))[0]
  return proxima ? { ...proxima, para: feitoEm, em } : null
}
