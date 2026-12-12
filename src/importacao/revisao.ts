import { NOMES_DIAS } from '@/dominio/datas'
import type { DiaSemana, OrigemFicha } from '@/tipos'
import { exercicioVazio, LETRAS, MAX_TREINOS, treinoVazio, type RascunhoFicha } from './tipos'

const DIAS: DiaSemana[] = [1, 2, 3, 4, 5, 6, 7]

export function rotuloOrigem(origem: OrigemFicha, temAvisos: boolean): string {
  if (origem === 'modelo') return temAvisos ? 'Lido do modelo' : 'Lido do modelo — tudo certo'
  if (origem === 'sintaxe') return 'Lido pela sintaxe'
  if (origem === 'pronta') return 'Ficha pronta'
  if (origem === 'amigo') return 'Recebida de um amigo'
  return 'Leitura aproximada — confira tudo'
}

function lista(itens: string[]): string {
  if (itens.length <= 1) return itens.join('')
  return `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`
}

export function avisosDoRascunho(r: RascunhoFicha): string[] {
  const avisos: string[] = []
  const comExercicios = r.treinos.filter((t) => t.exercicios.length > 0)
  if (!comExercicios.length) return avisos

  const semDia = r.treinos
    .map((t, i) => ({ t, letra: LETRAS[i] }))
    .filter(({ t }) => t.exercicios.length > 0 && t.dias.length === 0)
  if (semDia.length)
    avisos.push(
      `${semDia.length === 1 ? 'Treino' : 'Treinos'} ${lista(semDia.map((x) => x.letra))} sem dia marcado`,
    )

  for (const d of DIAS) {
    const letras = r.treinos
      .map((t, i) => (t.exercicios.length > 0 && t.dias.includes(d) ? LETRAS[i] : null))
      .filter((x): x is (typeof LETRAS)[number] => x !== null)
    if (letras.length > 1)
      avisos.push(`${NOMES_DIAS[d].longo} tem ${letras.length} treinos (${lista(letras)})`)
  }
  return avisos
}

export function diasDeDescanso(r: RascunhoFicha): string | null {
  const usados = new Set(r.treinos.filter((t) => t.exercicios.length > 0).flatMap((t) => t.dias))
  if (!usados.size) return null
  const livres = DIAS.filter((d) => !usados.has(d))
  if (!livres.length) return null
  return `Descanso: ${lista(livres.map((d) => NOMES_DIAS[d].curto.toLowerCase()))}`
}

export function virarExercicio(r: RascunhoFicha, linha: string): RascunhoFicha {
  const nome = linha.replace(/\s+/g, ' ').trim().slice(0, 60)
  const exercicio = { ...exercicioVazio(nome), confianca: 'baixa' as const }
  const treinos = r.treinos.length ? r.treinos : [treinoVazio(0)]
  const alvo = treinos.length - 1
  return {
    ...r,
    treinos: treinos
      .slice(0, MAX_TREINOS)
      .map((t, i) => (i === alvo ? { ...t, exercicios: [...t.exercicios, exercicio] } : t)),
  }
}
