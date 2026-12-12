import type { DataISO } from '@/tipos'
import { deISO, paraISO, somarDias } from './datas'

export type IdTemporada = 'carnaval' | 'sao-joao' | 'halloween' | 'natal'

export interface Temporada {
  id: IdTemporada
  nome: string
  edicao: number
  inicio: DataISO
  fim: DataISO
}

const TEMPORADAS: { id: IdTemporada; nome: string; janela: (ano: number) => [DataISO, DataISO] }[] =
  [
    {
      id: 'carnaval',
      nome: 'Carnaval',
      janela: (ano) => {
        const terca = somarDias(pascoa(ano), -47)
        return [somarDias(terca, -11), somarDias(terca, 5)]
      },
    },
    { id: 'sao-joao', nome: 'São João', janela: (ano) => [`${ano}-06-01`, `${ano}-06-30`] },
    { id: 'halloween', nome: 'Halloween', janela: (ano) => [`${ano}-10-17`, `${ano}-10-31`] },
    { id: 'natal', nome: 'Natal', janela: (ano) => [`${ano}-12-08`, `${ano + 1}-01-06`] },
  ]

export function pascoa(ano: number): DataISO {
  const a = ano % 19
  const b = Math.floor(ano / 100)
  const c = ano % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const resto = h + l - 7 * m + 114
  return paraISO(new Date(ano, Math.floor(resto / 31) - 1, (resto % 31) + 1))
}

function edicoes(doAno: number, ateOAno: number): Temporada[] {
  const lista: Temporada[] = []
  for (let edicao = doAno; edicao <= ateOAno; edicao++) {
    for (const { id, nome, janela } of TEMPORADAS) {
      const [inicio, fim] = janela(edicao)
      lista.push({ id, nome, edicao, inicio, fim })
    }
  }
  return lista
}

const anoDe = (data: DataISO) => deISO(data).getFullYear()

export function temporadaEm(data: DataISO): Temporada | null {
  const ano = anoDe(data)
  return edicoes(ano - 1, ano).find((t) => t.inicio <= data && data <= t.fim) ?? null
}

export function proximaTemporada(data: DataISO): Temporada {
  const ano = anoDe(data)
  return edicoes(ano, ano + 1).find((t) => t.inicio > data)!
}

export function diasNaTemporada(
  temporada: IdTemporada,
  treinados: Iterable<DataISO>,
  hoje: DataISO,
): number {
  const dias = [...new Set(treinados)].filter((d) => d <= hoje).sort()
  if (!dias.length) return 0
  const contagens = edicoes(anoDe(dias[0]) - 1, anoDe(hoje))
    .filter((t) => t.id === temporada)
    .map((t) => dias.filter((d) => t.inicio <= d && d <= t.fim).length)
  return Math.max(0, ...contagens)
}

export function diasNaEdicao(t: Temporada, treinados: Iterable<DataISO>): number {
  return [...new Set(treinados)].filter((d) => t.inicio <= d && d <= t.fim).length
}
