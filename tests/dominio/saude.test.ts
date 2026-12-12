import { describe, expect, it } from 'vitest'
import {
  duplicadasDaSaude,
  idPesagemSaude,
  lerPesosDesde,
  mediaDePassos,
  pesagensParaGravar,
  semanaDePassos,
  textoUltimaLeitura,
  type PesoLido,
} from '@/dominio/saude'
import type { Pesagem } from '@/tipos'

const lido = (id: string, hora: string, kg: number, dia = '2026-12-08'): PesoLido => ({
  id,
  quando: new Date(`${dia}T${hora}:00`).toISOString(),
  kg,
})

const pesagem = (parcial: Partial<Pesagem> = {}): Pesagem => ({
  id: 'manual-1',
  data: '2026-12-08',
  pesoKg: 80,
  cinturaCm: null,
  nota: null,
  ...parcial,
})

const daSaude = (origemId: string, pesoKg: number, extra: Partial<Pesagem> = {}) =>
  pesagem({
    id: idPesagemSaude('2026-12-08'),
    pesoKg,
    origem: 'health_connect',
    origemId,
    ...extra,
  })

describe('pesagensParaGravar', () => {
  const tres = [lido('b', '12:00', 82.1), lido('c', '20:00', 82.9), lido('a', '08:00', 82.4)]

  it('guarda só a mais recente do dia', () => {
    expect(pesagensParaGravar(tres, [], [])).toEqual([daSaude('c', 82.9)])
  })

  it('mantém a manual do mesmo dia', () => {
    expect(pesagensParaGravar(tres, [pesagem()], [])).toEqual([])
  })

  it('atualiza o mesmo registro e não regrava quando nada mudou', () => {
    const antes = daSaude('c', 82.9, { cinturaCm: 90 })
    expect(pesagensParaGravar([lido('c', '20:00', 82.94)], [antes], [])).toEqual([])
    expect(pesagensParaGravar([lido('c', '20:00', 81.26)], [antes], [])).toEqual([
      daSaude('c', 81.3, { cinturaCm: 90 }),
    ])
  })

  it('ignora pesos fora de 25 a 350 kg', () => {
    expect(pesagensParaGravar([lido('x', '08:00', 20), lido('y', '09:00', 400)], [], [])).toEqual(
      [],
    )
    expect(pesagensParaGravar([lido('a', '08:00', 80), lido('y', '09:00', 400)], [], [])).toEqual([
      daSaude('a', 80),
    ])
  })

  it('pesagem apagada não volta nem traz a anterior do dia', () => {
    expect(pesagensParaGravar(tres, [], ['c'])).toEqual([])
  })

  it('pesagem nova depois da apagada entra', () => {
    expect(pesagensParaGravar([...tres, lido('d', '21:00', 83)], [], ['c'])).toEqual([
      daSaude('d', 83),
    ])
  })

  it('não mexe numa pesagem importada que mudou de data à mão', () => {
    const movida = pesagem({ id: idPesagemSaude('2026-12-08'), data: '2026-12-07' })
    expect(pesagensParaGravar(tres, [movida], [])).toEqual([])
  })
})

describe('leitura', () => {
  const agora = new Date('2026-12-09T15:00:00')

  it('acha as importadas que repetem uma manual', () => {
    expect(duplicadasDaSaude([pesagem(), daSaude('c', 82.9)])).toEqual(['saude-2026-12-08'])
    expect(duplicadasDaSaude([daSaude('c', 82.9)])).toEqual([])
  })

  it('lê 30 dias na primeira vez e relê 2 dias depois', () => {
    expect(lerPesosDesde(null, agora)).toEqual(new Date('2026-11-09T15:00:00'))
    const ultima = new Date('2026-12-08T10:00:00').toISOString()
    expect(lerPesosDesde(ultima, agora)).toEqual(new Date('2026-12-06T10:00:00'))
    const antiga = new Date('2026-06-01T10:00:00').toISOString()
    expect(lerPesosDesde(antiga, agora)).toEqual(new Date('2026-11-09T15:00:00'))
  })

  it('completa a semana de passos com zero e tira a média', () => {
    const dias = semanaDePassos(
      [
        { data: '2026-12-09', total: 6240, lidoEm: '' },
        { data: '2026-12-03', total: 760, lidoEm: '' },
        { data: '2026-12-02', total: 9999, lidoEm: '' },
      ],
      '2026-12-09',
    )
    expect(dias.map((d) => d.total)).toEqual([760, 0, 0, 0, 0, 0, 6240])
    expect(dias[0].data).toBe('2026-12-03')
    expect(mediaDePassos(dias)).toBe(1000)
  })

  it.each([
    ['2026-12-09T14:59:40', 'agora'],
    ['2026-12-09T14:55:00', 'há 5 min'],
    ['2026-12-09T12:00:00', 'há 3 h'],
    ['2026-12-08T10:00:00', 'há 1 dia'],
    ['2026-12-06T10:00:00', 'há 3 dias'],
  ])('%s: %s', (quando, texto) =>
    expect(textoUltimaLeitura(new Date(quando).toISOString(), agora)).toContain(texto),
  )
})
