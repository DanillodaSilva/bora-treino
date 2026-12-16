import type { DataISO, Foto, Pesagem, Pose } from '@/tipos'
import { diaEMes, diaMes, diferencaDias, inicioMes, somarMeses } from './datas'
import { fmtPeso } from './formatos'

export const POSES: { valor: Pose; rotulo: string }[] = [
  { valor: 'frente', rotulo: 'Frente' },
  { valor: 'lado', rotulo: 'Lado' },
  { valor: 'costas', rotulo: 'Costas' },
]

export const NOME_DA_POSE = Object.fromEntries(POSES.map((p) => [p.valor, p.rotulo])) as Record<
  Pose,
  string
>

export const LADO_DA_FOTO = 1600
export const LADO_DA_MINIATURA = 320
const ANOS = 10
const DIAS_DO_PESO = 7

export function tamanhoReduzido(largura: number, altura: number, maximo: number) {
  const fator = Math.min(1, maximo / Math.max(largura, altura))
  return {
    largura: Math.max(1, Math.round(largura * fator)),
    altura: Math.max(1, Math.round(altura * fator)),
  }
}

export const dataDaFoto = (data: DataISO) => `${diaEMes(data)} de ${data.slice(0, 4)}`

export const dataMaisAntiga = (hoje: DataISO): DataISO => somarMeses(hoje, -12 * ANOS)

export const dataDaFotoVale = (data: DataISO, hoje: DataISO): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(data) && data >= dataMaisAntiga(hoje) && data <= hoje

export function maisNovasPrimeiro(fotos: Foto[]): Foto[] {
  return [...fotos].sort(
    (a, b) => b.data.localeCompare(a.data) || b.criadaEm.localeCompare(a.criadaEm),
  )
}

export function fotosPorMes(fotos: Foto[]): { mes: DataISO; fotos: Foto[] }[] {
  const meses = new Map<DataISO, Foto[]>()
  for (const f of maisNovasPrimeiro(fotos)) {
    const mes = inicioMes(f.data)
    meses.set(mes, [...(meses.get(mes) ?? []), f])
  }
  return [...meses].map(([mes, doMes]) => ({ mes, fotos: doMes }))
}

export function pesoMaisProximo(pesagens: Pesagem[], data: DataISO): Pesagem | null {
  let melhor: { dias: number; pesagem: Pesagem } | null = null
  for (const pesagem of pesagens) {
    const dias = Math.abs(diferencaDias(pesagem.data, data))
    if (dias > DIAS_DO_PESO) continue
    if (
      !melhor ||
      dias < melhor.dias ||
      (dias === melhor.dias && pesagem.data < melhor.pesagem.data)
    )
      melhor = { dias, pesagem }
  }
  return melhor?.pesagem ?? null
}

export function textoDoPeso(pesagens: Pesagem[], data: DataISO): string | null {
  const pesagem = pesoMaisProximo(pesagens, data)
  if (!pesagem) return null
  const peso = fmtPeso(pesagem.pesoKg)
  return pesagem.data === data ? peso : `${peso} em ${diaMes(pesagem.data)}`
}

export function posesParaComparar(fotos: Foto[]): Pose[] {
  return POSES.map((p) => p.valor).filter((pose) => fotos.filter((f) => f.pose === pose).length > 1)
}

export function parDaPose(fotos: Foto[], pose: Pose): [Foto, Foto] | null {
  const daPose = maisNovasPrimeiro(fotos.filter((f) => f.pose === pose))
  return daPose.length > 1 ? [daPose[daPose.length - 1], daPose[0]] : null
}

export function textoEntreDatas(a: DataISO, b: DataISO): string {
  const dias = Math.abs(diferencaDias(a, b))
  if (!dias) return 'No mesmo dia'
  return dias === 1 ? '1 dia entre elas' : `${dias} dias entre elas`
}
