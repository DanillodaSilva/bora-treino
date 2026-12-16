import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage, type RGB } from 'pdf-lib'
import { fmtKm, NOMES_CARDIO } from '@/dominio/cardio'
import { diaEMes, diaMes, diaSemana, nomeDoDia, NOMES_DIAS } from '@/dominio/datas'
import {
  fmtCarga,
  fmtInteiro,
  fmtPeso,
  fmtVariacao,
  fmtVolume,
  numeroCarga,
} from '@/dominio/formatos'
import { NOMES_GRUPO } from '@/dominio/grupos'
import {
  textoDoPeriodo,
  type LinhaDaEvolucao,
  type Relatorio,
  type SecoesDoRelatorio,
  type TreinoDoRelatorio,
} from '@/dominio/relatorio'
import { NOME_SENSACAO } from '@/dominio/sensacao'
import { OBJETIVOS } from '@/lib/perfil'
import type { DataISO } from '@/tipos'

const LARGURA = 595.28
const ALTURA = 841.89
const MARGEM = 40
const UTIL = LARGURA - 2 * MARGEM
const CHAO = 56

const TEXTO = rgb(0.1, 0.1, 0.12)
const CINZA = rgb(0.35, 0.35, 0.38)
const LINHA = rgb(0.8, 0.8, 0.83)
const FAIXA = rgb(0.87, 0.87, 0.9)
const TITULO = rgb(0.761, 0.255, 0.047)
const BARRA = rgb(0.918, 0.345, 0.047)

const TROCAS: Record<string, string> = {
  '−': '-',
  '‐': '-',
  '‑': '-',
  '“': '"',
  '”': '"',
  '‘': "'",
  '’': "'",
}
const FORA_DA_FONTE = /[^\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ•–—˜™š›œžŸ]/gu

export function paraWinAnsi(texto: string): string {
  return texto
    .normalize('NFC')
    .replace(/[−‐‑“”‘’]/g, (c) => TROCAS[c])
    .replace(/[^\S\xa0]/g, ' ')
    .replace(FORA_DA_FONTE, '')
    .replace(/ {2,}/g, ' ')
    .trim()
}

interface Estilo {
  fonte: PDFFont
  tamanho: number
}

function partir(palavra: string, { fonte, tamanho }: Estilo, largura: number): string[] {
  const pedacos: string[] = []
  let atual = ''
  for (const letra of palavra) {
    if (atual && fonte.widthOfTextAtSize(atual + letra, tamanho) > largura) {
      pedacos.push(atual)
      atual = letra
    } else atual += letra
  }
  return [...pedacos, atual]
}

export function quebrar(texto: string, estilo: Estilo, largura: number, maximo = 0): string[] {
  const cabe = (t: string) => estilo.fonte.widthOfTextAtSize(t, estilo.tamanho) <= largura
  const linhas: string[] = []
  for (const paragrafo of texto.split(/\r?\n/)) {
    const palavras = paraWinAnsi(paragrafo)
      .split(' ')
      .flatMap((p) => (cabe(p) ? [p] : partir(p, estilo, largura)))
    let atual = ''
    for (const palavra of palavras) {
      const junto = atual ? `${atual} ${palavra}` : palavra
      if (cabe(junto)) atual = junto
      else {
        linhas.push(atual)
        atual = palavra
      }
    }
    if (atual) linhas.push(atual)
  }
  if (!maximo || linhas.length <= maximo) return linhas
  let ultima = linhas[maximo - 1]
  while (ultima && !cabe(`${ultima}…`)) ultima = ultima.slice(0, -1).trimEnd()
  return [...linhas.slice(0, maximo - 1), `${ultima}…`]
}

class Folha {
  doc: PDFDocument
  normal: PDFFont
  negrito: PDFFont
  pagina!: PDFPage
  y = 0

  constructor(doc: PDFDocument, normal: PDFFont, negrito: PDFFont) {
    this.doc = doc
    this.normal = normal
    this.negrito = negrito
    this.novaPagina()
  }

  novaPagina() {
    this.pagina = this.doc.addPage([LARGURA, ALTURA])
    this.y = ALTURA - MARGEM
  }

  garantir(altura: number): boolean {
    if (this.y - altura >= CHAO) return false
    this.novaPagina()
    return true
  }

  linhas(texto: string, tamanho: number, largura: number, negrito = false, maximo = 0) {
    return quebrar(texto, { fonte: negrito ? this.negrito : this.normal, tamanho }, largura, maximo)
  }

  escrever(linha: string, x: number, y: number, tamanho: number, negrito = false, cor = TEXTO) {
    if (!linha) return
    const font = negrito ? this.negrito : this.normal
    this.pagina.drawText(linha, { x, y, size: tamanho, font, color: cor })
  }

  paragrafo(
    texto: string,
    opcoes: {
      tamanho?: number
      negrito?: boolean
      cor?: RGB
      maximo?: number
      recuo?: number
    } = {},
  ) {
    const { tamanho = 10, negrito = false, cor = TEXTO, maximo = 0, recuo = 0 } = opcoes
    const altura = tamanho * 1.4
    for (const linha of this.linhas(texto, tamanho, UTIL - recuo, negrito, maximo)) {
      this.garantir(altura)
      this.y -= altura
      this.escrever(linha, MARGEM + recuo, this.y + tamanho * 0.3, tamanho, negrito, cor)
    }
  }

  risco() {
    this.pagina.drawLine({
      start: { x: MARGEM, y: this.y },
      end: { x: LARGURA - MARGEM, y: this.y },
      thickness: 0.6,
      color: LINHA,
    })
  }
}

const dataComDia = (data: DataISO) =>
  `${NOMES_DIAS[diaSemana(data)].curto.toLowerCase()}, ${diaMes(data)}`

export function fmtDuracao(minutos: number): string {
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  if (!horas) return `${resto} min`
  return resto ? `${horas} h ${resto} min` : `${horas} h`
}

function cabecalho(f: Folha, { aluno, periodo, ate }: Relatorio) {
  f.paragrafo('Relatório de treino', { tamanho: 20, negrito: true, cor: TITULO })
  f.y -= 4
  f.paragrafo(aluno.nome, { tamanho: 13, negrito: true, maximo: 2 })
  f.paragrafo(textoDoPeriodo(periodo) + (periodo.emAndamento ? ` · até ${diaEMes(ate)}` : ''), {
    tamanho: 11,
  })
  const dias = aluno.diasPorSemana
  const dados = [
    OBJETIVOS.find((o) => o.valor === aluno.objetivo)?.titulo,
    `Meta: ${dias} ${dias === 1 ? 'dia' : 'dias'} por semana`,
    aluno.ficha && `Ficha: ${aluno.ficha}`,
  ].filter(Boolean)
  f.paragrafo(dados.join(' · '), { cor: CINZA, maximo: 2 })
}

function resumo(f: Folha, { totais }: Relatorio) {
  const { feitos, planejados, minutos, series, volumeKg, recordes, cardioMin, cardios } = totais
  const blocos: [number, string, string][] = [
    [
      feitos,
      planejados === null ? String(feitos) : `${feitos} de ${planejados}`,
      feitos === 1 && planejados === null ? 'treino feito' : 'treinos feitos',
    ],
    [minutos, fmtDuracao(minutos), 'de treino'],
    [series, fmtInteiro(series), series === 1 ? 'série' : 'séries'],
    [volumeKg, fmtVolume(volumeKg), 'de volume'],
    [recordes, String(recordes), recordes === 1 ? 'recorde' : 'recordes'],
    [cardioMin, fmtDuracao(cardioMin), 'de cardio'],
  ]
  const visiveis = blocos.filter(([n]) => n > 0)
  f.y -= 12
  f.garantir(44)
  f.risco()
  const largura = UTIL / Math.max(4, visiveis.length)
  visiveis.forEach(([, valor, rotulo], i) => {
    const x = MARGEM + i * largura
    f.escrever(valor, x, f.y - 21, 13, true)
    f.escrever(rotulo, x, f.y - 34, 9, false, CINZA)
  })
  f.y -= 44
  f.risco()
  if (!cardios.some((c) => c.tipo)) return
  const porTipo = cardios.map(({ tipo, minutos, km }) =>
    [tipo ? NOMES_CARDIO[tipo] : 'Sem tipo', fmtDuracao(minutos), km > 0 && `e ${fmtKm(km)}`]
      .filter(Boolean)
      .join(' '),
  )
  f.y -= 4
  f.paragrafo(`Cardio: ${porTipo.join(' · ')}`, { tamanho: 9 })
}

function titulo(f: Folha, texto: string, conteudo = 40) {
  f.garantir(40 + conteudo)
  f.y -= 20
  f.paragrafo(texto, { tamanho: 13, negrito: true, cor: TITULO })
  f.y -= 2
}

const COLUNA_NOME = 168

function treino(f: Folha, t: TreinoDoRelatorio) {
  const texto = [dataComDia(t.data), t.titulo, t.academia, t.minutos > 0 && fmtDuracao(t.minutos)]
    .filter(Boolean)
    .join(' · ')
  const linhasTitulo = f.linhas(texto, 10, UTIL, true, 2).length
  const itens = t.exercicios.map((e) => {
    const nome = f.linhas(e.nome, 9, COLUNA_NOME - 10, false, 2)
    const series = f.linhas(
      [e.series, ...e.marcas].filter(Boolean).join(' '),
      9,
      UTIL - COLUNA_NOME,
    )
    return { nome, series, altura: Math.max(nome.length, series.length) * 12 + 3 }
  })
  f.garantir(linhasTitulo * 14 + 8 + (itens[0]?.altura ?? 14))
  f.y -= 6
  f.paragrafo(texto, { negrito: true, maximo: 2 })
  f.y -= 2
  for (const { nome, series, altura } of itens) {
    if (f.garantir(altura)) {
      f.paragrafo(`${texto} (continuação)`, { negrito: true, maximo: 2 })
      f.y -= 2
    }
    nome.forEach((l, i) => f.escrever(l, MARGEM, f.y - 9 - i * 12, 9))
    series.forEach((l, i) => f.escrever(l, MARGEM + COLUNA_NOME, f.y - 9 - i * 12, 9))
    f.y -= altura
  }
  if (t.semSeries) f.paragrafo('Presença marcada, sem séries registradas.', { tamanho: 9 })
  for (const c of t.cardios) f.paragrafo(c, { tamanho: 9 })
  if (t.semSeries || t.cardios.length) f.y -= 4
}

const COLUNAS = [0, 172, 266, 360, 447]
const LARGURAS = [166, 88, 88, 81, 68]

function cabecalhoDaTabela(f: Folha, nomes: string[]) {
  nomes.forEach((n, i) => f.escrever(n, MARGEM + COLUNAS[i], f.y - 10, 9, true, CINZA))
  f.y -= 15
  f.risco()
}

function evolucao(f: Folha, linhas: LinhaDaEvolucao[], tipo: Relatorio['periodo']['tipo']) {
  if (!linhas.length) return f.paragrafo('Nenhuma carga registrada neste período.')
  const nomes = [
    'Exercício',
    tipo === 'mes' ? 'Mês anterior' : 'Semana anterior',
    tipo === 'mes' ? 'Este mês' : 'Esta semana',
    'Diferença',
    '1RM estimado',
  ]
  cabecalhoDaTabela(f, nomes)
  for (const l of linhas) {
    const marcas = [l.recorde && 'recorde', l.parado && 'parado há 4 semanas'].filter(Boolean)
    const celulas = [
      l.nome,
      l.anterior ?? '–',
      l.atual,
      l.diferenca,
      l.umRm === null ? '–' : fmtCarga(l.umRm),
    ].map((c, i) => f.linhas(c, 9, LARGURAS[i], false, i ? 0 : 2))
    const daMarca = celulas[0].length
    const altura = Math.max(daMarca + marcas.length, ...celulas.map((c) => c.length)) * 12 + 5
    if (f.garantir(altura)) cabecalhoDaTabela(f, nomes)
    celulas.forEach((c, i) =>
      c.forEach((t, n) => f.escrever(t, MARGEM + COLUNAS[i], f.y - 11 - n * 12, 9)),
    )
    marcas.forEach((m, i) => {
      f.escrever(String(m), MARGEM, f.y - 11 - (daMarca + i) * 12, 9, true)
    })
    f.y -= altura
    f.risco()
  }
}

const SITUACOES = { abaixo: 'abaixo da meta', na_meta: 'na meta', acima: 'acima da meta' }

function musculos(f: Folha, { musculos: lista, meta, periodo }: Relatorio) {
  if (!lista.length) return f.paragrafo('Nenhuma série por músculo neste período.')
  const faixa = meta.min === meta.max ? `${meta.min}` : `${meta.min} a ${meta.max}`
  f.paragrafo(`A faixa cinza é a meta: ${faixa} séries por músculo na semana.`, {
    tamanho: 9,
    cor: CINZA,
  })
  f.y -= 4
  const inicio = MARGEM + 72
  const area = 270
  const escala = area / Math.max(meta.max, ...lista.map((m) => m.series))
  for (const { grupo, series, situacao } of lista) {
    const base = f.y - 16
    f.escrever(NOMES_GRUPO[grupo], MARGEM, base + 4, 9)
    f.pagina.drawRectangle({
      x: inicio + meta.min * escala,
      y: base,
      width: Math.max(2, (meta.max - meta.min) * escala),
      height: 15,
      color: FAIXA,
    })
    if (series > 0)
      f.pagina.drawRectangle({
        x: inicio,
        y: base + 4,
        width: series * escala,
        height: 7,
        color: BARRA,
      })
    const ateAgora = periodo.emAndamento && periodo.tipo === 'semana' && situacao === 'abaixo'
    const texto = `${numeroCarga(series)} ${series === 1 ? 'série' : 'séries'} · ${
      ateAgora ? 'até agora' : SITUACOES[situacao]
    }`
    f.escrever(texto, inicio + area + 12, base + 4, 9)
    f.y -= 19
  }
}

function lista(f: Folha, nome: string, linhas: string[]) {
  if (!linhas.length) return
  f.garantir(32)
  f.y -= 4
  f.paragrafo(nome, { negrito: true })
  for (const l of linhas) f.paragrafo(l, { recuo: 8 })
}

function faltasETrocas(f: Folha, r: Relatorio) {
  const { faltas, mudancas, trocas, faltasDesde, periodo } = r
  if (faltasDesde)
    f.paragrafo(
      `Sem faltas calculadas antes de ${diaMes(faltasDesde)}, quando esta ficha começou.`,
      { cor: CINZA },
    )
  if (!faltas.length && !mudancas.length && !trocas.length)
    return f.paragrafo('Nenhuma falta nem troca.')
  lista(
    f,
    'Faltas',
    faltas.map((x) => `${dataComDia(x.data)} · ${x.treino}`),
  )
  const dia = (data: DataISO) =>
    periodo.tipo === 'mes' ? `${nomeDoDia(data)} (${diaMes(data)})` : nomeDoDia(data)
  lista(
    f,
    'Mudanças de dia',
    mudancas.map((m) => `${m.treino} passou de ${dia(m.de)} para ${dia(m.para)}`),
  )
  lista(
    f,
    'Trocas de exercício',
    trocas.map((t) => `${diaMes(t.data)}: ${t.para} no lugar de ${t.de}`),
  )
}

function pesoEAnotacoes(f: Folha, { peso, anotacoes }: Relatorio) {
  if (!peso && !anotacoes.length) return f.paragrafo('Nenhum peso nem anotação.')
  if (peso) {
    const { primeiro, ultimo, variacao, pesagens } = peso
    const uma = pesagens.length === 1
    lista(f, 'Peso', [
      uma
        ? `${fmtPeso(ultimo)} em ${diaMes(pesagens[0].data)}`
        : `De ${fmtPeso(primeiro)} para ${fmtPeso(ultimo)} (${fmtVariacao(variacao)} kg)`,
      ...(uma
        ? []
        : [
            pesagens
              .map((p) => `${diaMes(p.data)}: ${fmtPeso(p.kg)}`.replace(/ /g, '\u00a0'))
              .join(' · '),
          ]),
    ])
  }
  lista(
    f,
    'Anotações',
    anotacoes.map((a) =>
      [diaMes(a.data), a.treino, a.sensacao && NOME_SENSACAO[a.sensacao], a.texto && `'${a.texto}'`]
        .filter(Boolean)
        .join(' · '),
    ),
  )
}

export async function gerarPdf(r: Relatorio, secoes: SecoesDoRelatorio): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.setTitle(paraWinAnsi(`Relatório de treino: ${textoDoPeriodo(r.periodo)}`), {
    showInWindowTitleBar: true,
  })
  doc.setLanguage('pt-BR')
  doc.setAuthor('Bora')
  doc.setCreator('Bora')
  doc.setProducer('Bora')
  const normal = await doc.embedFont(StandardFonts.Helvetica)
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold)
  const f = new Folha(doc, normal, negrito)
  cabecalho(f, r)
  resumo(f, r)

  let numero = 0
  const abrir = (nome: string, conteudo?: number) => titulo(f, `${++numero}. ${nome}`, conteudo)
  abrir('Treinos feitos')
  for (const t of r.treinos) treino(f, t)
  if (secoes.evolucao) {
    abrir('Evolução das cargas')
    evolucao(f, r.evolucao, r.periodo.tipo)
  }
  if (secoes.musculos) {
    abrir(
      `Séries por músculo${r.periodo.tipo === 'mes' ? ', por semana' : ''}`,
      24 + r.musculos.length * 19,
    )
    musculos(f, r)
  }
  if (secoes.faltas) {
    abrir('Faltas e trocas')
    faltasETrocas(f, r)
  }
  if (secoes.peso) {
    abrir('Peso e anotações')
    pesoEAnotacoes(f, r)
  }

  const paginas = doc.getPages()
  paginas.forEach((pagina, i) => {
    const direita = '1RM é uma estimativa pela melhor série.'
    const opcoes = { y: 28, size: 8, font: normal, color: CINZA }
    pagina.drawText(`Feito no Bora · página ${i + 1} de ${paginas.length}`, {
      x: MARGEM,
      ...opcoes,
    })
    pagina.drawText(direita, {
      x: LARGURA - MARGEM - normal.widthOfTextAtSize(direita, 8),
      ...opcoes,
    })
  })
  return doc.save()
}
