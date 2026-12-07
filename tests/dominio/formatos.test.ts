import {
  caixaDeFrase,
  fmtCarga,
  fmtInteiro,
  fmtPct,
  fmtPeso,
  fmtVariacao,
  fmtVolume,
  numeroCarga,
  numeroPeso,
} from '@/dominio/formatos'

describe('formatos', () => {
  it('fmtPeso usa vírgula e uma casa', () => {
    expect(fmtPeso(82.4)).toBe('82,4 kg')
    expect(fmtPeso(80)).toBe('80,0 kg')
  })
  it('numeroPeso não inclui unidade', () => {
    expect(numeroPeso(82.4)).toBe('82,4')
  })
  it('fmtCarga mostra casas só quando necessário', () => {
    expect(fmtCarga(62.5)).toBe('62,5 kg')
    expect(fmtCarga(40)).toBe('40 kg')
    expect(fmtCarga(11.25)).toBe('11,25 kg')
    expect(numeroCarga(40)).toBe('40')
  })
  it('fmtVolume usa ponto de milhar', () => {
    expect(fmtVolume(12340)).toBe('12.340 kg')
    expect(fmtVolume(1700.4)).toBe('1.700 kg')
    expect(fmtVolume(500)).toBe('500 kg')
  })
  it('fmtInteiro arredonda', () => {
    expect(fmtInteiro(1234.6)).toBe('1.235')
  })
  it('fmtPct acrescenta o símbolo', () => {
    expect(fmtPct(87)).toBe('87%')
    expect(fmtPct(86.6)).toBe('87%')
  })
  it('fmtVariacao usa o sinal de menos tipográfico', () => {
    expect(fmtVariacao(-0.4)).toBe('\u22120,4')
  })
  it('fmtVariacao usa mais no positivo', () => {
    expect(fmtVariacao(1.25, 2)).toBe('+1,25')
    expect(fmtVariacao(0.4)).toBe('+0,4')
  })
  it('fmtVariacao sem sinal quando arredonda para zero', () => {
    expect(fmtVariacao(0)).toBe('0,0')
    expect(fmtVariacao(-0.04)).toBe('0,0')
  })
  it('caixaDeFrase capitaliza só a primeira letra', () => {
    expect(caixaDeFrase('  ÓTIMO TREINO ')).toBe('Ótimo treino')
  })
})
