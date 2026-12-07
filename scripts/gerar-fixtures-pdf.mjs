import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { FICHA_EXEMPLO } from '../src/importacao/exemplo.ts'
import { gerarModelo } from '../src/importacao/modeloPdf.ts'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const pasta = join(raiz, 'tests', 'fixtures')
const DATA = { creationDate: new Date('2026-12-01T12:00:00Z') }

const TEXTO_SINTAXE = [
  'FICHA: Hipertrofia dezembro',
  'INÍCIO: 01/12/2026',
  'TREINO A: Peito, ombros e tríceps',
  'DIAS: SEG, QUI',
  '1. Supino reto com barra | 4 | 8-10 | 90 | 40 | descer controlando',
  '2. Supino inclinado com halteres | 3 | 10-12 | 90 | 16',
  'TREINO B: Costas e bíceps',
  'DIAS: TER, SEX',
  '1. Puxada frontal | 4 | 8-10 | 90 | 45',
]

const TEXTO_LIVRE = [
  'TREINO A - PEITO E TRÍCEPS',
  'Supino reto 4x10',
  'Supino inclinado halteres 3 x 12 - 20kg',
  'Crucifixo máquina 3x12-15',
  'Tríceps corda 4x12 descanso 60s',
  'Segunda e Quinta',
  'TREINO B – COSTAS',
  'Puxada frente 4x10',
  'Remada baixa 4 x 8 a 10',
  'Observação: beber água',
]

function fixar(doc) {
  doc.setCreationDate(DATA.creationDate)
  doc.setModificationDate(DATA.creationDate)
  doc.setProducer('Bora')
  doc.setCreator('Bora')
}

async function pdfDeTexto(linhas) {
  const doc = await PDFDocument.create()
  fixar(doc)
  const fonte = await doc.embedFont(StandardFonts.Helvetica)
  const pagina = doc.addPage([595.28, 841.89])
  linhas.forEach((l, i) => pagina.drawText(l, { x: 50, y: 790 - i * 18, size: 11, font: fonte }))
  return doc.save({ useObjectStreams: false })
}

function crc32(bytes) {
  let c = ~0
  for (const b of bytes) {
    c ^= b
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}

function bloco(tipo, dados) {
  const t = Buffer.from(tipo, 'ascii')
  const tam = Buffer.alloc(4)
  tam.writeUInt32BE(dados.length)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([t, dados])))
  return Buffer.concat([tam, t, dados, crc])
}

function pngListrado(largura, altura) {
  const linhas = []
  for (let y = 0; y < altura; y++) {
    const linha = Buffer.alloc(1 + largura)
    for (let x = 0; x < largura; x++) {
      const texto = y % 24 > 6 && y % 24 < 14 && x > 40 && x < largura - 40 - ((y * 7) % 160)
      linha[1 + x] = texto ? 60 : 245
    }
    linhas.push(linha)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(largura, 0)
  ihdr.writeUInt32BE(altura, 4)
  ihdr[8] = 8
  ihdr[9] = 0
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr),
    bloco('IDAT', deflateSync(Buffer.concat(linhas))),
    bloco('IEND', Buffer.alloc(0)),
  ])
}

async function pdfEscaneado() {
  const doc = await PDFDocument.create()
  fixar(doc)
  const imagem = await doc.embedPng(pngListrado(595, 842))
  const pagina = doc.addPage([595.28, 841.89])
  pagina.drawImage(imagem, { x: 0, y: 0, width: 595.28, height: 841.89 })
  return doc.save({ useObjectStreams: false })
}

async function achatar(bytes) {
  const doc = await PDFDocument.load(bytes)
  doc.getForm().flatten()
  return doc.save()
}

async function main() {
  await mkdir(pasta, { recursive: true })
  const preenchido = await gerarModelo({ ...FICHA_EXEMPLO, inicio: '2026-12-01' })
  const arquivos = {
    'ficha-modelo-preenchido.pdf': preenchido,
    'ficha-modelo-achatado.pdf': await achatar(preenchido),
    'ficha-sintaxe.pdf': await pdfDeTexto(TEXTO_SINTAXE),
    'ficha-livre.pdf': await pdfDeTexto(TEXTO_LIVRE),
    'ficha-escaneada.pdf': await pdfEscaneado(),
  }
  for (const [nome, bytes] of Object.entries(arquivos)) {
    await writeFile(join(pasta, nome), bytes)
    console.log(`${nome}  ${(bytes.byteLength / 1024).toFixed(1)} KB`)
  }
}

await main()
