import type { Table } from 'dexie'
import type { BancoBora, EstadoSync } from '@/db/banco'
import {
  type Exclusao,
  TABELAS_SINCRONIZADAS,
  type TabelaSincronizada,
  transacaoSemMarcas,
} from '@/db/marcarAlteracoes'
import { agora } from '@/dominio/datas'
import type { Perfil } from '@/tipos'
import {
  type Cursor,
  type DocumentoNuvem,
  type Envio,
  ErroDeRede,
  type RepositorioNuvem,
} from './repositorio'
import { acrescentaAlgo, mesclarMotivacao } from './mesclarPerfil'
import { SEM_INTERNET } from './status'

export const LOTE_ENVIO = 400
export const PAGINA_RECEBIMENTO = 500
export const SOBREPOSICAO_MS = 120_000

type Linha = Record<string, unknown> & {
  id: string
  atualizadoEm?: string
  sincronizadoEm?: string
}

const pendente = (l: Linha) => !l.atualizadoEm || l.sincronizadoEm !== l.atualizadoEm

function semMarcaLocal(linha: Linha): Record<string, unknown> {
  const dados: Record<string, unknown> = { ...linha }
  delete dados.sincronizadoEm
  return dados
}

export interface ResultadoRodada {
  ok: boolean
  estado: EstadoSync
  erro?: 'rede' | 'sem-vinculo' | 'outro'
}

export function estadoInicial(uid: string | null): EstadoSync {
  return {
    chave: 'estado',
    uid,
    ultimoEnvio: null,
    ultimoRecebimento: null,
    pendentes: 0,
    ultimoErro: null,
    sincronizadoEm: null,
    pendenteDesde: null,
  }
}

function marcarPendencia(estado: EstadoSync) {
  const instante = agora().toISOString()
  estado.pendenteDesde = estado.pendentes > 0 ? (estado.pendenteDesde ?? instante) : null
}

function tabela(banco: BancoBora, nome: TabelaSincronizada): Table<Linha, string> {
  return banco.table(nome)
}

function inicioDoEnvio(estado: EstadoSync): string | null {
  const ultimo = estado.ultimoEnvio
  return ultimo && agora().toISOString() >= ultimo ? ultimo : null
}

async function coletar(banco: BancoBora, desde: string | null) {
  return banco.transaction('r', [...TABELAS_SINCRONIZADAS, 'exclusoes'], async () => {
    const itens: Envio[] = []
    for (const nome of TABELAS_SINCRONIZADAS) {
      const t = tabela(banco, nome)
      const linhas = (
        desde ? await t.where('atualizadoEm').above(desde).toArray() : await t.toArray()
      ).filter(pendente)
      for (const linha of linhas)
        itens.push({
          tabela: nome,
          id: linha.id,
          dados: semMarcaLocal(linha),
          atualizadoEm: linha.atualizadoEm ?? agora().toISOString(),
          excluido: false,
        })
    }
    const exclusoes = desde
      ? await banco.exclusoes.where('em').above(desde).toArray()
      : await banco.exclusoes.toArray()
    for (const e of exclusoes)
      itens.push({ tabela: e.tabela, id: e.id, dados: null, atualizadoEm: e.em, excluido: true })
    return { itens, exclusoes }
  })
}

export async function contarPendentes(banco: BancoBora, estado: EstadoSync): Promise<number> {
  const desde = inicioDoEnvio(estado)
  let total = 0
  for (const nome of TABELAS_SINCRONIZADAS) {
    const t = tabela(banco, nome)
    total += await (desde ? t.where('atualizadoEm').above(desde) : t.toCollection())
      .filter(pendente)
      .count()
  }
  total += desde
    ? await banco.exclusoes.where('em').above(desde).count()
    : await banco.exclusoes.count()
  return total
}

async function juntarPerfilDaNuvem(banco: BancoBora, repo: RepositorioNuvem, uid: string) {
  const local = (await banco.perfil.get('perfil')) as Linha | undefined
  if (!local || !pendente(local)) return
  const nuvem = await repo.perfilDaNuvem(uid)
  if (!nuvem) return
  const mesclado = mesclarMotivacao(local, nuvem)
  if (!acrescentaAlgo(local, mesclado)) return
  await banco.transaction('rw', banco.perfil, async (tx) => {
    transacaoSemMarcas(tx)
    const atual = (await banco.perfil.get('perfil')) as Linha | undefined
    if (atual?.atualizadoEm !== local.atualizadoEm) return
    await banco.perfil.put({ ...atual, ...mesclado } as unknown as Perfil)
  })
}

async function enviar(banco: BancoBora, repo: RepositorioNuvem, uid: string, estado: EstadoSync) {
  const { itens, exclusoes } = await coletar(banco, inicioDoEnvio(estado))
  if (!itens.length) return estado.ultimoEnvio
  for (let i = 0; i < itens.length; i += LOTE_ENVIO)
    await repo.enviarLote(uid, itens.slice(i, i + LOTE_ENVIO))
  await apagarExclusoesEnviadas(banco, exclusoes)
  await marcarEnviadas(banco, itens)
  const maior = itens.reduce((m, i) => (i.atualizadoEm > m ? i.atualizadoEm : m), '')
  return estado.ultimoEnvio && estado.ultimoEnvio > maior ? estado.ultimoEnvio : maior
}

async function apagarExclusoesEnviadas(banco: BancoBora, enviadas: readonly Exclusao[]) {
  if (!enviadas.length) return
  await banco.transaction('rw', banco.exclusoes, async () => {
    for (const e of enviadas) {
      const atual = await banco.exclusoes.get(e.id)
      if (atual && atual.em === e.em) await banco.exclusoes.delete(e.id)
    }
  })
}

async function marcarEnviadas(banco: BancoBora, itens: readonly Envio[]) {
  const vivas = itens.filter((i) => !i.excluido)
  if (!vivas.length) return
  await banco.transaction('rw', [...TABELAS_SINCRONIZADAS], async (tx) => {
    transacaoSemMarcas(tx)
    for (const item of vivas) {
      const t = tabela(banco, item.tabela)
      const atual = await t.get(item.id)
      if (atual && atual.atualizadoEm === item.atualizadoEm)
        await t.put({ ...atual, sincronizadoEm: item.atualizadoEm })
    }
  })
}

export async function aplicarDocumentos(banco: BancoBora, docs: readonly DocumentoNuvem[]) {
  await banco.transaction('rw', [...TABELAS_SINCRONIZADAS, 'exclusoes'], async (tx) => {
    transacaoSemMarcas(tx)
    for (const doc of docs) {
      if (!(TABELAS_SINCRONIZADAS as readonly string[]).includes(doc.tabela)) continue
      const t = tabela(banco, doc.tabela)
      const exclusao = await banco.exclusoes.get(doc.id)
      if (exclusao && exclusao.em > doc.atualizadoEm) continue
      const local = await t.get(doc.id)
      const ehPerfil = doc.tabela === 'perfil' && !doc.excluido && !!doc.dados
      if (local?.atualizadoEm && local.atualizadoEm > doc.atualizadoEm) {
        if (ehPerfil) {
          const mesclado = mesclarMotivacao(local, doc.dados!)
          if (acrescentaAlgo(local, mesclado)) {
            await t.put({ ...local, ...mesclado, atualizadoEm: agora().toISOString() })
          }
        }
        continue
      }
      if (exclusao) await banco.exclusoes.delete(doc.id)
      if (doc.excluido) {
        if (local) await t.delete(doc.id)
      } else if (doc.dados) {
        const mesclado = ehPerfil && local ? mesclarMotivacao(local, doc.dados) : null
        const mudou = !!mesclado && acrescentaAlgo(doc.dados, mesclado)
        await t.put({
          ...doc.dados,
          ...mesclado,
          id: doc.id,
          atualizadoEm: mudou ? agora().toISOString() : doc.atualizadoEm,
          sincronizadoEm: doc.atualizadoEm,
        } as Linha)
      }
    }
  })
}

function maisRecente(a: string | null, b: string): string {
  return a && Date.parse(a) > Date.parse(b) ? a : b
}

export interface OpcoesRodada {
  aoReceber?: (recebidos: number) => void
}

async function receber(
  banco: BancoBora,
  repo: RepositorioNuvem,
  uid: string,
  estado: EstadoSync,
  opcoes: OpcoesRodada,
) {
  const desde = estado.ultimoRecebimento
    ? new Date(Date.parse(estado.ultimoRecebimento) - SOBREPOSICAO_MS).toISOString()
    : null
  let apos: Cursor | null = null
  let ultimo = estado.ultimoRecebimento
  let recebidos = 0
  for (;;) {
    const docs = await repo.receberDesde(uid, desde, apos, PAGINA_RECEBIMENTO)
    if (!docs.length) break
    await aplicarDocumentos(banco, docs)
    recebidos += docs.length
    opcoes.aoReceber?.(recebidos)
    const fim = docs[docs.length - 1]
    apos = { servidorEm: fim.servidorEm, tabela: fim.tabela, id: fim.id }
    ultimo = maisRecente(ultimo, fim.servidorEm)
    if (docs.length < PAGINA_RECEBIMENTO) break
  }
  return ultimo
}

async function rodada(
  banco: BancoBora,
  repo: RepositorioNuvem,
  uid: string,
  opcoes: OpcoesRodada,
): Promise<ResultadoRodada> {
  const salvo = await banco.sync.get('estado')
  if (!salvo || salvo.uid !== uid)
    return { ok: false, erro: 'sem-vinculo', estado: salvo ?? estadoInicial(null) }
  const estado = { ...salvo }
  try {
    await juntarPerfilDaNuvem(banco, repo, uid)
    estado.ultimoEnvio = await enviar(banco, repo, uid, estado)
    estado.ultimoRecebimento = await receber(banco, repo, uid, estado, opcoes)
    estado.ultimoErro = null
    estado.pendentes = await contarPendentes(banco, estado)
    estado.sincronizadoEm = agora().toISOString()
    marcarPendencia(estado)
    await banco.sync.put(estado)
    return { ok: true, estado }
  } catch (e) {
    const rede = e instanceof ErroDeRede
    estado.ultimoErro = rede ? SEM_INTERNET : e instanceof Error ? e.message : String(e)
    estado.pendentes = await contarPendentes(banco, estado)
    marcarPendencia(estado)
    await banco.sync.put(estado)
    return { ok: false, erro: rede ? 'rede' : 'outro', estado }
  }
}

const travas = new WeakMap<BancoBora, Promise<unknown>>()

export function sincronizar(
  banco: BancoBora,
  repo: RepositorioNuvem,
  uid: string,
  opcoes: OpcoesRodada = {},
): Promise<ResultadoRodada> {
  const anterior = travas.get(banco) ?? Promise.resolve()
  const atual = anterior.catch(() => undefined).then(() => rodada(banco, repo, uid, opcoes))
  travas.set(banco, atual)
  return atual
}
