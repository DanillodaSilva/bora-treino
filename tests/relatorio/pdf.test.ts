import { PDFDocument, StandardFonts } from 'pdf-lib'
import { expect, it } from 'vitest'
import { comCardios, NOME_SO_CARDIO } from '@/dominio/cardio'
import { somarDias } from '@/dominio/datas'
import { montarRelatorio, periodoDe, type SecoesDoRelatorio } from '@/dominio/relatorio'
import { gerarPdf, paraWinAnsi, quebrar } from '@/relatorio/pdf'
import type { TipoCardio } from '@/tipos'
import { entrada, perfil, series, sessao } from '../dominio/montarRelatorio'
import { pdfjsNode } from '../importacao/pdfs'

const TUDO: SecoesDoRelatorio = { evolucao: true, musculos: true, faltas: true, peso: true }

async function ler(bytes: Uint8Array) {
  const doc = await pdfjsNode.getDocument({ data: bytes.slice() }).promise
  const paginas: string[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const { items } = await (await doc.getPage(i)).getTextContent()
    paginas.push(items.map((x) => (x as { str?: string }).str ?? '').join(' '))
  }
  return { paginas, texto: paginas.join(' ').replace(/\s+/g, ' ') }
}

const semana = () =>
  entrada({
    sessoes: [sessao('s1', '2027-02-01', { sensacao: 4, notas: 'ombro incomodou 💪 “muito”' })],
    series: series('s1', 'Supino reto', [
      [80, 8],
      [80, 8],
    ]),
  })

it('tira o que a fonte não tem, sem erro', () => {
  expect(paraWinAnsi('5 − 3 💪 “ok”')).toBe('5 - 3 "ok"')
  expect(paraWinAnsi('Elevação – “pé” 45°')).toBe('Elevação – "pé" 45°')
})

it('o texto do PDF traz o período, os treinos e os totais, e nada de pessoal', async () => {
  const e = semana()
  const r = montarRelatorio({ ...e, perfil: perfil({ nome: 'Dan' }) })
  const { texto } = await ler(await gerarPdf(r, TUDO))
  for (const t of [
    'Relatório de treino',
    '1 a 7 de fevereiro de 2027',
    'Meta: 4 dias por semana',
    'seg, 1/2 · Treino A · Peito e tríceps · 58 min',
    '2 × (80 kg × 8)',
    '1 de 3',
    'ombro incomodou "muito"',
    'Feito no Bora · página 1 de',
    '1RM é uma estimativa pela melhor série.',
  ])
    expect(texto).toContain(t)
  expect(texto).not.toMatch(/@|178|1990|36 anos/)
})

it('os metadados são do Bora, em português', async () => {
  const doc = await PDFDocument.load(await gerarPdf(montarRelatorio(semana()), TUDO), {
    updateMetadata: false,
  })
  expect(doc.getTitle()).toBe('Relatório de treino: 1 a 7 de fevereiro de 2027')
  expect(doc.getAuthor()).toBe('Bora')
  expect(doc.catalog.toString()).toContain('pt-BR')
})

it('chave desligada tira a seção e renumera as outras', async () => {
  const secoes = { evolucao: false, musculos: false, faltas: true, peso: false }
  const { texto } = await ler(await gerarPdf(montarRelatorio(semana()), secoes))
  expect(texto).toContain('2. Faltas e trocas')
  expect(texto).not.toMatch(/Evolução das cargas|Séries por músculo|Peso e anotações/)
})

it('nota de 2.000 letras sai inteira e continua na página seguinte', async () => {
  const notas = Array.from({ length: 290 }, (_, i) => `nota${i}`).join(' ')
  const e = semana()
  e.sessoes = ['2027-02-01', '2027-02-03', '2027-02-05'].map((d, i) =>
    sessao(`s${i}`, d, { notas }),
  )
  const { texto, paginas } = await ler(await gerarPdf(montarRelatorio(e), TUDO))
  expect(notas.length).toBeGreaterThan(2000)
  expect(paginas.length).toBeGreaterThan(1)
  expect(texto.match(/nota289/g)).toHaveLength(3)
})

it('nomes de 60 letras cabem em 2 linhas; acima disso, reticências', async () => {
  const doc = await PDFDocument.create()
  const estilo = { fonte: await doc.embedFont(StandardFonts.Helvetica), tamanho: 9 }
  const nome = 'Desenvolvimento unilateral com halteres sentado no banco 75°'
  expect(nome).toHaveLength(60)
  const linhas = quebrar(nome, estilo, 158, 2)
  expect(linhas).toHaveLength(2)
  expect(linhas.join(' ')).toBe(nome)
  expect(quebrar('M'.repeat(60), estilo, 158, 2)[1]).toMatch(/…$/)
})

it('mês com 26 treinos fica em até 12 páginas e 2 segundos', async () => {
  const dias = Array.from({ length: 26 }, (_, i) => somarDias('2027-01-01', i))
  const nomes = ['Supino reto', 'Supino inclinado', 'Crucifixo', 'Remada', 'Puxada', 'Rosca']
  const e = entrada({
    hoje: '2027-02-08',
    periodo: periodoDe('mes', '2027-01-10', '2027-02-08'),
    sessoes: dias.map((d, i) => sessao(`s${i}`, d, { notas: 'Treino bom, sem dor.' })),
    series: dias.flatMap((_, i) =>
      nomes.flatMap((n, ordemExercicio) =>
        series(
          `s${i}`,
          n,
          [
            [40, 10],
            [40, 9],
            [37.5, 8],
          ],
          { ordemExercicio },
        ),
      ),
    ),
  })
  const antes = performance.now()
  const bytes = await gerarPdf(montarRelatorio(e), TUDO)
  expect(performance.now() - antes).toBeLessThan(2000)
  expect((await PDFDocument.load(bytes)).getPageCount()).toBeLessThanOrEqual(12)
})

it('o cardio sai em cada treino e somado por tipo no resumo', async () => {
  const cardio = (id: string, tipo: TipoCardio, minutos: number, distanciaKm: number | null) => ({
    id,
    tipo,
    minutos,
    distanciaKm,
  })
  const esteira = cardio('1', 'esteira', 25, 4.2)
  const e = semana()
  e.sessoes = [
    { ...e.sessoes[0], ...comCardios([esteira, cardio('2', 'corda', 5, null)]) },
    sessao('s2', '2027-02-02', {
      ...comCardios([cardio('3', 'esteira', 50, 8.1)]),
      tipo: 'checkin',
      treinoId: null,
      nomeTreino: NOME_SO_CARDIO,
    }),
    sessao('s3', '2027-02-03', { cardioMin: 20 }),
  ]
  const r = montarRelatorio(e)
  expect(r.totais.cardioMin).toBe(100)
  const { texto } = await ler(await gerarPdf(r, TUDO))
  for (const t of [
    'Cardio: Esteira 1 h 15 min e 12,3 km · Corda 5 min · Sem tipo 20 min',
    'Esteira · 25 min · 4,2 km · 5:57 min/km',
    'Corda · 5 min',
    'Cardio · 20 min',
  ])
    expect(texto).toContain(t)
  expect(texto).not.toContain('Presença marcada')
})
