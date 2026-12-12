import { beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { converterFichasComTempo, converterFichasUmaVez } from '@/db/converterFichas'
import { iniciarSessao, salvarFichaCompleta } from '@/db/repositorios'
import { exercicioVazio, fichaDoRascunho, rascunhoVazio } from '@/importacao/tipos'

async function fichaCom(textos: string[]) {
  const r = rascunhoVazio('2026-12-01')
  r.treinos[0].exercicios = textos.map((repsTexto, i) => ({
    ...exercicioVazio(`Exercício ${i}`),
    repsMin: null,
    repsMax: null,
    repsTexto,
  }))
  const { ficha, treinos, exercicios } = fichaDoRascunho(r, null, 'manual')
  await salvarFichaCompleta(ficha, treinos, exercicios)
  return treinos[0]
}

const naOrdem = async () => (await db.exercicios.toArray()).sort((a, b) => a.ordem - b.ordem)

beforeEach(async () => {
  await apagarTudo()
  localStorage.clear()
})

describe('conversão das fichas com tempo', () => {
  it('converte só quando o texto inteiro é um tempo, e repetir não muda nada', async () => {
    await fichaCom(['30-45s', 'até a falha', '45s cada lado', '1 min'])
    expect(await converterFichasComTempo()).toBe(2)
    const depois = await naOrdem()
    expect(depois[0]).toMatchObject({ tipo: 'tempo', segMin: 30, segMax: 45, repsTexto: null })
    expect(depois[1]).toMatchObject({ repsTexto: 'até a falha' })
    expect(depois[1].tipo).toBeUndefined()
    expect(depois[2]).toMatchObject({ repsTexto: '45s cada lado' })
    expect(depois[3]).toMatchObject({ tipo: 'tempo', segMin: 60, segMax: 60 })
    expect(await converterFichasComTempo()).toBe(0)
    expect(await naOrdem()).toEqual(depois)
  })

  it('roda uma vez só no aparelho', async () => {
    await fichaCom(['falha'])
    await converterFichasUmaVez()
    await db.exercicios.toCollection().modify({ repsTexto: '45s' })
    await converterFichasUmaVez()
    expect((await naOrdem())[0].repsTexto).toBe('45s')
  })

  it('espera o treino em andamento terminar', async () => {
    const treino = await fichaCom(['45s'])
    const sessao = await iniciarSessao(treino, await naOrdem())
    await converterFichasUmaVez()
    expect((await naOrdem())[0].repsTexto).toBe('45s')
    await db.sessoes.delete(sessao.id)
    await converterFichasUmaVez()
    expect((await naOrdem())[0].tipo).toBe('tempo')
  })
})
