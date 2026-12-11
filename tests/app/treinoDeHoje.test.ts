import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { abrirTreinoDeHoje } from '@/app/treinoDeHoje'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { salvarFichaCompleta } from '@/db/repositorios'
import { definirRelogio, diaSemana } from '@/dominio/datas'
import { FICHA_EXEMPLO } from '@/importacao/exemplo'
import { montarFicha } from '@/importacao/tipos'
import { useConta } from '@/nuvem/conta'
import { estadoInicial } from '@/nuvem/sincronizar'

const UID = 'conta-1'
const HOJE = '2026-12-14'

beforeEach(async () => {
  await apagarTudo()
  definirRelogio(`${HOJE}T10:00:00`)
  const { ficha, treinos, exercicios } = montarFicha(FICHA_EXEMPLO, 'exemplo', '2026-12-01')
  await salvarFichaCompleta(ficha, treinos, exercicios)
  await db.sync.put(estadoInicial(UID))
  useConta.setState({
    estado: 'dentro',
    usuario: { uid: UID, nome: 'Dan', email: 'dan@exemplo.com', foto: null, provedor: 'email' },
  })
})

afterEach(() => {
  definirRelogio(null)
  useConta.setState({ estado: 'fora', usuario: null })
})

describe('Começar do widget', () => {
  it('começa o treino do dia e abre a Sessão', async () => {
    const destino = await abrirTreinoDeHoje()
    const sessao = await db.sessoes.where('status').equals('em_andamento').first()
    expect(destino).toBe(`/sessao/${sessao!.id}`)
    const treino = (await db.treinos.toArray()).find((t) => t.dias.includes(diaSemana(HOJE)))
    expect(sessao!.treinoId).toBe(treino!.id)
    expect(sessao!.data).toBe(HOJE)
    expect(await db.series.where('sessaoId').equals(sessao!.id).count()).toBeGreaterThan(0)
  })

  it('continua o treino aberto em vez de começar outro', async () => {
    const primeiro = await abrirTreinoDeHoje()
    expect(await abrirTreinoDeHoje()).toBe(primeiro)
    expect(await db.sessoes.count()).toBe(1)
  })

  it('não começa nada fora da conta ou com os dados de outra conta', async () => {
    useConta.setState({ estado: 'fora', usuario: null })
    expect(await abrirTreinoDeHoje()).toBe('/')
    useConta.setState({
      estado: 'dentro',
      usuario: { uid: 'outra', nome: 'X', email: 'x@exemplo.com', foto: null, provedor: 'email' },
    })
    expect(await abrirTreinoDeHoje()).toBe('/')
    expect(await db.sessoes.count()).toBe(0)
  })

  it('treino de hoje já feito ou dia de descanso abre o Hoje', async () => {
    const destino = await abrirTreinoDeHoje()
    const id = destino.split('/').pop()!
    await db.sessoes.update(id, { status: 'concluida', fim: `${HOJE}T11:00:00` })
    expect(await abrirTreinoDeHoje()).toBe('/')
    await db.treinos.toCollection().modify({ dias: [] })
    await db.sessoes.clear()
    expect(await abrirTreinoDeHoje()).toBe('/')
  })
})
