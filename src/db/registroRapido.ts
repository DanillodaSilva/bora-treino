import { agora as relogio, diferencaDias, hojeISO } from '@/dominio/datas'
import { normalizarNome } from '@/dominio/formatos'
import { grupoAutomatico } from '@/dominio/grupos'
import { preencher } from '@/dominio/progressao'
import {
  chavesDoRetrato,
  montarRetrato,
  NOME_TREINO_RAPIDO,
  type EstadoRetrato,
  type ModoRegistroRapido,
  type Retrato,
} from '@/dominio/registroRapido'
import { cargaDaSerie, configDaChave, naUnidade, planoNaUnidade } from '@/dominio/unidades'
import { registroRapido, type EntradaRapida } from '@/nativo/registroRapido'
import type { ConfigUnidade, ExercicioPlano, Perfil, Serie, Sessao, Treino } from '@/tipos'
import { db, novoId } from './banco'
import { fichaAtiva, reservaDaChave, sessaoEmAndamento, ultimasSeriesDaChave } from './repositorios'

export interface ConfigRegistroRapido {
  ligado: boolean
  modo: ModoRegistroRapido
}

export const DIAS_VALIDADE_FILA = 7
export const NOME_MAXIMO_FILA = 80

export async function carregarEstadoRetrato(
  config: ConfigRegistroRapido,
  agora: Date = relogio(),
): Promise<EstadoRetrato> {
  const ficha = await fichaAtiva()
  const treinos: Treino[] = ficha
    ? await db.treinos.where('fichaId').equals(ficha.id).toArray()
    : []
  const exercicios: ExercicioPlano[] = treinos.length
    ? await db.exercicios
        .where('treinoId')
        .anyOf(treinos.map((t) => t.id))
        .toArray()
    : []
  const sessao = (await sessaoEmAndamento()) ?? null
  const seriesSessao = sessao ? await db.series.where('sessaoId').equals(sessao.id).toArray() : []
  const sessoesHoje = await db.sessoes.where('data').equals(hojeISO(agora)).toArray()
  const perfil = await db.perfil.get('perfil')
  const base = {
    ...config,
    sessao,
    seriesSessao,
    sessoesHoje,
    treinos,
    exercicios,
    unidades: perfil?.unidades,
  }
  const ultimas = new Map<string, Serie[]>()
  const reservas = new Map<string, number | null>()
  for (const chave of chavesDoRetrato(base)) {
    ultimas.set(chave, await ultimasSeriesDaChave(chave, sessao?.id))
    reservas.set(chave, await reservaDaChave(chave, configDaChave(perfil, chave), sessao?.id))
  }
  return { ...base, ultimas, reservas }
}

export async function gerarRetrato(
  config: ConfigRegistroRapido,
  agora: Date = relogio(),
): Promise<Retrato> {
  return montarRetrato(await carregarEstadoRetrato(config, agora), agora)
}

export async function publicarRetrato(config: ConfigRegistroRapido): Promise<void> {
  const retrato = await gerarRetrato(config)
  await registroRapido().publicar({ retrato: JSON.stringify(retrato) })
}

function instante(iso: string): string {
  const data = new Date(iso)
  return Number.isNaN(data.getTime()) ? relogio().toISOString() : data.toISOString()
}

function valida(e: EntradaRapida, hoje: string): boolean {
  if (typeof e.nomeExercicio !== 'string' || !e.nomeExercicio.trim()) return false
  if (!Number.isInteger(e.ordemSerie) || e.ordemSerie < 0) return false
  if (!Number.isInteger(e.ordemExercicio) || e.ordemExercicio < 0) return false
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.data)) return false
  const dias = diferencaDias(hoje, e.data)
  return dias >= 0 && dias <= DIAS_VALIDADE_FILA
}

function limitarCarga(carga: number): number {
  if (!Number.isFinite(carga) || carga < 0) return 0
  return Math.min(500, Math.round(carga * 4) / 4)
}

function limitarReps(reps: number): number {
  if (!Number.isFinite(reps) || reps < 0) return 0
  return Math.min(100, Math.round(reps))
}

function cargaDaEntrada(
  e: EntradaRapida,
  config: ConfigUnidade,
): { cargaKg: number | null; placas: number | null } {
  if (e.unidade !== 'placa') return { cargaKg: limitarCarga(e.cargaKg), placas: null }
  return cargaDaSerie(e.cargaKg, { unidade: 'placa', kgPorPlaca: config.kgPorPlaca })
}

async function seriesPlanejadas(
  sessaoId: string,
  treinoId: string,
  perfil: Perfil | undefined,
): Promise<Serie[]> {
  const planos = await db.exercicios.where('treinoId').equals(treinoId).toArray()
  const linhas: Serie[] = []
  const ordenados = [...planos].sort((a, b) => a.ordem - b.ordem)
  for (const [idx, ex] of ordenados.entries()) {
    const config = configDaChave(perfil, ex.chave)
    const anteriores = naUnidade(await ultimasSeriesDaChave(ex.chave), config.unidade)
    const reserva = await reservaDaChave(ex.chave, config)
    preencher(planoNaUnidade(ex, config.unidade), anteriores, ex.series, reserva).forEach(
      (b, i) => {
        linhas.push({
          id: novoId(),
          sessaoId,
          exercicioId: ex.id,
          nomeExercicio: ex.nome,
          chave: ex.chave,
          grupo: ex.grupo,
          ordemExercicio: idx,
          ordem: i,
          ...cargaDaSerie(b.cargaKg, config),
          reps: b.reps,
          feita: false,
          feitaEm: null,
        })
      },
    )
  }
  return linhas
}

export interface ResultadoAplicacao {
  tratadas: string[]
  aplicadas: string[]
  descartadas: string[]
}

export async function aplicarPendentes(
  entradas: EntradaRapida[],
  agora: Date = relogio(),
): Promise<ResultadoAplicacao> {
  const hoje = hojeISO(agora)
  const ordenadas = [...entradas].sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))
  const descartadas = ordenadas.filter((e) => !valida(e, hoje))
  for (const e of descartadas) {
    console.info(`Registro rápido: entrada ${e.id} de ${e.data} descartada`)
  }
  const validas = ordenadas.filter((e) => valida(e, hoje))
  const perfil = await db.perfil.get('perfil')
  const planejadas = new Map<string, Serie[]>()
  for (const e of validas) {
    const treinoId = e.iniciarSessao?.treinoId
    if (!treinoId || planejadas.has(e.sessaoId) || (await db.sessoes.get(e.sessaoId))) continue
    planejadas.set(e.sessaoId, await seriesPlanejadas(e.sessaoId, treinoId, perfil))
  }
  const aplicadas: string[] = []
  await db.transaction('rw', db.sessoes, db.series, db.exercicios, async () => {
    const destino = new Map<string, string>()
    for (const e of validas) {
      const repetida =
        (await db.series.get(e.id)) ?? (await db.series.where('origemId').equals(e.id).first())
      if (repetida) continue
      let sessaoId = destino.get(e.sessaoId) ?? e.sessaoId
      if (!(await db.sessoes.get(sessaoId))) {
        const aberta = await db.sessoes.where('status').equals('em_andamento').first()
        if (aberta) {
          sessaoId = aberta.id
        } else {
          const sessao: Sessao = {
            id: e.sessaoId,
            data: e.data,
            treinoId: e.iniciarSessao?.treinoId ?? null,
            nomeTreino: e.iniciarSessao?.nomeTreino ?? NOME_TREINO_RAPIDO,
            tipo: 'completa',
            status: 'em_andamento',
            inicio: instante(e.criadoEm),
            fim: null,
            sensacao: null,
            notas: null,
          }
          await db.sessoes.add(sessao)
          const linhas = planejadas.get(e.sessaoId) ?? []
          if (linhas.length) await db.series.bulkAdd(linhas)
        }
        destino.set(e.sessaoId, sessaoId)
      }
      const nome = e.nomeExercicio.trim().slice(0, NOME_MAXIMO_FILA)
      const chave = normalizarNome(e.chave) || normalizarNome(nome)
      const carga = cargaDaEntrada(e, configDaChave(perfil, chave))
      const reps = limitarReps(e.reps)
      const feitaEm = instante(e.criadoEm)
      const candidatas = (await db.series.where('sessaoId').equals(sessaoId).toArray()).filter(
        (s) => !s.feita && s.chave === chave && s.ordem === e.ordemSerie,
      )
      const alvo = candidatas.find((s) => s.ordemExercicio === e.ordemExercicio) ?? candidatas[0]
      if (alvo) {
        await db.series.update(alvo.id, { ...carga, reps, feita: true, feitaEm, origemId: e.id })
        aplicadas.push(alvo.id)
        continue
      }
      const plano = e.exercicioId ? await db.exercicios.get(e.exercicioId) : undefined
      const nova: Serie = {
        id: e.id,
        sessaoId,
        exercicioId: plano ? e.exercicioId : null,
        nomeExercicio: nome,
        chave,
        grupo: plano?.grupo ?? grupoAutomatico(nome),
        ordemExercicio: e.ordemExercicio,
        ordem: e.ordemSerie,
        ...carga,
        reps,
        feita: true,
        feitaEm,
      }
      await db.series.add(nova)
      aplicadas.push(nova.id)
    }
  })
  return {
    tratadas: ordenadas.map((e) => e.id),
    aplicadas,
    descartadas: descartadas.map((e) => e.id),
  }
}

export async function sincronizarRegistroRapido(
  config: ConfigRegistroRapido,
): Promise<ResultadoAplicacao> {
  const plugin = registroRapido()
  const { pendentes } = await plugin.lerPendentes()
  let resultado: ResultadoAplicacao = { tratadas: [], aplicadas: [], descartadas: [] }
  if (pendentes.length) {
    resultado = await aplicarPendentes(pendentes)
    await plugin.confirmar({ ids: resultado.tratadas })
  }
  await publicarRetrato(config)
  return resultado
}
