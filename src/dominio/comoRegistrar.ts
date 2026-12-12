import type { ConfigUnidade, Pesagem, Serie } from '@/tipos'
import { cargaDoCorpo, pesoNaData, quedasComCorpo } from './corpoNaSerie'
import { formatoDaSerie, limitarSegundos } from './formatoSerie'

export interface EscolhaRegistro {
  tempo: boolean
  config: ConfigUnidade
  pesoHojeKg: number | null
  antigas: 'lastro' | 'peso' | null
  repsEramSegundos: boolean
}

export interface Mudanca {
  id: string
  valores: Partial<Serie>
}

export function antigasSemCorpo(feitas: Serie[]): Serie[] {
  return feitas.filter((s) => formatoDaSerie(s) === 'carga')
}

export function antigasEmRepeticoes(feitas: Serie[]): Serie[] {
  return feitas.filter((s) => formatoDaSerie(s) !== 'tempo' && (s.reps ?? 0) >= 1)
}

function emSegundos(s: Serie): Partial<Serie> {
  const semCorpo = formatoDaSerie(s) === 'corpo' ? { cargaKg: null } : {}
  return {
    segundos: limitarSegundos(s.reps ?? 0),
    reps: null,
    corpoKg: undefined,
    ajusteKg: undefined,
    quedas: undefined,
    ...semCorpo,
  }
}

export function seriesConvertidas(
  feitas: Serie[],
  datas: ReadonlyMap<string, string>,
  pesagens: Pick<Pesagem, 'data' | 'pesoKg'>[],
  { tempo, config, antigas, repsEramSegundos }: EscolhaRegistro,
): Mudanca[] {
  if (tempo) {
    if (!repsEramSegundos) return []
    return antigasEmRepeticoes(feitas).map((s) => ({ id: s.id, valores: emSegundos(s) }))
  }
  if (config.unidade !== 'corpo' || !antigas) return []
  return antigasSemCorpo(feitas).flatMap((s) => {
    const data = datas.get(s.sessaoId)
    if (!data) return []
    const ajuste = (cargaKg: number | null) => (antigas === 'lastro' ? (cargaKg ?? 0) : 0)
    const peso = pesoNaData(pesagens, data)
    const carga = cargaDoCorpo(peso, config.pctCorpo, ajuste(s.cargaKg))
    const quedas = s.quedas?.map((q) => ({ ...q, placas: null, ajusteKg: ajuste(q.cargaKg) }))
    return [
      {
        id: s.id,
        valores: {
          ...carga,
          placas: null,
          ...(quedas?.length && { quedas: quedasComCorpo(quedas, carga.corpoKg) }),
        },
      },
    ]
  })
}
