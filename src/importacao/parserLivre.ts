import { caixaDeFrase } from '@/dominio/formatos'
import type { DiaSemana } from '@/tipos'
import { agruparLinhas, textoDaLinha, type PaginaTexto } from './extrairTexto'
import {
  lerTempo,
  normalizarCarga,
  normalizarDescanso,
  normalizarDias,
  normalizarSeries,
  novosAvisos,
  RE_SERIES_TEMPO,
  semAcentos,
  soDias,
  type Avisos,
} from './normalizar'
import type { Confianca, ExercicioFonte, FichaFonte, Leitura, TreinoFonte } from './tipos'

const RE_CABECALHO = /^(treino\s*[a-f1-6]\b|dia\s*[1-7]\b|[a-f]\s*[-–:]\s)/i
const RE_SERIES_REPS =
  /(\d{1,2})\s*[x×X]\s*(\d{1,3})(?:\s*(?:-|–|a|à|\/)\s*(\d{1,3})(?!\d)(?!\s*(?:[.,]\d+)?\s*kg))?/
const RE_CARGA = /(\d+(?:[.,]\d+)?)\s*kg/i
const RE_NUMERACAO = /^\s*(?:\d{1,2}\s*[.)\-–]\s*|[•·\-–*]\s*)/
const RE_SO_NUMEROS = /^\s*\d+(?:[.,]\d+)?(?:\s+\d+(?:[.,]\d+)?){1,3}\s*$/
const RE_NOME_E_NUMEROS =
  /^(.*?\p{L}.*?)\s+(\d{1,2})\s+(\d{1,3})(?:\s+(\d{1,3}))?(?:\s+(\d+(?:[.,]\d+)?))?\s*$/u

function temLetras(t: string) {
  return /\p{L}{2,}/u.test(t)
}

function descansoDe(resto: string, avisos: Avisos, nome: string): number | null {
  const t = semAcentos(resto.toLowerCase())
  const candidatos = [
    t.match(/descanso\s*:?\s*(\d+\s*(?::\d{2}|min(?:\s*\d+)?|s\b|seg\b|")?)/)?.[1],
    t.match(/\b(\d+:\d{2})\b/)?.[1],
    t.match(/\b(\d+\s*min)\b/)?.[1],
    t.match(/\b(\d+)\s*(?:s|seg|segundos)\b/)?.[1],
    t.match(/\b(\d+)"/)?.[0],
  ]
  const achado = candidatos.find(Boolean)
  return achado ? normalizarDescanso(achado, nome, avisos) : null
}

function limparNome(t: string) {
  return t
    .replace(RE_NUMERACAO, '')
    .replace(/[\s\-–:|,]+$/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

const RE_CONJUNTO = /\b(?:(?:bi|tri|super)[\s-]?set|conjugad[oa])\b/i
const AVISO_CONJUNTO = "Achei 'bi-set' na ficha. Junte os exercícios no editor."

function exercicioPorTempo(linha: string, avisos: Avisos): ExercicioFonte | null {
  const m = linha.match(RE_SERIES_TEMPO)
  const tempo = m && lerTempo(m[2])
  if (!m || !tempo || tempo.segMax > tempo.segMin * 3) return null
  const nome = limparNome(linha.slice(0, m.index))
  if (!temLetras(nome)) return null
  const carga = linha.match(RE_CARGA)
  const series = normalizarSeries(m[1], nome, avisos)
  return {
    nome,
    series,
    repsMin: null,
    repsMax: null,
    repsTexto: null,
    tipo: 'tempo',
    ...tempo,
    descansoSeg: descansoDe(linha.slice(m.index! + m[0].length), avisos, nome),
    cargaKg: carga ? normalizarCarga(carga[1], nome, avisos) : null,
    observacao: null,
    confianca: series === null ? 'baixa' : 'alta',
  }
}

function exercicioDaLinha(linha: string, avisos: Avisos): ExercicioFonte | null {
  const m = linha.match(RE_SERIES_REPS)
  if (!m || m.index === undefined) return null
  const nome = limparNome(linha.slice(0, m.index))
  if (!temLetras(nome)) return null
  const resto = linha.slice(m.index + m[0].length)
  const series = normalizarSeries(m[1], nome, avisos)
  const a = Number(m[2])
  const b = m[3] !== undefined ? Number(m[3]) : a
  const [min, max] = a <= b ? [a, b] : [b, a]
  const repsMin = min >= 1 && min <= 100 ? min : null
  const repsMax = max >= 1 && max <= 100 ? max : null
  if (repsMin === null || repsMax === null)
    avisos.lista.push(`${nome}: repetições fora de 1–100, descartadas`)
  const carga = linha.match(RE_CARGA)
  let confianca: Confianca = 'alta'
  if (series === null || repsMin === null || nome.replace(/\P{L}/gu, '').length < 3)
    confianca = 'baixa'
  return {
    nome,
    series,
    repsMin,
    repsMax,
    repsTexto: null,
    descansoSeg: descansoDe(resto, avisos, nome),
    cargaKg: carga ? normalizarCarga(carga[1], nome, avisos) : null,
    observacao: null,
    confianca,
  }
}

function exercicioDeNumeros(nome: string, numeros: string[], avisos: Avisos): ExercicioFonte {
  const [s, r, d, c] = numeros
  const reps = r !== undefined ? Number(r) : null
  return {
    nome: limparNome(nome),
    series: normalizarSeries(s, nome, avisos),
    repsMin: reps !== null && reps >= 1 && reps <= 100 ? reps : null,
    repsMax: reps !== null && reps >= 1 && reps <= 100 ? reps : null,
    repsTexto: null,
    descansoSeg: d !== undefined ? normalizarDescanso(d, nome, avisos) : null,
    cargaKg: c !== undefined ? normalizarCarga(c, nome, avisos) : null,
    observacao: null,
    confianca: 'media',
  }
}

function cabecalho(linha: string): { nome: string; dia: DiaSemana | null } | null {
  const t = semAcentos(linha.trim())
  const m = t.match(RE_CABECALHO)
  if (m) {
    const resto = linha
      .trim()
      .slice(m[0].length)
      .replace(/^[\s\-–—:.]+/, '')
      .trim()
    const rotulo = caixaDeFrase(
      linha
        .trim()
        .slice(0, m[0].length)
        .replace(/[\s\-–—:]+$/, ''),
    )
    return { nome: resto ? caixaDeFrase(resto) : rotulo, dia: null }
  }
  if (soDias(linha)) {
    const dias = normalizarDias(linha)
    if (dias.length === 1) {
      return { nome: caixaDeFrase(linha.replace(/[:\s]+$/, '')), dia: dias[0] }
    }
  }
  return null
}

function repetidasEmTodas(paginas: string[][]): Set<string> {
  if (paginas.length < 2) return new Set()
  const [primeira, ...resto] = paginas.map((p) => new Set(p))
  return new Set([...primeira].filter((l) => resto.every((p) => p.has(l))))
}

export function lerLivre(paginas: PaginaTexto[]): Leitura {
  const avisos = novosAvisos()
  const porPagina = paginas.map((p) => agruparLinhas(p.itens, 2).map(textoDaLinha).filter(Boolean))
  const repetidas = repetidasEmTodas(porPagina)
  const linhas = porPagina.flat().filter((l) => !repetidas.has(l))

  if (linhas.some((l) => RE_CONJUNTO.test(l))) avisos.lista.push(AVISO_CONJUNTO)

  const treinos: TreinoFonte[] = []
  const naoReconhecidas: string[] = []
  let atual: TreinoFonte | null = null
  const garantirTreino = () => {
    if (!atual) {
      atual = {
        nome: `Treino ${String.fromCharCode(65 + treinos.length)}`,
        dias: [],
        exercicios: [],
      }
      treinos.push(atual)
    }
    return atual
  }

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i]
    const cab = cabecalho(linha)
    if (cab) {
      atual = { nome: cab.nome, dias: cab.dia ? [cab.dia] : [], exercicios: [] }
      treinos.push(atual)
      continue
    }
    if (soDias(linha)) {
      const t = garantirTreino()
      t.dias = [...new Set([...t.dias, ...normalizarDias(linha)])].sort((a, b) => a - b)
      continue
    }
    const ex = exercicioPorTempo(linha, avisos) ?? exercicioDaLinha(linha, avisos)
    if (ex) {
      garantirTreino().exercicios.push(ex)
      continue
    }
    const proxima = linhas[i + 1]
    if (temLetras(linha) && proxima !== undefined && RE_SO_NUMEROS.test(proxima)) {
      garantirTreino().exercicios.push(
        exercicioDeNumeros(linha, proxima.trim().split(/\s+/), avisos),
      )
      i++
      continue
    }
    const soltos = linha.match(RE_NOME_E_NUMEROS)
    if (soltos && temLetras(soltos[1]) && !/p[aá]gina/i.test(soltos[1])) {
      garantirTreino().exercicios.push(
        exercicioDeNumeros(
          soltos[1],
          soltos.slice(2).filter((x): x is string => x !== undefined),
          avisos,
        ),
      )
      continue
    }
    if (temLetras(linha)) naoReconhecidas.push(linha)
  }

  const fonte: FichaFonte = {
    nome: 'Ficha importada',
    treinos: treinos.filter((t) => {
      if (t.exercicios.length) return true
      avisos.lista.push(`${t.nome} sem exercícios foi ignorado`)
      return false
    }),
  }
  return { origem: 'livre', fonte, naoReconhecidas, avisos: avisos.lista }
}
