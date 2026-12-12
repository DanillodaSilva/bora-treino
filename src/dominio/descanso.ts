import { depoisDeMarcar } from './ordem'

export interface AvisoDescanso {
  texto: string
  fimTexto: string
}

export interface BlocoDoAviso {
  nome: string
  series: { id: string; feita: boolean }[]
  conjunto?: string | null
}

export function avisoDescanso(blocos: BlocoDoAviso[], feitaId: string): AvisoDescanso {
  const { proxima } = depoisDeMarcar(blocos, feitaId)
  if (proxima) {
    const { bloco, indice } = proxima
    const alvo = `série ${indice + 1} de ${bloco.series.length} do ${bloco.nome}`
    return { texto: `Próxima: ${alvo}`, fimTexto: `Bora pra ${alvo}` }
  }
  return { texto: 'Última série feita', fimTexto: 'Treino completo! Abra o Bora para concluir.' }
}

export const DIAS_SEM_PERGUNTAR = 30

export function podePerguntarDescanso(perguntadoEm: number | null, agora: number): boolean {
  return perguntadoEm === null || agora - perguntadoEm >= DIAS_SEM_PERGUNTAR * 86_400_000
}
