import type { EstadoSync } from '@/db/banco'

export const SEM_INTERNET = 'Sem internet.'
export const DIA_MS = 86_400_000

export type TipoStatus = 'salvo' | 'esperando' | 'offline' | 'sincronizando' | 'erro'

export interface StatusNuvem {
  tipo: TipoStatus
  texto: string
}

export function haQuanto(iso: string, agora: Date): string {
  const min = Math.floor((agora.getTime() - new Date(iso).getTime()) / 60_000)
  if (min < 1) return 'agora há pouco'
  if (min < 60) return `há ${min} min`
  const horas = Math.floor(min / 60)
  if (horas < 24) return `há ${horas} h`
  const dias = Math.floor(horas / 24)
  return dias === 1 ? 'há 1 dia' : `há ${dias} dias`
}

function alteracoes(n: number): string {
  return n === 1 ? '1 alteração esperando' : `${n} alterações esperando`
}

export function statusDaNuvem(
  estado: EstadoSync | null | undefined,
  sincronizando: boolean,
  online: boolean,
  agora: Date,
): StatusNuvem {
  if (sincronizando) return { tipo: 'sincronizando', texto: 'Sincronizando…' }
  const pendentes = estado?.pendentes ?? 0
  const semRede = !online || estado?.ultimoErro === SEM_INTERNET
  if (estado?.ultimoErro && !semRede) return { tipo: 'erro', texto: 'Erro ao salvar na nuvem' }
  if (pendentes > 0 && semRede)
    return { tipo: 'offline', texto: `Sem internet · ${alteracoes(pendentes)}` }
  if (pendentes > 0) return { tipo: 'esperando', texto: alteracoes(pendentes) }
  const quando = estado?.sincronizadoEm
  return {
    tipo: 'salvo',
    texto: quando ? `Tudo salvo na nuvem · ${haQuanto(quando, agora)}` : 'Tudo salvo na nuvem',
  }
}

export function pendenteHaMaisDeUmDia(estado: EstadoSync | null | undefined, agora: Date): boolean {
  if (!estado?.pendenteDesde || !estado.pendentes) return false
  return agora.getTime() - new Date(estado.pendenteDesde).getTime() > DIA_MS
}
