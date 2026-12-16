import { z } from 'zod'
import type { DataISO } from '@/tipos'

const esquema = z.object({
  versao: z.string().regex(/^\d+\.\d+\.\d+$/),
  versionCode: z.number().int().positive(),
  tamanho: z.number().int().positive(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  minSdk: z.number().int().positive(),
  publicadaEm: z.string(),
  novidades: z.array(z.string().min(1).max(80)).min(1).max(4),
})

export type VersaoPublicada = z.infer<typeof esquema>

export interface VersaoInstalada {
  versao: string
  versionCode: number
}

export interface Consulta {
  dia: DataISO
  ligada: boolean
  instalada: VersaoInstalada
  sdk: number
  publicada: VersaoPublicada | null
}

export const ROTAS_DO_AVISO = ['/', '/calendario', '/progresso', '/amigos', '/perfil']

export function lerPublicada(texto: string | null): VersaoPublicada | null {
  if (!texto) return null
  try {
    return esquema.safeParse(JSON.parse(texto)).data ?? null
  } catch {
    return null
  }
}

export function temNova(
  c: Pick<Consulta, 'instalada' | 'sdk' | 'publicada'> | null | undefined,
): boolean {
  if (!c?.publicada) return false
  return c.publicada.versionCode > c.instalada.versionCode && c.sdk >= c.publicada.minSdk
}

interface Momento {
  avisadaEm: DataISO | null
  hoje: DataISO
  emAndamento: boolean
  rota: string
}

export function avisar(consulta: Consulta | null, m: Momento): boolean {
  return (
    temNova(consulta) && m.avisadaEm !== m.hoje && !m.emAndamento && ROTAS_DO_AVISO.includes(m.rota)
  )
}

export function precisaConsultar(
  consulta: Consulta | null,
  hoje: DataISO,
  versaoDoApp: string,
): boolean {
  return consulta?.dia !== hoje || consulta.instalada.versao !== versaoDoApp
}

export function tamanhoEmMb(bytes: number): string {
  return `${Math.ceil(bytes / 1024 / 1024)} MB`
}
