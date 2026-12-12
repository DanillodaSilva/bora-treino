import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { importarBackup, exportarBackup } from '@/db/backup'
import { BancoBora, db, novoId } from '@/db/banco'
import { cancelarSessao } from '@/db/repositorios'
import { type Envio, MemoriaRepositorio } from '@/nuvem/repositorio'
import { estadoInicial, sincronizar } from '@/nuvem/sincronizar'
import type { Perfil, Serie, Sessao } from '@/tipos'

const UID = 'conta-1'
const abertos: BancoBora[] = []

async function celular(): Promise<BancoBora> {
  const banco = new BancoBora(`teste-${novoId()}`)
  await banco.open()
  await banco.sync.put(estadoInicial(UID))
  abertos.push(banco)
  return banco
}

function sessao(id = novoId()): Sessao {
  return {
    id,
    data: '2026-12-10',
    treinoId: null,
    nomeTreino: 'Treino A',
    tipo: 'completa',
    status: 'em_andamento',
    inicio: '2026-12-10T10:00:00.000Z',
    fim: null,
    sensacao: null,
    notas: null,
  }
}

function serie(sessaoId: string, ordem: number): Serie {
  return {
    id: novoId(),
    sessaoId,
    exercicioId: null,
    nomeExercicio: 'Supino reto',
    chave: 'supino reto',
    grupo: 'peito',
    ordemExercicio: 0,
    ordem,
    cargaKg: 40,
    reps: 10,
    feita: false,
    feitaEm: null,
  }
}

function perfilBase(extra: Partial<Perfil> = {}): Perfil {
  return {
    id: 'perfil',
    nome: 'Dani',
    nascimento: null,
    alturaCm: 170,
    pesoMetaKg: null,
    objetivo: 'hipertrofia',
    diasPorSemana: 3,
    experiencia: 'iniciante',
    nomeMascote: 'Capi',
    criadoEm: '2026-12-01T10:00:00.000Z',
    ...extra,
  }
}

function hora(iso: string) {
  vi.setSystemTime(new Date(iso))
}

function espiarEnvios(repo: MemoriaRepositorio) {
  const lotes: Envio[][] = []
  const original = repo.enviarLote.bind(repo)
  vi.spyOn(repo, 'enviarLote').mockImplementation(async (uid, itens) => {
    lotes.push([...itens])
    return original(uid, itens)
  })
  return lotes
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  hora('2026-12-10T09:00:00.000Z')
})

afterEach(async () => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  for (const banco of abertos.splice(0)) {
    banco.close()
    await banco.delete()
  }
})

describe('sincronizar', () => {
  it('um put numa série envia só aquele documento', async () => {
    const a = await celular()
    const repo = new MemoriaRepositorio()
    const s = sessao()
    const linhas = [serie(s.id, 0), serie(s.id, 1)]
    await a.sessoes.add(s)
    await a.series.bulkAdd(linhas)
    expect((await sincronizar(a, repo, UID)).ok).toBe(true)
    const lotes = espiarEnvios(repo)
    hora('2026-12-10T09:10:00.000Z')
    await a.series.update(linhas[0].id, { reps: 12 })
    const r = await sincronizar(a, repo, UID)
    expect(r.ok).toBe(true)
    expect(lotes.flat().map((i) => i.id)).toEqual([linhas[0].id])
    expect(r.estado.pendentes).toBe(0)
  })

  it('cancelar um treino com 12 séries envia 13 exclusões e esvazia a fila', async () => {
    const repo = new MemoriaRepositorio()
    const s = sessao()
    await db.sync.put(estadoInicial(UID))
    await db.sessoes.add(s)
    await db.series.bulkAdd(Array.from({ length: 12 }, (_, i) => serie(s.id, i)))
    await sincronizar(db, repo, UID)
    const lotes = espiarEnvios(repo)
    hora('2026-12-10T09:20:00.000Z')
    await cancelarSessao(s.id)
    expect(await db.exclusoes.count()).toBe(13)
    await sincronizar(db, repo, UID)
    const enviados = lotes.flat()
    expect(enviados).toHaveLength(13)
    expect(enviados.every((i) => i.excluido && i.dados === null)).toBe(true)
    expect(await db.exclusoes.count()).toBe(0)
    await db.transaction('rw', db.tables, async () => {
      for (const t of db.tables) await t.clear()
    })
  })

  it('o que vem da nuvem não volta como alteração (sem eco)', async () => {
    const a = await celular()
    const b = await celular()
    const repo = new MemoriaRepositorio()
    const s = sessao()
    await a.sessoes.add(s)
    await a.series.add(serie(s.id, 0))
    await sincronizar(a, repo, UID)
    hora('2026-12-10T09:30:00.000Z')
    await sincronizar(b, repo, UID)
    const recebida = await b.sessoes.get(s.id)
    expect(recebida?.atualizadoEm).toBe('2026-12-10T09:00:00.000Z')
    expect(await b.exclusoes.count()).toBe(0)
    const lotes = espiarEnvios(repo)
    const r = await sincronizar(b, repo, UID)
    expect(lotes.flat()).toHaveLength(0)
    expect(r.estado.pendentes).toBe(0)
  })

  it('dois celulares editam a mesma série: vale a edição mais nova', async () => {
    const a = await celular()
    const b = await celular()
    const repo = new MemoriaRepositorio()
    const s = sessao()
    const x = serie(s.id, 0)
    await a.sessoes.add(s)
    await a.series.add(x)
    await sincronizar(a, repo, UID)
    await sincronizar(b, repo, UID)
    hora('2026-12-10T10:00:00.000Z')
    await a.series.update(x.id, { cargaKg: 50 })
    hora('2026-12-10T10:05:00.000Z')
    await b.series.update(x.id, { cargaKg: 60 })
    await sincronizar(a, repo, UID)
    await sincronizar(b, repo, UID)
    await sincronizar(a, repo, UID)
    expect((await a.series.get(x.id))?.cargaKg).toBe(60)
    expect((await b.series.get(x.id))?.cargaKg).toBe(60)
  })

  it('edição antiga de um celular offline não apaga a mais nova da nuvem', async () => {
    const a = await celular()
    const b = await celular()
    const repo = new MemoriaRepositorio()
    const s = sessao()
    const x = serie(s.id, 0)
    await a.series.add(x)
    await sincronizar(a, repo, UID)
    await sincronizar(b, repo, UID)
    hora('2026-12-10T10:00:00.000Z')
    await b.series.update(x.id, { reps: 8 })
    hora('2026-12-10T10:05:00.000Z')
    await a.series.update(x.id, { reps: 15 })
    await sincronizar(a, repo, UID)
    await sincronizar(b, repo, UID)
    expect((await b.series.get(x.id))?.reps).toBe(15)
    expect(repo.docs.get(`${UID}|series|${x.id}`)?.dados?.reps).toBe(15)
  })

  it('apagar uma sessão num celular apaga no outro', async () => {
    const a = await celular()
    const b = await celular()
    const repo = new MemoriaRepositorio()
    const s = sessao()
    await a.sessoes.add(s)
    await a.series.bulkAdd([serie(s.id, 0), serie(s.id, 1)])
    await sincronizar(a, repo, UID)
    await sincronizar(b, repo, UID)
    expect(await b.series.count()).toBe(2)
    hora('2026-12-10T11:00:00.000Z')
    await a.transaction('rw', a.sessoes, a.series, async () => {
      await a.series.where('sessaoId').equals(s.id).delete()
      await a.sessoes.delete(s.id)
    })
    await sincronizar(a, repo, UID)
    await sincronizar(b, repo, UID)
    expect(await b.sessoes.get(s.id)).toBeUndefined()
    expect(await b.series.count()).toBe(0)
    expect(await b.exclusoes.count()).toBe(0)
  })

  it('sem rede: guarda o erro, conta as pendências e não perde nada', async () => {
    const a = await celular()
    const repo = new MemoriaRepositorio()
    const s = sessao()
    await a.sessoes.add(s)
    await a.series.bulkAdd([serie(s.id, 0), serie(s.id, 1)])
    repo.offline = true
    const falha = await sincronizar(a, repo, UID)
    expect(falha.ok).toBe(false)
    expect(falha.erro).toBe('rede')
    expect(falha.estado.ultimoErro).toBe('Sem internet.')
    expect(falha.estado.pendentes).toBe(3)
    expect(await a.series.count()).toBe(2)
    repo.offline = false
    const certo = await sincronizar(a, repo, UID)
    expect(certo.ok).toBe(true)
    expect(certo.estado.ultimoErro).toBeNull()
    expect(certo.estado.pendentes).toBe(0)
    expect(repo.docs.size).toBe(3)
  })

  it('1.000 séries vão em 3 lotes e chegam inteiras no outro celular', async () => {
    const a = await celular()
    const b = await celular()
    const repo = new MemoriaRepositorio()
    const s = sessao()
    await a.series.bulkAdd(Array.from({ length: 999 }, (_, i) => serie(s.id, i)))
    await a.sessoes.add(s)
    const lotes = espiarEnvios(repo)
    await sincronizar(a, repo, UID)
    expect(lotes.map((l) => l.length)).toEqual([400, 400, 200])
    await sincronizar(b, repo, UID)
    expect(await b.series.count()).toBe(999)
    expect(await b.sessoes.count()).toBe(1)
  }, 30_000)

  it('duas rodadas ao mesmo tempo: a segunda espera a primeira', async () => {
    const a = await celular()
    const repo = new MemoriaRepositorio()
    await a.sessoes.add(sessao())
    let ativas = 0
    let maximo = 0
    const original = repo.enviarLote.bind(repo)
    vi.spyOn(repo, 'enviarLote').mockImplementation(async (uid, itens) => {
      ativas += 1
      maximo = Math.max(maximo, ativas)
      await new Promise((r) => setTimeout(r, 20))
      await original(uid, itens)
      ativas -= 1
    })
    const primeira = sincronizar(a, repo, UID)
    await a.sessoes.add(sessao())
    const segunda = sincronizar(a, repo, UID)
    const [r1, r2] = await Promise.all([primeira, segunda])
    expect(r1.ok && r2.ok).toBe(true)
    expect(maximo).toBe(1)
    expect(repo.docs.size).toBe(2)
  })

  it('celular sem vínculo com a conta não sincroniza', async () => {
    const a = await celular()
    await a.sync.put(estadoInicial('outra-conta'))
    const r = await sincronizar(a, new MemoriaRepositorio(), UID)
    expect(r).toMatchObject({ ok: false, erro: 'sem-vinculo' })
  })

  it('relógio do celular voltou: reenvia tudo em vez de perder', async () => {
    const a = await celular()
    const repo = new MemoriaRepositorio()
    await a.sessoes.add(sessao())
    hora('2026-12-20T10:00:00.000Z')
    await sincronizar(a, repo, UID)
    hora('2026-12-10T10:00:00.000Z')
    const nova = sessao()
    await a.sessoes.add(nova)
    await sincronizar(a, repo, UID)
    expect(repo.docs.has(`${UID}|sessoes|${nova.id}`)).toBe(true)
  })
})

describe('backup e datas', () => {
  it('backup antigo sem atualizadoEm é importado com a hora da importação', async () => {
    const base = await exportarBackup()
    const s = sessao()
    hora('2026-12-11T08:00:00.000Z')
    await importarBackup({ ...base, sessoes: [s] })
    expect((await db.sessoes.get(s.id))?.atualizadoEm).toBe('2026-12-11T08:00:00.000Z')
    await db.transaction('rw', db.tables, async () => {
      for (const t of db.tables) await t.clear()
    })
  })

  it('perfil de dois celulares junta as medalhas vistas e guarda o missoesDesde mais antigo', async () => {
    const a = await celular()
    const b = await celular()
    const repo = new MemoriaRepositorio()
    await a.perfil.put(perfilBase({ missoesDesde: '2026-11-30', medalhasVistas: ['treino-1'] }))
    await sincronizar(a, repo, UID)
    hora('2026-12-10T09:05:00.000Z')
    await b.perfil.put(perfilBase({ missoesDesde: '2026-12-07', medalhasVistas: ['forte'] }))
    hora('2026-12-10T09:10:00.000Z')
    await sincronizar(b, repo, UID)
    const pb = await b.perfil.get('perfil')
    expect(pb?.missoesDesde).toBe('2026-11-30')
    expect(new Set(pb?.medalhasVistas)).toEqual(new Set(['treino-1', 'forte']))
    hora('2026-12-10T09:15:00.000Z')
    await sincronizar(b, repo, UID)
    await sincronizar(a, repo, UID)
    const pa = await a.perfil.get('perfil')
    expect(pa?.missoesDesde).toBe('2026-11-30')
    expect(new Set(pa?.medalhasVistas)).toEqual(new Set(['treino-1', 'forte']))
    const lotes = espiarEnvios(repo)
    await sincronizar(a, repo, UID)
    await sincronizar(b, repo, UID)
    expect(lotes.flat()).toHaveLength(0)
  })

  it('perfil mais novo da nuvem não apaga as medalhas vistas do celular', async () => {
    const a = await celular()
    const b = await celular()
    const repo = new MemoriaRepositorio()
    await a.perfil.put(perfilBase({ medalhasVistas: ['treino-1', 'treino-10'] }))
    hora('2026-12-10T09:05:00.000Z')
    await b.perfil.put(perfilBase({ nome: 'Dani S' }))
    await sincronizar(b, repo, UID)
    hora('2026-12-10T09:10:00.000Z')
    await sincronizar(a, repo, UID)
    const pa = await a.perfil.get('perfil')
    expect(pa?.nome).toBe('Dani S')
    expect(pa?.medalhasVistas).toEqual(['treino-1', 'treino-10'])
  })

  it('resumos vistos e pesagens ignoradas dos dois celulares se juntam', async () => {
    const a = await celular()
    const b = await celular()
    const repo = new MemoriaRepositorio()
    await a.perfil.put(perfilBase({ resumosVistos: ['2026-10'], saudeIgnorados: ['hc-1'] }))
    await sincronizar(a, repo, UID)
    hora('2026-12-10T09:05:00.000Z')
    await b.perfil.put(perfilBase({ resumosVistos: ['2026-11'], saudeIgnorados: ['hc-2'] }))
    await sincronizar(b, repo, UID)
    hora('2026-12-10T09:10:00.000Z')
    await sincronizar(a, repo, UID)
    for (const banco of [a, b]) {
      const p = await banco.perfil.get('perfil')
      expect(new Set(p?.resumosVistos)).toEqual(new Set(['2026-10', '2026-11']))
      expect(new Set(p?.saudeIgnorados)).toEqual(new Set(['hc-1', 'hc-2']))
    }
  })

  it('peso do corpo, tempo, quedas e bi-set sobem e voltam iguais', async () => {
    const a = await celular()
    const b = await celular()
    const repo = new MemoriaRepositorio()
    const s = sessao()
    const corpo: Serie = {
      ...serie(s.id, 0),
      corpoKg: 82.5,
      ajusteKg: -20,
      cargaKg: 62.5,
      conjunto: 'x',
      quedas: [{ cargaKg: 52.5, placas: null, ajusteKg: -30, reps: 6 }],
    }
    const tempo: Serie = { ...serie(s.id, 1), cargaKg: null, reps: null, segundos: 45 }
    await a.sessoes.put(s)
    await a.series.bulkPut([corpo, tempo])
    await sincronizar(a, repo, UID)
    await sincronizar(b, repo, UID)
    expect(await b.series.get(corpo.id)).toMatchObject(corpo)
    expect(await b.series.get(tempo.id)).toMatchObject(tempo)
  })

  it('pesagem do Health Connect sobe e volta igual; os passos ficam no celular', async () => {
    const a = await celular()
    const b = await celular()
    const repo = new MemoriaRepositorio()
    const pesagem = {
      id: 'saude-2026-12-08',
      data: '2026-12-08',
      pesoKg: 82.9,
      cinturaCm: null,
      nota: null,
      origem: 'health_connect' as const,
      origemId: 'hc-1',
    }
    await a.pesagens.put(pesagem)
    await a.passos.put({ data: '2026-12-08', total: 6240, lidoEm: '' })
    await sincronizar(a, repo, UID)
    await sincronizar(b, repo, UID)
    expect(await b.pesagens.get(pesagem.id)).toMatchObject(pesagem)
    expect(await b.passos.count()).toBe(0)
  })
})
