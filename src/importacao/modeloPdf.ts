import {
  PDFCheckBox,
  PDFDocument,
  PDFName,
  PDFPage,
  rgb,
  StandardFonts,
  beginText,
  endText,
  popGraphicsState,
  pushGraphicsState,
  setFillingColor,
  setFontAndSize,
  showText,
  moveText,
  rectangle,
  setLineWidth,
  setStrokingColor,
  stroke,
  type PDFFont,
} from 'pdf-lib'
import type { DiaSemana } from '../tipos/index.ts'
import type { ExercicioFonte, FichaFonte } from './tipos.ts'

export const TITULO_MODELO = 'Bora — Modelo de ficha de treino'
export const VERSAO_MODELO = '1'
export const LETRAS_MODELO = ['A', 'B', 'C', 'D', 'E', 'F'] as const
export const LINHAS_POR_TREINO = 10
export const SIGLAS_DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'] as const
const ROTULOS_DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

export type ColunaModelo = 'nome' | 'series' | 'reps' | 'descanso' | 'carga' | 'obs'

export const LARGURA = 595.28
export const ALTURA = 841.89
const MARGEM = 40

export const COLUNAS_MODELO: { chave: ColunaModelo; titulo: string; x: number; largura: number }[] =
  [
    { chave: 'nome', titulo: 'Exercício', x: 40, largura: 170 },
    { chave: 'series', titulo: 'Séries', x: 210, largura: 40 },
    { chave: 'reps', titulo: 'Repetições', x: 250, largura: 62 },
    { chave: 'descanso', titulo: 'Descanso (s)', x: 312, largura: 62 },
    { chave: 'carga', titulo: 'Carga inicial (kg)', x: 374, largura: 80 },
    { chave: 'obs', titulo: 'Observação', x: 454, largura: 101 },
  ]

export const TABELA_TOPO = 630
export const ALTURA_LINHA = 30
export const DIAS_Y = 672
export const TAMANHO_FONTE_CAMPO = 10

export const campoNome = (l: string) => `t${l}_nome`
export const campoDia = (l: string, i: number) => `t${l}_dia_${SIGLAS_DIAS[i]}`
export const campoCelula = (l: string, linha: number, coluna: ColunaModelo) =>
  `t${l}_ex${String(linha + 1).padStart(2, '0')}_${coluna}`

const CINZA = rgb(0.42, 0.42, 0.45)
const LINHA = rgb(0.82, 0.82, 0.85)
const LARANJA = rgb(0.98, 0.45, 0.09)

function numero(n: number | null | undefined): string {
  if (n === null || n === undefined) return ''
  return String(n).replace('.', ',')
}

function textoReps(e: ExercicioFonte): string {
  if (e.tipo === 'tempo' && e.segMin && e.segMax)
    return e.segMin === e.segMax ? `${e.segMax}s` : `${e.segMin}-${e.segMax}s`
  if (e.repsMin !== null && e.repsMax !== null) {
    return e.repsMin === e.repsMax ? String(e.repsMax) : `${e.repsMin}-${e.repsMax}`
  }
  return e.repsTexto ?? numero(e.repsMax ?? e.repsMin)
}

function caixaComX(doc: PDFDocument, fonte: PDFFont, cb: PDFCheckBox, tamanho: number) {
  const nomeFonte = 'Helv'
  const largura = fonte.widthOfTextAtSize('X', tamanho * 0.8)
  const caixa = [
    pushGraphicsState(),
    setStrokingColor(rgb(0.42, 0.42, 0.45)),
    setLineWidth(1),
    rectangle(0.5, 0.5, tamanho - 1, tamanho - 1),
    stroke(),
    popGraphicsState(),
  ]
  const ops = [
    ...caixa,
    pushGraphicsState(),
    beginText(),
    setFillingColor(rgb(0.1, 0.1, 0.12)),
    setFontAndSize(nomeFonte, tamanho * 0.8),
    moveText((tamanho - largura) / 2, tamanho * 0.2),
    showText(fonte.encodeText('X')),
    endText(),
    popGraphicsState(),
  ]
  const recursos = { Font: { [nomeFonte]: fonte.ref } }
  const ligado = doc.context.register(
    doc.context.formXObject(ops, { BBox: [0, 0, tamanho, tamanho], Resources: recursos }),
  )
  const desligado = doc.context.register(
    doc.context.formXObject(caixa, { BBox: [0, 0, tamanho, tamanho], Resources: recursos }),
  )
  for (const w of cb.acroField.getWidgets()) {
    const valor = w.getOnValue() ?? PDFName.of('Yes')
    w.setNormalAppearance(doc.context.obj({ [valor.decodeText()]: ligado, Off: desligado }))
  }
}

function rodape(pagina: PDFPage, fonte: PDFFont, n: number) {
  pagina.drawText(`Bora · página ${n} de 7`, {
    x: MARGEM,
    y: 24,
    size: 8,
    font: fonte,
    color: CINZA,
  })
}

export async function gerarModelo(preenchido?: FichaFonte): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.setTitle(TITULO_MODELO)
  doc.setCreator('Bora')
  doc.setProducer('Bora')
  const helv = await doc.embedFont(StandardFonts.Helvetica)
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold)
  const mono = await doc.embedFont(StandardFonts.Courier)
  const form = doc.getForm()

  const capa = doc.addPage([LARGURA, ALTURA])
  capa.drawRectangle({ x: 0, y: ALTURA - 8, width: LARGURA, height: 8, color: LARANJA })
  capa.drawText(TITULO_MODELO, { x: MARGEM, y: ALTURA - 64, size: 20, font: negrito })
  capa.drawText('Preencha os campos, salve o PDF e importe no app Bora.', {
    x: MARGEM,
    y: ALTURA - 84,
    size: 10,
    font: helv,
    color: CINZA,
  })

  const rotulo = (texto: string, y: number) =>
    capa.drawText(texto, { x: MARGEM, y, size: 9, font: negrito, color: CINZA })
  const campoTexto = (
    nome: string,
    y: number,
    largura: number,
    altura = 22,
    multilinha = false,
  ) => {
    const f = form.createTextField(nome)
    if (multilinha) f.enableMultiline()
    f.addToPage(capa, {
      x: MARGEM,
      y,
      width: largura,
      height: altura,
      font: helv,
      borderColor: LINHA,
      borderWidth: 1,
    })
    f.setFontSize(TAMANHO_FONTE_CAMPO)
    return f
  }

  rotulo('Nome da ficha', ALTURA - 116)
  const fNome = campoTexto('ficha_nome', ALTURA - 144, LARGURA - 2 * MARGEM)
  rotulo('Início (dd/mm/aaaa)', ALTURA - 166)
  const fInicio = campoTexto('ficha_inicio', ALTURA - 194, 140)
  rotulo('Observações', ALTURA - 216)
  const fObs = campoTexto('ficha_obs', ALTURA - 284, LARGURA - 2 * MARGEM, 60, true)

  const versao = form.createTextField('bora_modelo_versao')
  versao.setText(VERSAO_MODELO)
  versao.enableReadOnly()
  versao.addToPage(capa, { x: 0, y: 0, width: 1, height: 1, hidden: true, borderWidth: 0 })

  const instrucoes = [
    'Como usar',
    '1. Abra este PDF num leitor que preenche formulários (Edge, Chrome, Adobe ou o app de PDF do celular).',
    '2. Preencha uma página por treino: nome, dias e exercícios. Deixe em branco o que não usar.',
    '3. Salve o PDF e, no app Bora, toque em "Importar PDF".',
    '4. Confira a revisão e toque em "Salvar ficha".',
  ]
  instrucoes.forEach((t, i) =>
    capa.drawText(t, {
      x: MARGEM,
      y: ALTURA - 318 - i * 16,
      size: i === 0 ? 12 : 9.5,
      font: i === 0 ? negrito : helv,
    }),
  )

  const quadroY = ALTURA - 650
  capa.drawRectangle({
    x: MARGEM,
    y: quadroY - 16,
    width: LARGURA - 2 * MARGEM,
    height: 246,
    borderColor: LINHA,
    borderWidth: 1,
    color: rgb(0.98, 0.98, 0.98),
  })
  const quadro = [
    { t: 'Se preferir escrever no Word ou Google Docs', f: negrito, s: 11 },
    { t: 'Escreva assim, salve como PDF e importe. Uma linha por exercício:', f: helv, s: 9 },
    {
      t: 'nome | séries | repetições | descanso | carga | observação (do descanso em diante é opcional)',
      f: helv,
      s: 9,
    },
    { t: '', f: helv, s: 9 },
    { t: 'FICHA: Hipertrofia dezembro', f: mono, s: 9.5 },
    { t: 'INÍCIO: 01/12/2026', f: mono, s: 9.5 },
    { t: 'TREINO A: Peito, ombros e tríceps', f: mono, s: 9.5 },
    { t: 'DIAS: SEG, QUI', f: mono, s: 9.5 },
    { t: '1. Supino reto com barra | 4 | 8-10 | 90 | 40 | descer controlando', f: mono, s: 9.5 },
    { t: '2. Supino inclinado com halteres | 3 | 10-12 | 90 | 16', f: mono, s: 9.5 },
    { t: '+ Prancha | 3 | 30-45s | 90', f: mono, s: 9.5 },
    { t: 'O + junta com o exercício de cima (bi-set). 30-45s conta o tempo.', f: helv, s: 9 },
  ]
  quadro.forEach((l, i) =>
    capa.drawText(l.t, { x: MARGEM + 14, y: quadroY + 204 - i * 18, size: l.s, font: l.f }),
  )
  rodape(capa, helv, 1)

  if (preenchido) {
    fNome.setText(preenchido.nome)
    if (preenchido.inicio) {
      const [a, m, d] = preenchido.inicio.split('-')
      fInicio.setText(`${d}/${m}/${a}`)
    }
    if (preenchido.observacoes) fObs.setText(preenchido.observacoes)
  }

  LETRAS_MODELO.forEach((letra, indice) => {
    const pagina = doc.addPage([LARGURA, ALTURA])
    const treino = preenchido?.treinos[indice]
    pagina.drawRectangle({ x: 0, y: ALTURA - 8, width: LARGURA, height: 8, color: LARANJA })
    pagina.drawText(`Treino ${letra}`, { x: MARGEM, y: ALTURA - 60, size: 20, font: negrito })
    pagina.drawText('Nome do treino', {
      x: MARGEM,
      y: ALTURA - 88,
      size: 9,
      font: negrito,
      color: CINZA,
    })
    const nome = form.createTextField(campoNome(letra))
    nome.addToPage(pagina, {
      x: MARGEM,
      y: ALTURA - 116,
      width: LARGURA - 2 * MARGEM,
      height: 22,
      font: helv,
      borderColor: LINHA,
      borderWidth: 1,
    })
    nome.setFontSize(TAMANHO_FONTE_CAMPO)
    if (treino) nome.setText(treino.nome)

    pagina.drawText('Dias', { x: MARGEM, y: DIAS_Y + 22, size: 9, font: negrito, color: CINZA })
    ROTULOS_DIAS.forEach((r, i) => {
      const x = MARGEM + i * 72
      const cb = form.createCheckBox(campoDia(letra, i))
      cb.addToPage(pagina, {
        x,
        y: DIAS_Y,
        width: 14,
        height: 14,
        borderColor: CINZA,
        borderWidth: 1,
      })
      caixaComX(doc, helv, cb, 14)
      if (treino?.dias.includes((i + 1) as DiaSemana)) cb.check()
      pagina.drawText(r, { x: x + 19, y: DIAS_Y + 3, size: 10, font: helv })
    })

    COLUNAS_MODELO.forEach((c) =>
      pagina.drawText(c.titulo, {
        x: c.x + 3,
        y: TABELA_TOPO + 8,
        size: 8.5,
        font: negrito,
        color: CINZA,
      }),
    )
    for (let linha = 0; linha <= LINHAS_POR_TREINO; linha++) {
      const y = TABELA_TOPO - linha * ALTURA_LINHA
      pagina.drawLine({
        start: { x: MARGEM, y },
        end: { x: LARGURA - MARGEM, y },
        thickness: linha === 0 ? 1 : 0.6,
        color: LINHA,
      })
    }
    for (let linha = 0; linha < LINHAS_POR_TREINO; linha++) {
      const y = TABELA_TOPO - (linha + 1) * ALTURA_LINHA
      const ex = treino?.exercicios[linha]
      const valores: Record<ColunaModelo, string> = {
        nome: ex ? `${ex.juntaComAnterior ? '+ ' : ''}${ex.nome}` : '',
        series: numero(ex?.series),
        reps: ex ? textoReps(ex) : '',
        descanso: numero(ex?.descansoSeg),
        carga: numero(ex?.cargaKg),
        obs: ex?.observacao ?? '',
      }
      for (const c of COLUNAS_MODELO) {
        const f = form.createTextField(campoCelula(letra, linha, c.chave))
        f.addToPage(pagina, {
          x: c.x + 1,
          y: y + 2,
          width: c.largura - 2,
          height: ALTURA_LINHA - 4,
          font: helv,
          borderWidth: 0,
        })
        f.setFontSize(TAMANHO_FONTE_CAMPO)
        if (valores[c.chave]) f.setText(valores[c.chave])
      }
    }
    pagina.drawText('Deixe em branco as linhas que não usar. Carga com vírgula: 62,5.', {
      x: MARGEM,
      y: TABELA_TOPO - LINHAS_POR_TREINO * ALTURA_LINHA - 20,
      size: 8.5,
      font: helv,
      color: CINZA,
    })
    pagina.drawText(
      'Tempo: 45s ou 30-45s. Um + antes do nome junta com o exercício de cima (bi-set).',
      {
        x: MARGEM,
        y: TABELA_TOPO - LINHAS_POR_TREINO * ALTURA_LINHA - 34,
        size: 8.5,
        font: helv,
        color: CINZA,
      },
    )
    rodape(pagina, helv, indice + 2)
  })

  form.updateFieldAppearances(helv)
  return doc.save()
}
