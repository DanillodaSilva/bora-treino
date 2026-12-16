import { describe, expect, it } from 'vitest'
import {
  bonusQueValem,
  type Combinado,
  cumpriDesafio,
  type Desafio,
  desafioFechado,
  diaDoCombinado,
  diasPorSemana,
  erroDoOnde,
  faseDoCombinado,
  faseDoDesafio,
  horaCurta,
  horasPara,
  horaSugerida,
  IDS_COMBINADOS,
  lembretesDosCombinados,
  linhaDoDesafio,
  metaNoDesafio,
  noLugar,
  novosBonus,
  ondeSugerido,
  pedidosDeJuntos,
  proximaSegunda,
  recompensasJuntos,
  semanaDoDesafio,
  semanasCumpridas,
  textoFaltam,
  textoResultado,
} from '@/dominio/juntos'
import { IDS_LEMBRETES } from '@/dominio/lembretes'
import { saldoDaLoja } from '@/dominio/loja'
import { calcularMascote } from '@/dominio/mascote'
import { acrescentaAlgo, mesclarPerfil } from '@/nuvem/mesclarPerfil'
import type { BonusJuntos } from '@/tipos'

const desafio = (resto: Partial<Desafio> = {}): Desafio => ({
  id: 'd1',
  uid: 'ana',
  meu: true,
  semanas: 2,
  inicio: '2027-03-08',
  aceito: true,
  minhaMeta: 4,
  metaAmigo: 3,
  meusDias: [],
  diasAmigo: [],
  ...resto,
})

const combinado = (resto: Partial<Combinado> = {}): Combinado => ({
  id: 'c1',
  uid: 'ana',
  meu: true,
  data: '2027-03-10',
  hora: '19:00',
  onde: 'Smart Fit',
  aceito: true,
  osDoisTreinaram: false,
  ...resto,
})

const ANA = [{ uid: 'ana', apelido: 'Ana' }]

describe('semana cumprida', () => {
  it('conta dias de segunda a domingo, e dois treinos no mesmo dia valem um', () => {
    const dias = (...datas: string[]) => diasPorSemana(desafio({ semanas: 1 }), new Set(datas))
    const quatro = dias('2027-03-08', '2027-03-10', '2027-03-12', '2027-03-14')
    const tres = dias('2027-03-07', '2027-03-08', '2027-03-10', '2027-03-12', '2027-03-15')
    const cincoEmTres = dias('2027-03-08', '2027-03-08', '2027-03-09', '2027-03-09', '2027-03-10')
    expect([quatro, tres, cincoEmTres]).toEqual([[4], [3], [3]])
    expect([quatro, tres, cincoEmTres].map((d) => semanasCumpridas(d, 4))).toEqual([1, 0, 0])
  })

  it('cumpri só com todas as semanas fechadas', () => {
    expect(cumpriDesafio(desafio(), [4, 4])).toBe(true)
    expect(cumpriDesafio(desafio(), [4, 3])).toBe(false)
    expect(cumpriDesafio(desafio({ aceito: false, minhaMeta: null }), [7, 7])).toBe(false)
  })

  it('meta de 1 dia vale 2 no desafio', () => {
    expect([1, 2, 4].map(metaNoDesafio)).toEqual([2, 2, 4])
  })
})

describe('andamento', () => {
  it('diz quantos treinos faltam', () => {
    expect(textoFaltam(2, 4)).toBe('faltam 2 treinos nesta semana')
    expect(textoFaltam(3, 4)).toBe('falta 1 treino nesta semana')
    expect(textoFaltam(4, 4)).toBe('Semana fechada!')
    expect(linhaDoDesafio('Ana', 2, 4)).toBe('Desafio com Ana: faltam 2 treinos nesta semana.')
    expect(linhaDoDesafio('Ana', 5, 4)).toBe('Desafio com Ana: semana fechada!')
  })

  it('começa na próxima segunda e passa por todas as fases', () => {
    expect(proximaSegunda('2027-03-03')).toBe('2027-03-08')
    expect(proximaSegunda('2027-03-08')).toBe('2027-03-15')
    const aberto = { aceito: false, minhaMeta: null, metaAmigo: null }
    expect(faseDoDesafio(desafio(aberto), '2027-03-07')).toBe('enviado')
    expect(faseDoDesafio(desafio({ ...aberto, meu: false }), '2027-03-07')).toBe('recebido')
    expect(faseDoDesafio(desafio(aberto), '2027-03-08')).toBe('vencido')
    expect(faseDoDesafio(desafio(), '2027-03-07')).toBe('marcado')
    expect(faseDoDesafio(desafio(), '2027-03-21')).toBe('andamento')
    expect(faseDoDesafio(desafio(), '2027-03-22')).toBe('terminado')
    expect(semanaDoDesafio(desafio(), '2027-03-14')).toBe(1)
    expect(semanaDoDesafio(desafio(), '2027-03-15')).toBe(2)
  })

  it('treino lançado depois conta por mais 2 dias', () => {
    expect(desafioFechado(desafio(), '2027-03-23')).toBe(false)
    expect(desafioFechado(desafio(), '2027-03-24')).toBe(true)
  })
})

describe('resultado', () => {
  const quatro = desafio({ semanas: 4 })
  const texto = (meus: number[], dela: number[], d = quatro) =>
    textoResultado({ ...d, diasAmigo: dela }, meus, 'Ana')

  it('usa um dos quatro textos, sem vencedor', () => {
    expect(texto([4, 4, 5, 4], [3, 3, 3, 3])).toBe('Vocês dois cumpriram! 4 semanas firmes.')
    expect(texto([4, 4, 5, 4], [3, 3, 3, 1])).toBe('Você cumpriu as 4 semanas!')
    expect(texto([4, 4, 5, 1], [3, 3, 3, 3])).toBe('Ana cumpriu. Você fechou 3 de 4 semanas.')
    expect(texto([4, 4, 0, 0], [3, 3, 3, 0])).toBe(
      'Vocês fecharam 2 e 3 de 4 semanas. Bora de novo?',
    )
  })

  it('uma semana só fica no singular', () => {
    const uma = desafio({ semanas: 1 })
    expect(texto([4], [3], uma)).toBe('Vocês dois cumpriram! 1 semana firme.')
    expect(texto([4], [0], uma)).toBe('Você cumpriu a semana!')
    expect(texto([0], [3], uma)).toBe('Ana cumpriu. Você fechou 0 de 1 semana.')
  })
})

describe('combinado', () => {
  it('passa por todas as fases, sem dizer que alguém faltou', () => {
    const fase = (resto: Partial<Combinado>, hoje = '2027-03-10') =>
      faseDoCombinado(combinado(resto), hoje)
    expect(fase({ aceito: false })).toBe('enviado')
    expect(fase({ aceito: false, meu: false })).toBe('recebido')
    expect(fase({})).toBe('marcado')
    expect(fase({ osDoisTreinaram: true })).toBe('feito')
    expect(fase({}, '2027-03-11')).toBe('passou')
    expect(fase({ aceito: false, osDoisTreinaram: true }, '2027-03-11')).toBe('passou')
  })

  it('escreve dia, hora e lugar como se fala', () => {
    expect([horaCurta('19:00'), horaCurta('06:45')]).toEqual(['19h', '6h45'])
    expect(diaDoCombinado('2027-03-10', '2027-03-10')).toBe('hoje')
    expect(diaDoCombinado('2027-03-11', '2027-03-10')).toBe('amanhã')
    expect(diaDoCombinado('2027-03-13', '2027-03-10')).toBe('sábado')
    expect(diaDoCombinado('2027-03-18', '2027-03-10')).toBe('quinta, 18 de março')
    expect([noLugar('Smart Fit'), noLugar('Parque da Cidade')]).toEqual([
      'na Smart Fit',
      'no Parque da Cidade',
    ])
  })

  it('"Onde" aceita só letras, números e poucos sinais', () => {
    for (const bom of ['', '  ', 'Smart Fit', "Sant'Ana, 2º andar B-1."])
      expect(erroDoOnde(bom)).toBeNull()
    for (const ruim of ['http://x.com', '(11) 9999', '<b>', 'a'.repeat(31)])
      expect(erroDoOnde(ruim)).not.toBeNull()
    expect(ondeSugerido('Smart Fit')).toBe('Smart Fit')
    expect(ondeSugerido('Academia (centro)')).toBe('')
    expect(ondeSugerido(undefined)).toBe('')
  })

  it('oferece horas de 15 em 15 minutos, sem o que já passou', () => {
    const agora = new Date('2027-03-10T18:20:00')
    expect(horasPara('2027-03-11', agora)).toHaveLength(96)
    const hoje = horasPara('2027-03-10', agora)
    expect(hoje[0]).toBe('18:30')
    expect(horaSugerida('18:00', hoje)).toBe('18:30')
    expect(horaSugerida('19:05', hoje)).toBe('19:00')
    expect(horaSugerida('19:05', [])).toBeUndefined()
  })
})

describe('bônus de 20 moedas', () => {
  const feito = (id: string, data: string) => combinado({ id, data, osDoisTreinaram: true })
  const moedas = (lista: BonusJuntos[]) =>
    recompensasJuntos(lista).reduce((s, b) => s + b.moedas, 0)

  it('um por dia e dois por semana', () => {
    const hoje = '2027-03-14'
    const um = novosBonus([feito('a', '2027-03-08')], [], hoje)
    const mesmoDia = novosBonus([feito('a', '2027-03-08'), feito('b', '2027-03-08')], [], hoje)
    const tres = ['2027-03-08', '2027-03-10', '2027-03-12'].map((d, i) => feito(`c${i}`, d))
    expect([um, mesmoDia, novosBonus(tres, [], hoje)].map(moedas)).toEqual([20, 20, 40])
  })

  it('só entra até 7 dias depois, aceito e com os dois treinando', () => {
    const c = feito('a', '2027-03-08')
    expect(novosBonus([c], [], '2027-03-15')).toHaveLength(1)
    expect(novosBonus([c], [], '2027-03-16')).toEqual([])
    expect(novosBonus([{ ...c, aceito: false }], [], '2027-03-08')).toEqual([])
    expect(novosBonus([{ ...c, osDoisTreinaram: false }], [], '2027-03-08')).toEqual([])
  })

  it('não repete o que já foi guardado', () => {
    const c = feito('a', '2027-03-08')
    const guardado = novosBonus([c], [], '2027-03-08')
    expect(novosBonus([c], guardado, '2027-03-09')).toEqual([])
  })

  it('dois celulares com bônus diferentes no mesmo dia contam um só', () => {
    const a = novosBonus([feito('a', '2027-03-08')], [], '2027-03-08')
    const b = novosBonus([feito('b', '2027-03-08')], [], '2027-03-08')
    expect(moedas([...a, ...b])).toBe(20)
    expect(bonusQueValem([...a, ...b])).toEqual(bonusQueValem([...b, ...a]))
  })

  it('soma no saldo da loja e não muda o nível', () => {
    const bonus = novosBonus([feito('a', '2027-03-08')], [], '2027-03-08')
    const missoes = recompensasJuntos(bonus)
    expect(saldoDaLoja([], 3, [], missoes)).toBe(20)
    const base = { sessoes: [], series: [], diasPorSemana: 3, treinos: [], agora: new Date() }
    expect(calcularMascote({ ...base, missoes }).xp).toBe(calcularMascote(base).xp)
  })
})

describe('dois celulares', () => {
  it('une desafios cumpridos e bônus sem contar duas vezes', () => {
    const bonus = (id: string, data: string): BonusJuntos => ({ id, data, moedas: 20 })
    const a = { desafiosCumpridos: ['d1'], bonusJuntos: [bonus('c1', '2027-03-08')] }
    const b = {
      desafiosCumpridos: ['d2', 'd1'],
      bonusJuntos: [bonus('c2', '2027-03-10'), bonus('c1', '2027-03-08')],
    }
    const unido = mesclarPerfil(a, b)
    expect(unido.desafiosCumpridos?.sort()).toEqual(['d1', 'd2'])
    expect(unido.bonusJuntos?.map((x) => x.id)).toEqual(['c1', 'c2'])
    expect(unido.bonusJuntos).toEqual(mesclarPerfil(b, a).bonusJuntos)
    expect(acrescentaAlgo({ ...b, bonusJuntos: a.bonusJuntos }, unido)).toBe(true)
    expect(acrescentaAlgo(b, unido)).toBe(false)
    expect(mesclarPerfil({}, {})).toEqual({})
  })
})

describe('lembrete do combinado', () => {
  const lembretes = (lista: Combinado[], agora: string) =>
    lembretesDosCombinados(lista, ANA, new Date(agora))

  it('avisa 1 hora antes, e não agenda em cima da hora', () => {
    const [l] = lembretes([combinado()], '2027-03-10T17:50:00')
    expect(l).toEqual({
      id: 1100,
      em: new Date('2027-03-10T18:00:00'),
      titulo: 'Bora com Ana às 19h?',
      corpo: 'Vocês combinaram na Smart Fit. Veja se está de pé.',
    })
    expect(lembretes([combinado()], '2027-03-10T18:10:00')).toEqual([])
  })

  it('quem convidou recebe outro texto até o amigo topar', () => {
    const [l] = lembretes([combinado({ aceito: false })], '2027-03-09T10:00:00')
    expect(l.corpo).toBe('Você chamou Ana para treinar às 19h. Veja se está de pé.')
    const recebido = combinado({ aceito: false, meu: false })
    expect(lembretes([recebido], '2027-03-09T10:00:00')).toEqual([])
  })

  it('no máximo 20, os mais próximos, sem tocar nos ids dos treinos', () => {
    const muitos = Array.from({ length: 25 }, (_, i) =>
      combinado({ id: `c${i}`, hora: `${String(23 - (i % 20)).padStart(2, '0')}:00` }),
    ).map((c, i) => (i < 20 ? c : { ...c, data: '2027-03-11' }))
    const lista = lembretes(muitos, '2027-03-10T00:00:00')
    expect(lista).toHaveLength(20)
    expect(lista.map((l) => l.id)).toEqual(IDS_COMBINADOS)
    expect(lista.every((l, i) => !i || l.em >= lista[i - 1].em)).toBe(true)
    expect(IDS_COMBINADOS.some((id) => IDS_LEMBRETES.includes(id))).toBe(false)
  })
})

describe('pedidos na aba Amigos', () => {
  it('soma só o que espera a minha resposta', () => {
    const aberto = { aceito: false, meu: false }
    expect(
      pedidosDeJuntos(
        {
          desafios: [desafio(aberto), desafio({ aceito: false }), desafio()],
          combinados: [combinado(aberto), combinado({ ...aberto, data: '2027-03-01' })],
        },
        '2027-03-05',
      ),
    ).toBe(2)
    expect(pedidosDeJuntos(null)).toBe(0)
  })
})
