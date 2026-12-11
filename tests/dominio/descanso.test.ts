import { describe, expect, it } from 'vitest'
import { avisoDescanso, podePerguntarDescanso } from '@/dominio/descanso'
import { destinoDoLink } from '@/app/linksBora'

const blocos = [
  {
    nome: 'Supino reto',
    series: [
      { id: 'a', feita: true },
      { id: 'b', feita: true },
      { id: 'c', feita: false },
      { id: 'd', feita: false },
    ],
  },
  { nome: 'Leg press', series: [{ id: 'e', feita: false }] },
]

describe('descanso', () => {
  it('o aviso de fim fala da próxima série', () => {
    expect(avisoDescanso(blocos, 'b')).toEqual({
      texto: 'Próxima: série 3 de 4 do Supino reto',
      fimTexto: 'Bora pra série 3 de 4 do Supino reto',
    })
  })

  it('pula para o próximo exercício e avisa quando acabou', () => {
    const feitas = blocos.map((b) => ({
      ...b,
      series: b.series.map((s) => ({ ...s, feita: true })),
    }))
    feitas[1].series[0].feita = false
    expect(avisoDescanso(feitas, 'x').fimTexto).toBe('Bora pra série 1 de 1 do Leg press')
    expect(avisoDescanso(feitas, 'e').fimTexto).toBe('Treino completo! Abra o Bora para concluir.')
  })

  it('não pergunta de novo antes de 30 dias', () => {
    const dia = 86_400_000
    expect(podePerguntarDescanso(null, 0)).toBe(true)
    expect(podePerguntarDescanso(0, 29 * dia)).toBe(false)
    expect(podePerguntarDescanso(0, 30 * dia)).toBe(true)
  })

  it('o link bora:// só aceita os destinos conhecidos', () => {
    expect(destinoDoLink('bora://sessao/abc-123')).toEqual({ tipo: 'sessao', id: 'abc-123' })
    expect(destinoDoLink('bora://treino/hoje')).toEqual({ tipo: 'treinoHoje' })
    expect(destinoDoLink('bora://treino/hoje?carga=999')).toEqual({ tipo: 'treinoHoje' })
    expect(destinoDoLink('bora://sessao/a/b')).toBeNull()
    expect(destinoDoLink('bora://sessao/a%20b')).toBeNull()
    expect(destinoDoLink('https://exemplo.com/sessao/1')).toBeNull()
    expect(destinoDoLink('bora://apagar/tudo')).toBeNull()
  })
})
