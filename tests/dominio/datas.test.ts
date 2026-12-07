import {
  dataCurta,
  dataPorExtenso,
  deISO,
  diaSemana,
  diasDaSemana,
  diferencaDias,
  fimMes,
  gradeDoMes,
  hojeISO,
  inicioMes,
  inicioSemana,
  nomeMes,
  somarMeses,
  paraISO,
  somarDias,
} from '@/dominio/datas'

describe('datas', () => {
  it('dataPorExtenso formata em português', () => {
    expect(dataPorExtenso(new Date(2026, 11, 6))).toBe('Domingo, 6 de dezembro')
  })
  it('dataPorExtenso aceita ISO', () => {
    expect(dataPorExtenso('2026-11-02')).toBe('Segunda-feira, 2 de novembro')
  })
  it('dataCurta usa dd/MM', () => {
    expect(dataCurta('2026-11-02')).toBe('02/11')
  })
  it('inicioSemana é segunda', () => {
    expect(inicioSemana('2026-12-06')).toBe('2026-11-30')
    expect(inicioSemana('2026-11-30')).toBe('2026-11-30')
    expect(inicioSemana(new Date(2026, 11, 2))).toBe('2026-11-30')
  })
  it('paraISO não usa UTC', () => {
    expect(paraISO(new Date(2026, 11, 6, 23, 59, 59))).toBe('2026-12-06')
    expect(paraISO(new Date(2026, 11, 6, 0, 0, 1))).toBe('2026-12-06')
    expect(hojeISO(new Date(2026, 0, 1, 0, 30))).toBe('2026-01-01')
  })
  it('deISO cria data local', () => {
    const d = deISO('2026-12-06')
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 11, 6])
  })
  it('diaSemana vai de 1 a 7 com domingo 7', () => {
    expect(diaSemana('2026-11-02')).toBe(1)
    expect(diaSemana('2026-12-06')).toBe(7)
    expect(diaSemana(new Date(2026, 11, 2))).toBe(3)
  })
  it('somarDias atravessa meses e anos', () => {
    expect(somarDias('2026-12-30', 3)).toBe('2027-01-02')
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('diferencaDias é com sinal', () => {
    expect(diferencaDias('2026-12-06', '2026-12-01')).toBe(5)
    expect(diferencaDias('2026-12-01', '2026-12-06')).toBe(-5)
  })
  it('diasDaSemana retorna 7 dias a partir do início', () => {
    const dias = diasDaSemana('2026-11-30')
    expect(dias).toHaveLength(7)
    expect(dias[0]).toBe('2026-11-30')
    expect(dias[6]).toBe('2026-12-06')
  })
})

describe('mês', () => {
  it('início, fim, nome e soma de meses', () => {
    expect(inicioMes('2026-12-17')).toBe('2026-12-01')
    expect(fimMes('2027-02-10')).toBe('2027-02-28')
    expect(nomeMes('2026-12-07')).toBe('Dezembro de 2026')
    expect(somarMeses('2026-12-01', 1)).toBe('2027-01-01')
    expect(somarMeses('2026-01-31', 1)).toBe('2026-02-28')
  })

  it('grade do mês em semanas de segunda a domingo', () => {
    const dez = gradeDoMes('2026-12-15')
    expect(dez[0]).toBe('2026-11-30')
    expect(dez.at(-1)).toBe('2027-01-03')
    expect(dez).toHaveLength(35)
    const fev = gradeDoMes('2027-02-01')
    expect(fev[0]).toBe('2027-02-01')
    expect(fev).toHaveLength(28)
  })
})
