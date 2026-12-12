import { LETRAS } from './tipos'
import {
  avisarConjuntoGrande,
  normalizarCarga,
  normalizarData,
  normalizarDescanso,
  normalizarDias,
  normalizarReps,
  normalizarSeries,
  novosAvisos,
  semAcentos,
  separarJuncao,
} from './normalizar'
import type { FichaFonte, Leitura, TreinoFonte } from './tipos'

const RE_FICHA = /^ficha\s*:\s*(.*)$/i
const RE_INICIO = /^inicio\s*:\s*(.*)$/i
const RE_TREINO = /^treino\s+([a-f1-6])\s*:\s*(.*)$/i
const RE_DIAS = /^dias?\s*:\s*(.*)$/i
const RE_NUMERACAO = /^\s*(?:\d{1,2}\s*[.)\-–]|[•\-–*])\s*/

export function ehSintaxe(linhas: string[]): boolean {
  return linhas.some((l) => {
    const t = semAcentos(l.trim())
    return RE_FICHA.test(t) || RE_TREINO.test(t)
  })
}

export function lerSintaxe(linhas: string[]): Leitura {
  const avisos = novosAvisos()
  const naoReconhecidas: string[] = []
  const fonte: FichaFonte = { nome: 'Ficha importada', inicio: null, treinos: [] }
  let atual: TreinoFonte | null = null

  for (const bruta of linhas) {
    const linha = bruta.trim()
    if (!linha) continue
    const chave = semAcentos(linha)
    let m: RegExpMatchArray | null
    if (RE_FICHA.test(chave)) {
      fonte.nome = linha.slice(linha.indexOf(':') + 1).trim() || fonte.nome
      continue
    }
    if ((m = chave.match(RE_INICIO))) {
      fonte.inicio = normalizarData(m[1])
      if (!fonte.inicio) avisos.lista.push(`Data de início "${m[1].trim()}" não reconhecida`)
      continue
    }
    if ((m = chave.match(RE_TREINO))) {
      const id = m[1].toUpperCase()
      const letra = /\d/.test(id) ? LETRAS[Number(id) - 1] : id
      atual = {
        letra,
        nome: linha.slice(linha.indexOf(':') + 1).trim() || `Treino ${letra}`,
        dias: [],
        exercicios: [],
      }
      fonte.treinos.push(atual)
      continue
    }
    if ((m = chave.match(RE_DIAS))) {
      if (atual) atual.dias = normalizarDias(m[1])
      else naoReconhecidas.push(linha)
      continue
    }
    if (linha.includes('|')) {
      const partes = linha
        .replace(RE_NUMERACAO, '')
        .split('|')
        .map((p) => p.trim())
      const { nome, ...juncao } = separarJuncao(partes[0])
      if (!nome) {
        naoReconhecidas.push(linha)
        continue
      }
      if (!atual) {
        atual = { letra: 'A', nome: 'Treino A', dias: [], exercicios: [] }
        fonte.treinos.push(atual)
      }
      atual.exercicios.push({
        nome,
        series: normalizarSeries(partes[1], nome, avisos),
        ...normalizarReps(partes[2], nome, avisos),
        descansoSeg: normalizarDescanso(partes[3], nome, avisos),
        cargaKg: normalizarCarga(partes[4], nome, avisos),
        observacao: partes.slice(5).join(' | ').trim() || null,
        confianca: 'alta',
        ...juncao,
      })
      continue
    }
    naoReconhecidas.push(linha)
  }

  const comExercicios = fonte.treinos.filter((t) => {
    avisarConjuntoGrande(t.letra ?? '', t.exercicios, avisos)
    if (t.exercicios.length) return true
    avisos.lista.push(`Treino ${t.letra} sem exercícios foi ignorado`)
    return false
  })
  return {
    origem: 'sintaxe',
    fonte: { ...fonte, treinos: comExercicios },
    naoReconhecidas,
    avisos: avisos.lista,
  }
}
