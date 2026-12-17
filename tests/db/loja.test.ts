import { beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo, exportarBackup, importarBackup } from '@/db/backup'
import { db } from '@/db/banco'
import { recompensasDoBanco } from '@/db/missoes'
import { comprarItem, equiparItem, pegarItem, usarItemDeMedalha } from '@/db/repositorios'
import type { Perfil } from '@/tipos'

const perfil: Perfil = {
  id: 'perfil',
  nome: 'Teste',
  nascimento: null,
  alturaCm: 170,
  pesoMetaKg: null,
  objetivo: 'hipertrofia',
  diasPorSemana: 6,
  experiencia: 'iniciante',
  nomeMascote: 'Capi',
  criadoEm: '2026-11-23T10:00:00.000Z',
}

async function treinos(datas: string[]) {
  for (const [i, data] of datas.entries()) {
    await db.sessoes.add({
      id: `s${i}`,
      data,
      treinoId: null,
      nomeTreino: 'Treino',
      tipo: 'completa',
      status: 'concluida',
      inicio: `${data}T10:00:00.000Z`,
      fim: `${data}T11:00:00.000Z`,
      sensacao: null,
      notas: null,
      cardioMin: 30,
    })
  }
}

beforeEach(async () => {
  await apagarTudo()
  await db.perfil.put(perfil)
})

describe('compras da loja', () => {
  it('compra, já veste o item e desconta do saldo', async () => {
    await treinos(['2026-12-01', '2026-12-02', '2026-12-03'])
    expect(await comprarItem('faixa-verde')).toBe('comprado')
    const salvo = await db.perfil.get('perfil')
    expect(salvo?.compras).toEqual(['faixa-verde'])
    expect(salvo?.visual).toEqual({ cabeca: 'faixa-verde' })
    expect(await comprarItem('faixa-verde')).toBe('ja-tem')
    expect(await comprarItem('coroa')).toBe('sem-saldo')
    expect((await db.perfil.get('perfil'))?.compras).toEqual(['faixa-verde'])
  })

  it('tira e veste de novo só o que foi comprado', async () => {
    await treinos(['2026-12-01', '2026-12-02', '2026-12-03'])
    await comprarItem('faixa-verde')
    await equiparItem('cabeca', null)
    expect((await db.perfil.get('perfil'))?.visual).toEqual({})
    await equiparItem('cabeca', 'coroa')
    expect((await db.perfil.get('perfil'))?.visual).toEqual({})
    await equiparItem('cabeca', 'faixa-verde')
    expect((await db.perfil.get('perfil'))?.visual).toEqual({ cabeca: 'faixa-verde' })
  })

  it('compras e visual entram no backup e voltam iguais', async () => {
    await treinos(['2026-12-01', '2026-12-02', '2026-12-03'])
    await comprarItem('garrafinha')
    const antes = await exportarBackup()
    await apagarTudo()
    await importarBackup(JSON.parse(JSON.stringify(antes)))
    const p = await db.perfil.get('perfil')
    expect(p?.compras).toEqual(['garrafinha'])
    expect(p?.visual).toEqual({ mao: 'garrafinha' })
  })

  it('item de medalha liberado veste sem gastar moedas', async () => {
    await usarItemDeMedalha('capa-heroi')
    const p = await db.perfil.get('perfil')
    expect(p?.visual).toEqual({ costas: 'capa-heroi' })
    expect(p?.compras).toEqual(['capa-heroi'])
    await usarItemDeMedalha('coroa')
    expect((await db.perfil.get('perfil'))?.visual).toEqual({ costas: 'capa-heroi' })
  })

  it('missoesDesde e medalhasVistas entram no backup e voltam iguais', async () => {
    await db.perfil.update('perfil', {
      missoesDesde: '2026-12-07',
      medalhasVistas: ['treino-1', 'forte'],
    })
    const antes = await exportarBackup()
    await apagarTudo()
    await importarBackup(JSON.parse(JSON.stringify(antes)))
    const p = await db.perfil.get('perfil')
    expect(p?.missoesDesde).toBe('2026-12-07')
    expect(p?.medalhasVistas).toEqual(['treino-1', 'forte'])
  })
})

describe('itens e moedas da dupla', () => {
  const bonus = (id: string, data: string) => ({ id, data, moedas: 20 as const })

  it('as moedas do combinado pagam a compra, uma vez por dia', async () => {
    const mesmoDia = [bonus('c1', '2026-12-01'), bonus('c2', '2026-12-01')]
    await db.perfil.update('perfil', { bonusJuntos: mesmoDia })
    const saldo = async () => (await recompensasDoBanco()).reduce((soma, r) => soma + r.moedas, 0)
    expect(await saldo()).toBe(20)
    await db.perfil.update('perfil', {
      bonusJuntos: [...mesmoDia, bonus('c3', '2026-12-03'), bonus('c4', '2026-12-04')],
    })
    expect(await saldo()).toBe(40)
  })

  it('só pega a bandeira com 3 desafios diferentes cumpridos', async () => {
    await db.perfil.update('perfil', { desafiosCumpridos: ['d1', 'd2', 'd2'] })
    await pegarItem('bandeira-dupla')
    expect((await db.perfil.get('perfil'))?.compras ?? []).toEqual([])
    await db.perfil.update('perfil', { desafiosCumpridos: ['d1', 'd2', 'd3'] })
    await pegarItem('bandeira-dupla')
    expect((await db.perfil.get('perfil'))?.compras).toEqual(['bandeira-dupla'])
    expect(await comprarItem('cenario-podio')).not.toBe('comprado')
  })

  it('desafios cumpridos e bônus vão e voltam iguais no backup', async () => {
    const extra = { desafiosCumpridos: ['d1', 'd2'], bonusJuntos: [bonus('c1', '2026-12-01')] }
    await db.perfil.update('perfil', extra)
    const copia = JSON.parse(JSON.stringify(await exportarBackup()))
    await apagarTudo()
    await importarBackup(copia)
    expect(await db.perfil.get('perfil')).toMatchObject(extra)
  })
})
