import type { DataISO } from '@/tipos'
import { diferencaDias, inicioSemana, somarDias } from './datas'
import { contarNaSemana, diasTreinados, type SessaoBase } from './estatisticas'

export const SEMANAS_POR_ESCUDO = 4
export const ESCUDOS_MAX = 2

export type EstadoSemana = 'cumprida' | 'protegida' | 'falhou' | 'atual'

export interface Semana {
  inicio: DataISO
  dias: number
  estado: EstadoSemana
  semanas: number
}

export interface ResultadoSemanas {
  semanas: number
  escudos: number
  protegidas: DataISO[]
  cumpridaEstaSemana: boolean
  diasEstaSemana: number
  maior: number
  historico: Semana[]
}

export function percorrerSemanas(contagens: number[], meta: number) {
  let semanas = 0
  let escudos = 0
  let paraEscudo = 0
  let maior = 0
  const estados: { estado: EstadoSemana; semanas: number }[] = []
  for (const dias of contagens) {
    if (dias >= meta) {
      semanas++
      paraEscudo++
      if (paraEscudo === SEMANAS_POR_ESCUDO) {
        escudos = Math.min(ESCUDOS_MAX, escudos + 1)
        paraEscudo = 0
      }
      estados.push({ estado: 'cumprida', semanas })
    } else if (escudos > 0) {
      escudos--
      estados.push({ estado: 'protegida', semanas })
    } else {
      semanas = 0
      paraEscudo = 0
      estados.push({ estado: 'falhou', semanas })
    }
    maior = Math.max(maior, semanas)
  }
  return { semanas, escudos, paraEscudo, maior, estados }
}

export function semanasSeguidas(
  sessoes: SessaoBase[],
  meta: number,
  hoje: DataISO,
): ResultadoSemanas {
  const treinados = diasTreinados(sessoes)
  const atual = inicioSemana(hoje)
  const diasEstaSemana = contarNaSemana(treinados, atual)
  const cumpridaEstaSemana = diasEstaSemana >= meta
  const primeiro = [...treinados].sort()[0]
  const inicios: DataISO[] = []
  if (primeiro) {
    for (let s = inicioSemana(primeiro); diferencaDias(s, atual) < 0; s = somarDias(s, 7)) {
      inicios.push(s)
    }
  }
  const contagens = inicios.map((s) => contarNaSemana(treinados, s))
  const passado = percorrerSemanas(
    cumpridaEstaSemana ? [...contagens, diasEstaSemana] : contagens,
    meta,
  )
  const historico: Semana[] = inicios.map((inicio, i) => ({
    inicio,
    dias: contagens[i],
    ...passado.estados[i],
  }))
  historico.push({
    inicio: atual,
    dias: diasEstaSemana,
    estado: cumpridaEstaSemana ? 'cumprida' : 'atual',
    semanas: passado.semanas,
  })
  return {
    semanas: passado.semanas,
    escudos: passado.escudos,
    protegidas: historico.filter((s) => s.estado === 'protegida').map((s) => s.inicio),
    cumpridaEstaSemana,
    diasEstaSemana,
    maior: passado.maior,
    historico,
  }
}
