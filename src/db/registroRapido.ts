import { academiaDoTreino, academiasVisiveis } from '@/dominio/academias'
import { pctDoCorpo, pesoNaData } from '@/dominio/corpoNaSerie'
import { agora as relogio, diferencaDias, hojeISO } from '@/dominio/datas'
import { normalizarNome } from '@/dominio/formatos'
import { formatoDaSerie, limitarSegundos } from '@/dominio/formatoSerie'
import { noCatalogo } from '@/dominio/equivalentes'
import { grupoAutomatico } from '@/dominio/grupos'
import { semanaLeveEm } from '@/dominio/estagnacao'
import { linhaDeCarga, planoNaLinha } from '@/dominio/linhaDeCarga'
import {
  chavesDoRetrato,
  chaveUltimas,
  montarRetrato,
  NOME_TREINO_RAPIDO,
  type EstadoRetrato,
  type ModoRegistroRapido,
  type ContextoDaChave,
  type Retrato,
} from '@/dominio/registroRapido'
import { cargaDaSerie, configDaChave, type CargaGravada } from '@/dominio/unidades'
import { SEM_FORMATO } from '@/dominio/valoresSerie'
import { registroRapido, type EntradaRapida } from '@/nativo/registroRapido'
import type { ConfigUnidade, ExercicioPlano, Serie, Sessao, Treino } from '@/tipos'
import { academiaParaTreinar } from './academias'
import { db } from './banco'
import {
  contextoDaLinha,
  copiarParaPendentes,
  fichaAtiva,
  montarSeriesDoPlano,
  sessaoEmAndamento,
  trocarPendentes,
} from './repositorios'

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
  const academia = sessao
    ? academiaDoTreino(perfil, sessao.academiaId)
    : await academiaParaTreinar()
  const linhaDa = (chave: string) => linhaDeCarga(perfil, chave, academia?.id)
  const chaves = new Set([...exercicios, ...seriesSessao].map((e) => e.chave))
  const base = {
    ...config,
    sessao,
    seriesSessao,
    sessoesHoje,
    treinos,
    trocas: perfil?.trocasDeDia,
    exercicios: exercicios.map((e) => planoNaLinha(perfil, e, linhaDa(e.chave))),
    unidades: Object.fromEntries(
      [...chaves].map((chave) => [chave, configDaChave(perfil, linhaDa(chave))]),
    ),
    semanasLeves: perfil?.semanasLeves,
    academia: academia && { id: academia.id, nome: academia.nome },
    academias: academiasVisiveis(perfil).length,
  }
  const contextos = new Map<string, ContextoDaChave>()
  for (const { chave, formato } of chavesDoRetrato(base)) {
    contextos.set(
      chaveUltimas(chave, formato),
      await contextoDaLinha(
        linhaDa(chave),
        configDaChave(perfil, linhaDa(chave)),
        formato,
        sessao?.id,
      ),
    )
  }
  return { ...base, contextos }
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
  pesoKg: number | null,
): CargaGravada {
  if (e.unidade === 'corpo') {
    const pctCorpo = config.pctCorpo ?? pctDoCorpo(e.nomeExercicio)
    return cargaDaSerie(e.cargaKg, { unidade: 'corpo', kgPorPlaca: null, pctCorpo }, pesoKg)
  }
  if (e.unidade !== 'placa') return { cargaKg: limitarCarga(e.cargaKg), placas: null }
  return cargaDaSerie(e.cargaKg, { unidade: 'placa', kgPorPlaca: config.kgPorPlaca })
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
  const daqui = (await academiaParaTreinar())?.id ?? null
  const academiaDa = (e: EntradaRapida) => e.iniciarSessao?.academiaId ?? daqui
  const planejadas = new Map<string, Serie[]>()
  for (const e of validas) {
    const treinoId = e.iniciarSessao?.treinoId
    if (!treinoId || planejadas.has(e.sessaoId) || (await db.sessoes.get(e.sessaoId))) continue
    const planos = await db.exercicios.where('treinoId').equals(treinoId).toArray()
    planejadas.set(
      e.sessaoId,
      await montarSeriesDoPlano(e.sessaoId, planos, e.data, false, academiaDa(e)),
    )
  }
  const pesagens = await db.pesagens.toArray()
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
            ...(academiaDa(e) && { academiaId: academiaDa(e) }),
          }
          await db.sessoes.add(sessao)
          const linhas = planejadas.get(e.sessaoId) ?? []
          if (linhas.length) await db.series.bulkAdd(linhas)
        }
        destino.set(e.sessaoId, sessaoId)
      }
      const nome = e.nomeExercicio.trim().slice(0, NOME_MAXIMO_FILA)
      const chave = normalizarNome(e.chave) || normalizarNome(nome)
      const tempo = typeof e.segundos === 'number'
      const { academiaId } = (await db.sessoes.get(sessaoId))!
      const config = configDaChave(perfil, linhaDeCarga(perfil, chave, academiaId))
      const valores = {
        ...cargaDaEntrada(e, config, pesoNaData(pesagens, e.data)),
        reps: tempo ? null : limitarReps(e.reps),
        ...(tempo && { segundos: limitarSegundos(e.segundos!) }),
        ...(tempo && !e.cargaKg && { cargaKg: null, placas: null }),
      }
      const feitaEm = instante(e.criadoEm)
      const semanaLeve =
        formatoDaSerie(valores) === 'carga' && !!semanaLeveEm(perfil?.semanasLeves, chave, e.data)
      let daSessao = await db.series.where('sessaoId').equals(sessaoId).toArray()
      const { trocaDe } = e
      const trocadas = daSessao.filter(
        (s) =>
          !s.feita && s.chave === trocaDe?.chave && s.ordemExercicio === trocaDe.ordemExercicio,
      )
      if (trocadas.length) {
        const novos = { ...valores, ...(semanaLeve && { leve: true as const }) }
        await trocarPendentes(
          trocadas,
          { nome, chave, grupo: noCatalogo(nome)?.grupo ?? grupoAutomatico(nome), tempo },
          trocadas.map(() => novos),
        )
        daSessao = await db.series.where('sessaoId').equals(sessaoId).toArray()
      }
      const doExercicio = daSessao.filter((s) => s.chave === chave)
      const candidatas = doExercicio.filter((s) => !s.feita && s.ordem === e.ordemSerie)
      const alvo = candidatas.find((s) => s.ordemExercicio === e.ordemExercicio) ?? candidatas[0]
      if (alvo) {
        await db.series.update(alvo.id, {
          ...SEM_FORMATO,
          quedas: alvo.quedas,
          ...valores,
          feita: true,
          feitaEm,
          origemId: e.id,
        })
        await copiarParaPendentes((await db.series.get(alvo.id))!)
        aplicadas.push(alvo.id)
        continue
      }
      const plano = e.exercicioId ? await db.exercicios.get(e.exercicioId) : undefined
      const leve = doExercicio.length ? doExercicio.some((s) => s.leve) : semanaLeve
      const nova: Serie = {
        id: e.id,
        sessaoId,
        exercicioId: plano ? e.exercicioId : null,
        nomeExercicio: nome,
        chave,
        grupo: plano?.grupo ?? grupoAutomatico(nome),
        ordemExercicio: e.ordemExercicio,
        ordem: e.ordemSerie,
        ...valores,
        feita: true,
        feitaEm,
        ...(leve && { leve }),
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
