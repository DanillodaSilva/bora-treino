import type { DataISO, PassosDia, Pesagem } from '@/tipos'
import { hojeISO, somarDias } from './datas'

export interface PesoLido {
  id: string
  quando: string
  kg: number
}

export const DIAS_SAUDE = 30
export const RELER_DIAS = 2
export const INTERVALO_LEITURA_MS = 15 * 60_000
const KG_MIN = 25
const KG_MAX = 350

export function idPesagemSaude(data: DataISO): string {
  return `saude-${data}`
}

export function doHealthConnect(p: Pick<Pesagem, 'origem'>): boolean {
  return p.origem === 'health_connect'
}

export function ultimoPesoPorDia(lidos: PesoLido[]): Map<DataISO, PesoLido> {
  const porDia = new Map<DataISO, PesoLido>()
  for (const p of lidos) {
    if (!(p.kg >= KG_MIN && p.kg <= KG_MAX)) continue
    const dia = hojeISO(new Date(p.quando))
    const atual = porDia.get(dia)
    if (!atual || Date.parse(p.quando) > Date.parse(atual.quando)) porDia.set(dia, p)
  }
  return porDia
}

export function pesagensParaGravar(
  lidos: PesoLido[],
  pesagens: Pesagem[],
  ignorados: string[],
): Pesagem[] {
  const recusados = new Set(ignorados)
  const gravar: Pesagem[] = []
  for (const [data, lido] of ultimoPesoPorDia(lidos)) {
    if (recusados.has(lido.id)) continue
    const id = idPesagemSaude(data)
    const doDia = pesagens.filter((p) => p.data === data)
    const ocupado = pesagens.some((p) => p.id === id && p.data !== data)
    if (ocupado || doDia.some((p) => !doHealthConnect(p))) continue
    const existente = doDia[0]
    const pesoKg = Math.round(lido.kg * 10) / 10
    if (existente?.pesoKg === pesoKg && existente.origemId === lido.id) continue
    gravar.push({
      ...(existente ?? { cinturaCm: null, nota: null }),
      id: existente?.id ?? id,
      data,
      pesoKg,
      origem: 'health_connect',
      origemId: lido.id,
    })
  }
  return gravar
}

export function duplicadasDaSaude(pesagens: Pesagem[]): string[] {
  const manuais = new Set(pesagens.filter((p) => !doHealthConnect(p)).map((p) => p.data))
  return pesagens.filter((p) => doHealthConnect(p) && manuais.has(p.data)).map((p) => p.id)
}

export function lerPesosDesde(ultima: string | null, agora: Date): Date {
  const limite = new Date(agora)
  limite.setDate(limite.getDate() - DIAS_SAUDE)
  if (!ultima) return limite
  const desde = new Date(ultima)
  desde.setDate(desde.getDate() - RELER_DIAS)
  return desde < limite ? limite : desde
}

export function semanaDePassos(passos: PassosDia[], hoje: DataISO): PassosDia[] {
  const totais = new Map(passos.map((p) => [p.data, p]))
  return Array.from({ length: 7 }, (_, i) => {
    const data = somarDias(hoje, i - 6)
    return totais.get(data) ?? { data, total: 0, lidoEm: '' }
  })
}

export function mediaDePassos(dias: PassosDia[]): number {
  return dias.length ? Math.round(dias.reduce((s, d) => s + d.total, 0) / dias.length) : 0
}

export function textoUltimaLeitura(ultima: string | null, agora: Date): string {
  if (!ultima) return 'Ainda não leu'
  const min = Math.floor((agora.getTime() - Date.parse(ultima)) / 60_000)
  if (min < 1) return 'Última leitura agora'
  if (min < 60) return `Última leitura há ${min} min`
  const horas = Math.floor(min / 60)
  if (horas < 24) return `Última leitura há ${horas} h`
  const dias = Math.floor(horas / 24)
  return `Última leitura há ${dias} ${dias === 1 ? 'dia' : 'dias'}`
}
