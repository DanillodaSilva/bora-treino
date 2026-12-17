import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { definirRelogio } from '@/dominio/datas'
import { type Combinado, IDS_COMBINADOS } from '@/dominio/juntos'
import { cancelarCombinados, reagendarCombinados } from '@/nativo/lembretes'

interface Aviso {
  title: string
  body: string
  schedule: { at: Date }
}

const ln = vi.hoisted(() => ({
  createChannel: vi.fn(async () => undefined),
  cancel: vi.fn(async () => undefined),
  schedule: vi.fn<(x: { notifications: Aviso[] }) => Promise<void>>(async () => undefined),
  permissao: true,
}))

vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: ln }))
vi.mock('@/nativo/notificacoes', () => ({
  notificacoesNativas: () => true,
  temPermissaoDeNotificar: async () => ln.permissao,
}))

const combinado = (resto: Partial<Combinado> = {}): Combinado => ({
  id: 'c1',
  uid: 'a1',
  meu: true,
  data: '2027-03-10',
  hora: '19:00',
  onde: 'Smart Fit',
  aceito: true,
  osDoisTreinaram: false,
  ...resto,
})

const guardar = (combinados: Combinado[] | null) =>
  db.amigos.put({
    chave: 'amigos',
    cartao: null,
    lista: [{ uid: 'a1', apelido: 'Juliana' }],
    juntos: combinados && { desafios: [], combinados },
  } as never)

const agendados = () => ln.schedule.mock.calls.flatMap(([x]) => x.notifications)
const todosOsIds = { notifications: IDS_COMBINADOS.map((id) => ({ id })) }

beforeEach(async () => {
  vi.clearAllMocks()
  ln.permissao = true
  await apagarTudo()
  definirRelogio('2027-03-10T17:50:00')
})

afterEach(() => definirRelogio(null))

describe('lembrete do combinado no celular', () => {
  it('marca 1 hora antes, com o texto que pede para conferir', async () => {
    await guardar([combinado()])
    await reagendarCombinados()
    expect(agendados()).toHaveLength(1)
    const [aviso] = agendados()
    expect(aviso.schedule.at).toEqual(new Date('2027-03-10T18:00:00'))
    expect(aviso.title).toBe('Bora com Juliana às 19h?')
    expect(aviso.body).toContain('Veja se está de pé.')
  })

  it('faltando menos de 1 hora, não marca', async () => {
    definirRelogio('2027-03-10T18:10:00')
    await guardar([combinado()])
    await reagendarCombinados()
    expect(ln.schedule).not.toHaveBeenCalled()
  })

  it('cancelado pela outra pessoa, o aviso antigo sai', async () => {
    await guardar([])
    await reagendarCombinados()
    expect(ln.cancel).toHaveBeenCalledWith(todosOsIds)
    expect(ln.schedule).not.toHaveBeenCalled()
  })

  it('sem permissão ou sem o SQL, não marca nada', async () => {
    ln.permissao = false
    await guardar([combinado()])
    await reagendarCombinados()
    ln.permissao = true
    await guardar(null)
    await reagendarCombinados()
    expect(ln.schedule).not.toHaveBeenCalled()
  })

  it('sair da conta tira só os avisos dos combinados', async () => {
    await cancelarCombinados()
    expect(ln.cancel).toHaveBeenCalledTimes(1)
    expect(ln.cancel).toHaveBeenCalledWith(todosOsIds)
  })
})
