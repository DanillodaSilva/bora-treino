export interface AvisoDescanso {
  texto: string
  fimTexto: string
}

export interface BlocoDoAviso {
  nome: string
  series: { id: string; feita: boolean }[]
}

export function avisoDescanso(blocos: BlocoDoAviso[], feitaId: string): AvisoDescanso {
  for (const b of blocos) {
    const i = b.series.findIndex((s) => !s.feita && s.id !== feitaId)
    if (i < 0) continue
    const alvo = `série ${i + 1} de ${b.series.length} do ${b.nome}`
    return { texto: `Próxima: ${alvo}`, fimTexto: `Bora pra ${alvo}` }
  }
  return { texto: 'Última série feita', fimTexto: 'Treino completo! Abra o Bora para concluir.' }
}

export const DIAS_SEM_PERGUNTAR = 30

export function podePerguntarDescanso(perguntadoEm: number | null, agora: number): boolean {
  return perguntadoEm === null || agora - perguntadoEm >= DIAS_SEM_PERGUNTAR * 86_400_000
}
