import { PDFCheckBox, PDFDocument, PDFTextField } from 'pdf-lib'
import type { DiaSemana } from '@/tipos'
import { agruparLinhas, type PaginaTexto } from './extrairTexto'
import {
  ALTURA,
  ALTURA_LINHA,
  campoCelula,
  campoDia,
  campoNome,
  COLUNAS_MODELO,
  DIAS_Y,
  LARGURA,
  LETRAS_MODELO,
  LINHAS_POR_TREINO,
  TABELA_TOPO,
  TITULO_MODELO,
  type ColunaModelo,
} from './modeloPdf'
import {
  avisarConjuntoGrande,
  normalizarCarga,
  normalizarData,
  normalizarDescanso,
  normalizarReps,
  normalizarSeries,
  novosAvisos,
  separarJuncao,
  vazio,
  type Avisos,
} from './normalizar'
import type { ExercicioFonte, FichaFonte, Leitura, TreinoFonte } from './tipos'

type Celulas = Record<ColunaModelo, string>

function exercicioDasCelulas(c: Celulas, avisos: Avisos): ExercicioFonte | null {
  const { nome, ...juncao } = separarJuncao(c.nome)
  if (!nome) return null
  return {
    nome,
    series: normalizarSeries(c.series, nome, avisos),
    ...normalizarReps(c.reps, nome, avisos),
    descansoSeg: normalizarDescanso(c.descanso, nome, avisos),
    cargaKg: normalizarCarga(c.carga, nome, avisos),
    observacao: c.obs.trim() || null,
    confianca: 'alta',
    ...juncao,
  }
}

function montarTreino(
  letra: string,
  nome: string,
  dias: DiaSemana[],
  linhas: Celulas[],
  avisos: Avisos,
): TreinoFonte | null {
  const exercicios = linhas
    .map((c) => exercicioDasCelulas(c, avisos))
    .filter((e): e is ExercicioFonte => e !== null)
  if (!exercicios.length) {
    if (nome.trim() || dias.length) avisos.lista.push(`Treino ${letra} sem exercícios foi ignorado`)
    return null
  }
  avisarConjuntoGrande(letra, exercicios, avisos)
  return { letra, nome: nome.trim() || `Treino ${letra}`, dias, exercicios }
}

export async function temCampoDoModelo(bytes: Uint8Array): Promise<PDFDocument | null> {
  try {
    const doc = await PDFDocument.load(bytes, { updateMetadata: false })
    const campos = doc.getForm().getFields()
    return campos.some((f) => f.getName() === 'bora_modelo_versao') ? doc : null
  } catch {
    return null
  }
}

export function lerFormulario(doc: PDFDocument): Leitura {
  const form = doc.getForm()
  const avisos = novosAvisos()
  const nomes = new Set(form.getFields().map((f) => f.getName()))
  const texto = (nome: string) => {
    if (!nomes.has(nome)) return ''
    const f = form.getField(nome)
    return f instanceof PDFTextField ? (f.getText() ?? '') : ''
  }
  const marcado = (nome: string) => {
    if (!nomes.has(nome)) return false
    const f = form.getField(nome)
    return f instanceof PDFCheckBox && f.isChecked()
  }

  const treinos: TreinoFonte[] = []
  for (const letra of LETRAS_MODELO) {
    const dias = Array.from({ length: 7 }, (_, i) => i)
      .filter((i) => marcado(campoDia(letra, i)))
      .map((i) => (i + 1) as DiaSemana)
    const linhas = Array.from({ length: LINHAS_POR_TREINO }, (_, linha) => {
      const c = {} as Celulas
      for (const col of COLUNAS_MODELO) c[col.chave] = texto(campoCelula(letra, linha, col.chave))
      return c
    })
    const t = montarTreino(letra, texto(campoNome(letra)), dias, linhas, avisos)
    if (t) treinos.push(t)
  }

  const fonte: FichaFonte = {
    nome: texto('ficha_nome').trim() || 'Ficha importada',
    inicio: normalizarData(texto('ficha_inicio')),
    observacoes: texto('ficha_obs').trim() || null,
    treinos,
  }
  if (!vazio(texto('ficha_inicio')) && !fonte.inicio)
    avisos.lista.push('Data de início não reconhecida')
  return { origem: 'modelo', fonte, naoReconhecidas: [], avisos: avisos.lista }
}

export function ehModeloAchatado(paginas: PaginaTexto[]): boolean {
  return paginas.some((p) => p.itens.some((i) => i.str.includes(TITULO_MODELO)))
}

function escalar(p: PaginaTexto): PaginaTexto {
  const ex = LARGURA / p.largura
  const ey = ALTURA / p.altura
  if (Math.abs(ex - 1) < 0.001 && Math.abs(ey - 1) < 0.001) return p
  return {
    largura: LARGURA,
    altura: ALTURA,
    itens: p.itens.map((i) => ({ ...i, x: i.x * ex, y: i.y * ey, largura: i.largura * ex })),
  }
}

function textoNaFaixa(p: PaginaTexto, yMin: number, yMax: number, xMin = 0, xMax = LARGURA) {
  return agruparLinhas(
    p.itens.filter((i) => i.y >= yMin && i.y <= yMax && i.x >= xMin && i.x < xMax),
    3,
  )
    .map((l) => l.map((i) => i.str).join(' '))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const TOL_COLUNA = 6

function colunaDe(x: number): ColunaModelo | null {
  for (const c of COLUNAS_MODELO) {
    if (x >= c.x - TOL_COLUNA && x < c.x + c.largura - TOL_COLUNA) return c.chave
  }
  return null
}

export function lerModeloAchatado(paginasBrutas: PaginaTexto[]): Leitura {
  const paginas = paginasBrutas.map(escalar)
  const avisos = novosAvisos()
  const inicioCapa = paginas.findIndex((p) => p.itens.some((i) => i.str.includes(TITULO_MODELO)))
  const capa = paginas[inicioCapa]
  const nome = textoNaFaixa(capa, ALTURA - 144, ALTURA - 122)
  const inicioTexto = textoNaFaixa(capa, ALTURA - 194, ALTURA - 172)
  const obs = textoNaFaixa(capa, ALTURA - 284, ALTURA - 224)

  const treinos: TreinoFonte[] = []
  paginas.slice(inicioCapa + 1, inicioCapa + 1 + LETRAS_MODELO.length).forEach((p, indice) => {
    const letra = LETRAS_MODELO[indice]
    const nomeTreino = textoNaFaixa(p, ALTURA - 116, ALTURA - 94)
    const dias: DiaSemana[] = []
    for (let i = 0; i < 7; i++) {
      const x = 40 + i * 72
      const marca = p.itens.some(
        (it) => it.x >= x - 2 && it.x <= x + 14 && it.y >= DIAS_Y - 3 && it.y <= DIAS_Y + 16,
      )
      if (marca) dias.push((i + 1) as DiaSemana)
    }
    const linhas: Celulas[] = []
    for (let linha = 0; linha < LINHAS_POR_TREINO; linha++) {
      const topo = TABELA_TOPO - linha * ALTURA_LINHA
      const base = topo - ALTURA_LINHA
      const c: Celulas = { nome: '', series: '', reps: '', descanso: '', carga: '', obs: '' }
      const itens = p.itens.filter((i) => i.y > base && i.y < topo).sort((a, b) => a.x - b.x)
      for (const it of itens) {
        const col = colunaDe(it.x)
        if (col) c[col] = `${c[col]} ${it.str}`.trim()
      }
      linhas.push(c)
    }
    const t = montarTreino(letra, nomeTreino, dias, linhas, avisos)
    if (t) treinos.push(t)
  })

  const fonte: FichaFonte = {
    nome: nome || 'Ficha importada',
    inicio: normalizarData(inicioTexto),
    observacoes: obs || null,
    treinos,
  }
  return { origem: 'modelo', fonte, naoReconhecidas: [], avisos: avisos.lista }
}
