import { db, novoId } from '@/db/banco'
import { recompensasDoBanco } from '@/db/missoes'
import { ordemSessao } from '@/dominio/mascote'
import { agora, hojeISO } from '@/dominio/datas'
import { avaliarCompra, itemPorId, saldoDaLoja, type ResultadoCompra } from '@/dominio/loja'
import { normalizarNome } from '@/dominio/formatos'
import { noCatalogo } from '@/dominio/equivalentes'
import { grupoAutomatico } from '@/dominio/grupos'
import { preencher } from '@/dominio/progressao'
import {
  cargaDaSerie,
  cargaDeReserva,
  configDaChave,
  converterSerie,
  kgDasPlacas,
  naUnidade,
  planoNaUnidade,
} from '@/dominio/unidades'
import type {
  ConfigUnidade,
  DataISO,
  DiaSemana,
  Encaixe,
  ExercicioPlano,
  Ficha,
  Id,
  MetaSeries,
  Perfil,
  Pesagem,
  Serie,
  Sessao,
  Treino,
} from '@/tipos'

export async function obterPerfil(): Promise<Perfil | undefined> {
  return db.perfil.get('perfil')
}

export async function salvarPerfil(p: Perfil): Promise<void> {
  await db.perfil.put(p)
}

export async function definirMetaSeries(metaSeries: MetaSeries | null): Promise<void> {
  await db.perfil.update('perfil', { metaSeries })
}

export async function definirUnidade(chave: string, config: ConfigUnidade): Promise<void> {
  await db.transaction('rw', db.perfil, db.series, db.sessoes, async () => {
    const perfil = await db.perfil.get('perfil')
    if (!perfil) return
    await db.perfil.put({ ...perfil, unidades: { ...perfil.unidades, [chave]: config } })
    const emAndamento = await sessaoEmAndamento()
    const series = await db.series.where('chave').equals(chave).toArray()
    for (const s of series) {
      if (!s.feita && s.sessaoId === emAndamento?.id) {
        await db.series.update(s.id, converterSerie(s, config))
      } else if (s.placas !== null && s.placas !== undefined) {
        await db.series.update(s.id, { cargaKg: kgDasPlacas(s.placas, config.kgPorPlaca) })
      }
    }
  })
}

export async function comprarItem(id: string): Promise<ResultadoCompra> {
  const missoes = await recompensasDoBanco()
  return db.transaction('rw', db.perfil, db.sessoes, async () => {
    const perfil = await db.perfil.get('perfil')
    if (!perfil) return 'inexistente'
    const compras = perfil.compras ?? []
    const sessoes = await db.sessoes.toArray()
    const saldo = saldoDaLoja(sessoes, perfil.diasPorSemana, compras, missoes)
    const resultado = avaliarCompra(id, saldo, compras)
    if (resultado !== 'comprado') return resultado
    const item = itemPorId(id)!
    await db.perfil.put({
      ...perfil,
      compras: [...compras, id],
      visual: { ...perfil.visual, [item.encaixe]: id },
    })
    return resultado
  })
}

export async function marcarMedalhasVistas(ids: string[]): Promise<void> {
  await db.transaction('rw', db.perfil, async () => {
    const perfil = await db.perfil.get('perfil')
    if (!perfil) return
    const vistas = perfil.medalhasVistas ?? []
    const novas = ids.filter((id) => !vistas.includes(id))
    if (novas.length) await db.perfil.update('perfil', { medalhasVistas: [...vistas, ...novas] })
  })
}

export async function marcarResumoVisto(mes: string): Promise<void> {
  await db.transaction('rw', db.perfil, async () => {
    const perfil = await db.perfil.get('perfil')
    const vistos = perfil?.resumosVistos ?? []
    if (perfil && !vistos.includes(mes))
      await db.perfil.update('perfil', { resumosVistos: [...vistos, mes] })
  })
}

export async function usarItemDeMedalha(id: string): Promise<void> {
  const item = itemPorId(id)
  if (!item?.medalha) return
  await db.transaction('rw', db.perfil, async () => {
    const perfil = await db.perfil.get('perfil')
    if (!perfil) return
    const compras = perfil.compras ?? []
    await db.perfil.put({
      ...perfil,
      compras: compras.includes(id) ? compras : [...compras, id],
      visual: { ...perfil.visual, [item.encaixe]: id },
    })
  })
}

export async function equiparItem(encaixe: Encaixe, id: string | null): Promise<void> {
  await db.transaction('rw', db.perfil, async () => {
    const perfil = await db.perfil.get('perfil')
    if (!perfil) return
    const visual = { ...perfil.visual }
    if (id === null) delete visual[encaixe]
    else if ((perfil.compras ?? []).includes(id) && itemPorId(id)?.encaixe === encaixe) {
      visual[encaixe] = id
    } else return
    await db.perfil.put({ ...perfil, visual })
  })
}

export async function fichaAtiva(): Promise<Ficha | undefined> {
  const fichas = await db.fichas.toArray()
  return fichas.find((f) => f.ativa)
}

export async function treinosDaFicha(fichaId: Id): Promise<Treino[]> {
  const lista = await db.treinos.where('fichaId').equals(fichaId).toArray()
  return lista.sort((a, b) => a.ordem - b.ordem)
}

export async function exerciciosDoTreino(treinoId: Id): Promise<ExercicioPlano[]> {
  const lista = await db.exercicios.where('treinoId').equals(treinoId).toArray()
  return lista.sort((a, b) => a.ordem - b.ordem)
}

async function desativarOutras(exceto: Id): Promise<void> {
  const fichas = await db.fichas.toArray()
  for (const f of fichas) {
    if (f.ativa && f.id !== exceto) await db.fichas.update(f.id, { ativa: false })
  }
}

export async function salvarFichaCompleta(
  ficha: Ficha,
  treinos: Treino[],
  exercicios: ExercicioPlano[],
): Promise<void> {
  await db.transaction('rw', db.fichas, db.treinos, db.exercicios, async () => {
    if (ficha.ativa) await desativarOutras(ficha.id)
    const antigos = await db.treinos.where('fichaId').equals(ficha.id).primaryKeys()
    if (antigos.length) await db.exercicios.where('treinoId').anyOf(antigos).delete()
    await db.treinos.where('fichaId').equals(ficha.id).delete()
    await db.fichas.put(ficha)
    await db.treinos.bulkPut(treinos)
    await db.exercicios.bulkPut(exercicios)
  })
}

export async function ativarFicha(id: Id): Promise<void> {
  await db.transaction('rw', db.fichas, async () => {
    await desativarOutras(id)
    await db.fichas.update(id, { ativa: true })
  })
}

export async function definirTreinoDoDia(
  fichaId: Id,
  dia: DiaSemana,
  treinoId: Id | null,
): Promise<void> {
  await db.transaction('rw', db.treinos, async () => {
    const treinos = await db.treinos.where('fichaId').equals(fichaId).toArray()
    await db.treinos.bulkPut(
      treinos.map((t) => {
        const dias = t.dias.filter((d) => d !== dia)
        if (t.id === treinoId) dias.push(dia)
        return { ...t, dias: dias.sort((a, b) => a - b) }
      }),
    )
  })
}

export async function apagarFicha(id: Id): Promise<void> {
  await db.transaction('rw', db.fichas, db.treinos, db.exercicios, async () => {
    const treinos = await db.treinos.where('fichaId').equals(id).primaryKeys()
    if (treinos.length) await db.exercicios.where('treinoId').anyOf(treinos).delete()
    await db.treinos.where('fichaId').equals(id).delete()
    await db.fichas.delete(id)
  })
}

export async function sessaoEmAndamento(): Promise<Sessao | undefined> {
  return db.sessoes.where('status').equals('em_andamento').first()
}

async function seriesFeitasPorChave(chave: string, excluirSessaoId?: Id) {
  const todas = await db.series.where('chave').equals(chave).toArray()
  const feitas = todas.filter((s) => s.feita && s.sessaoId !== excluirSessaoId)
  const ids = [...new Set(feitas.map((s) => s.sessaoId))]
  const sessoes = (await db.sessoes.bulkGet(ids)).filter(
    (s): s is Sessao => !!s && s.status === 'concluida',
  )
  return { feitas, sessoes }
}

export async function ultimasSeriesDaChave(chave: string, antesDeSessaoId?: Id): Promise<Serie[]> {
  const { feitas, sessoes } = await seriesFeitasPorChave(chave, antesDeSessaoId)
  let candidatas = sessoes
  if (antesDeSessaoId) {
    const ref = await db.sessoes.get(antesDeSessaoId)
    if (ref) candidatas = sessoes.filter((s) => ordemSessao(s, ref) < 0)
  }
  if (!candidatas.length) return []
  const ultima = [...candidatas].sort(ordemSessao)[candidatas.length - 1]
  return feitas.filter((s) => s.sessaoId === ultima.id).sort((a, b) => a.ordem - b.ordem)
}

export async function reservaDaChave(
  chave: string,
  config: ConfigUnidade,
  antesDeSessaoId?: Id,
): Promise<number | null> {
  const todas = await db.series.where('chave').equals(chave).toArray()
  const feitas = todas.filter((s) => s.feita && s.sessaoId !== antesDeSessaoId)
  const ids = [...new Set(feitas.map((s) => s.sessaoId))]
  const ref = antesDeSessaoId ? await db.sessoes.get(antesDeSessaoId) : undefined
  const sessoes = (await db.sessoes.bulkGet(ids))
    .filter((s): s is Sessao => !!s)
    .filter((s) => !ref || ordemSessao(s, ref) < 0)
  const ordem = new Map([...sessoes].sort(ordemSessao).map((s, i) => [s.id, i] as const))
  const historico = feitas
    .filter((s) => ordem.has(s.sessaoId))
    .sort((a, b) => ordem.get(a.sessaoId)! - ordem.get(b.sessaoId)! || a.ordem - b.ordem)
  return cargaDeReserva(historico, config)
}

export async function seriesAnterioresDaChave(chave: string, sessaoId: Id): Promise<Serie[]> {
  const ref = await db.sessoes.get(sessaoId)
  const { feitas, sessoes } = await seriesFeitasPorChave(chave, sessaoId)
  const anteriores = ref ? sessoes.filter((s) => ordemSessao(s, ref) < 0) : sessoes
  const ordem = new Map([...anteriores].sort(ordemSessao).map((s, i) => [s.id, i] as const))
  return feitas
    .filter((s) => ordem.has(s.sessaoId))
    .sort((a, b) => ordem.get(a.sessaoId)! - ordem.get(b.sessaoId)! || a.ordem - b.ordem)
}

export async function iniciarSessao(
  treino: Treino,
  exercicios: ExercicioPlano[],
  data: DataISO = hojeISO(),
): Promise<Sessao> {
  const ultimas = new Map<string, Serie[]>()
  const perfil = await obterPerfil()
  const reservas = new Map<string, number | null>()
  for (const ex of exercicios) {
    ultimas.set(ex.id, await ultimasSeriesDaChave(ex.chave))
    reservas.set(ex.id, await reservaDaChave(ex.chave, configDaChave(perfil, ex.chave)))
  }
  return db.transaction('rw', db.sessoes, db.series, async () => {
    if (await sessaoEmAndamento()) throw new Error('Já existe um treino em andamento.')
    const sessao: Sessao = {
      id: novoId(),
      data,
      treinoId: treino.id,
      nomeTreino: treino.nome,
      tipo: 'completa',
      status: 'em_andamento',
      inicio: agora().toISOString(),
      fim: null,
      sensacao: null,
      notas: null,
    }
    const linhas: Serie[] = []
    const ordenados = [...exercicios].sort((a, b) => a.ordem - b.ordem)
    ordenados.forEach((ex, idx) => {
      const config = configDaChave(perfil, ex.chave)
      const base = preencher(
        planoNaUnidade(ex, config.unidade),
        naUnidade(ultimas.get(ex.id) ?? [], config.unidade),
        ex.series,
        reservas.get(ex.id) ?? null,
      )
      base.forEach((b, i) => {
        linhas.push({
          id: novoId(),
          sessaoId: sessao.id,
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
      })
    })
    await db.sessoes.add(sessao)
    await db.series.bulkAdd(linhas)
    return sessao
  })
}

export async function registrarCheckin(data: DataISO, treino: Treino | null): Promise<Sessao> {
  const instante = agora().toISOString()
  const sessao: Sessao = {
    id: novoId(),
    data,
    treinoId: treino?.id ?? null,
    nomeTreino: treino?.nome ?? 'Treino livre',
    tipo: 'checkin',
    status: 'concluida',
    inicio: instante,
    fim: instante,
    sensacao: null,
    notas: null,
  }
  await db.sessoes.add(sessao)
  return sessao
}

export async function concluirSessao(id: Id, cardioMin: number | null = null): Promise<void> {
  await db.transaction('rw', db.sessoes, db.series, async () => {
    const feitas = await db.series
      .where('sessaoId')
      .equals(id)
      .filter((s) => s.feita)
      .count()
    await db.sessoes.update(id, {
      fim: agora().toISOString(),
      status: 'concluida',
      cardioMin,
      ...(feitas === 0 ? { tipo: 'checkin' as const } : {}),
    })
  })
}

export async function desfazerSessao(id: Id): Promise<void> {
  await db.transaction('rw', db.sessoes, db.series, async () => {
    await db.series.where('sessaoId').equals(id).delete()
    await db.sessoes.delete(id)
  })
}

export async function atualizarSerie(id: Id, parcial: Partial<Omit<Serie, 'id'>>): Promise<void> {
  await db.series.update(id, parcial)
}

export async function cancelarSessao(id: Id): Promise<boolean> {
  return db.transaction('rw', db.sessoes, db.series, async () => {
    const sessao = await db.sessoes.get(id)
    if (!sessao || sessao.status !== 'em_andamento') return false
    await db.series.where('sessaoId').equals(id).delete()
    await db.sessoes.delete(id)
    return true
  })
}

function temCarga(s: Pick<Serie, 'cargaKg' | 'placas'>): boolean {
  return (s.placas ?? 0) > 0 || (s.cargaKg ?? 0) > 0
}

export async function marcarSerie(id: Id, feita: boolean): Promise<void> {
  await db.transaction('rw', db.series, async () => {
    await db.series.update(id, { feita, feitaEm: feita ? agora().toISOString() : null })
    const serie = await db.series.get(id)
    if (!feita || !serie || !temCarga(serie)) return
    const seguintes = (await db.series.where('sessaoId').equals(serie.sessaoId).toArray()).filter(
      (s) =>
        !s.feita &&
        s.chave === serie.chave &&
        s.ordemExercicio === serie.ordemExercicio &&
        s.ordem > serie.ordem &&
        !temCarga(s),
    )
    for (const s of seguintes) {
      await db.series.update(s.id, { cargaKg: serie.cargaKg, placas: serie.placas ?? null })
    }
  })
}

export async function adicionarSerie(sessaoId: Id, base: Serie): Promise<Serie> {
  return db.transaction('rw', db.series, async () => {
    const doExercicio = (await db.series.where('sessaoId').equals(sessaoId).toArray())
      .filter((s) => s.ordemExercicio === base.ordemExercicio && s.chave === base.chave)
      .sort((a, b) => a.ordem - b.ordem)
    const ultima = doExercicio[doExercicio.length - 1] ?? base
    const nova: Serie = {
      ...base,
      id: novoId(),
      sessaoId,
      ordem: ultima.ordem + 1,
      cargaKg: ultima.cargaKg,
      placas: ultima.placas ?? null,
      reps: ultima.reps,
      feita: false,
      feitaEm: null,
    }
    await db.series.add(nova)
    return nova
  })
}

export async function apagarSerie(id: Id): Promise<void> {
  await db.series.delete(id)
}

export async function adicionarExercicioNaSessao(
  sessaoId: Id,
  nome: string,
  series = 3,
): Promise<Serie[]> {
  const chave = normalizarNome(nome)
  const config = configDaChave(await obterPerfil(), chave)
  const ultimas = await ultimasSeriesDaChave(chave, sessaoId)
  const reserva = await reservaDaChave(chave, config, sessaoId)
  const [sugerida] = preencher(
    { series: 1, repsMax: null, cargaInicialKg: null, incrementoKg: 0, repsMin: null },
    naUnidade(ultimas, config.unidade),
    1,
    reserva,
  )
  return db.transaction('rw', db.series, async () => {
    const existentes = await db.series.where('sessaoId').equals(sessaoId).toArray()
    const ordemExercicio = existentes.reduce((m, s) => Math.max(m, s.ordemExercicio + 1), 0)
    const grupo = grupoAutomatico(nome)
    const linhas: Serie[] = Array.from({ length: series }, (_, i) => ({
      id: novoId(),
      sessaoId,
      exercicioId: null,
      nomeExercicio: nome.trim(),
      chave,
      grupo,
      ordemExercicio,
      ordem: i,
      ...cargaDaSerie(sugerida.cargaKg, config),
      reps: sugerida.reps,
      feita: false,
      feitaEm: null,
    }))
    await db.series.bulkAdd(linhas)
    return linhas
  })
}

export async function sessoesEntre(de: DataISO, ate: DataISO): Promise<Sessao[]> {
  return db.sessoes.where('data').between(de, ate, true, true).toArray()
}

export async function seriesDaSessao(sessaoId: Id): Promise<Serie[]> {
  const lista = await db.series.where('sessaoId').equals(sessaoId).toArray()
  return lista.sort((a, b) => a.ordemExercicio - b.ordemExercicio || a.ordem - b.ordem)
}

export async function listarPesagens(): Promise<Pesagem[]> {
  return db.pesagens.orderBy('data').toArray()
}

export async function pesagemDaData(data: DataISO): Promise<Pesagem | undefined> {
  return db.pesagens.where('data').equals(data).first()
}

export async function salvarPesagem(p: Pesagem): Promise<Pesagem> {
  return db.transaction('rw', db.pesagens, db.perfil, async () => {
    const existente = await db.pesagens.where('data').equals(p.data).first()
    const final = existente ? { ...p, id: existente.id } : p
    await db.pesagens.put(final)
    if (p.origemId) await mudarIgnorados((ids) => ids.filter((id) => id !== p.origemId))
    return final
  })
}

async function mudarIgnorados(mudar: (ids: string[]) => string[]): Promise<void> {
  const perfil = await db.perfil.get('perfil')
  const antes = perfil?.saudeIgnorados ?? []
  const depois = mudar(antes)
  if (perfil && depois.length !== antes.length)
    await db.perfil.update('perfil', { saudeIgnorados: depois })
}

export async function apagarPesagem(id: Id): Promise<void> {
  await db.transaction('rw', db.pesagens, db.perfil, async () => {
    const origemId = (await db.pesagens.get(id))?.origemId
    await db.pesagens.delete(id)
    if (origemId) await mudarIgnorados((ids) => (ids.includes(origemId) ? ids : [...ids, origemId]))
  })
}

export async function atualizarSessao(id: Id, parcial: Partial<Omit<Sessao, 'id'>>): Promise<void> {
  await db.sessoes.update(id, parcial)
}

export async function pularExercicio(sessaoId: Id, ordemExercicio: number): Promise<Serie[]> {
  return db.transaction('rw', db.series, async () => {
    const pendentes = (await db.series.where('sessaoId').equals(sessaoId).toArray()).filter(
      (s) => s.ordemExercicio === ordemExercicio && !s.feita,
    )
    await db.series.bulkDelete(pendentes.map((s) => s.id))
    return pendentes
  })
}

export async function restaurarSeries(series: Serie[]): Promise<void> {
  await db.series.bulkPut(series)
}

export interface TrocaFeita {
  series: Serie[]
  plano: ExercicioPlano | null
}

export async function trocarExercicio(
  sessaoId: Id,
  ordemExercicio: number,
  nome: string,
  naFicha = false,
): Promise<TrocaFeita> {
  const nomeLimpo = nome.trim()
  const chave = normalizarNome(nomeLimpo)
  const grupo = noCatalogo(nomeLimpo)?.grupo ?? grupoAutomatico(nomeLimpo)
  const config = configDaChave(await obterPerfil(), chave)
  const ultimas = naUnidade(await ultimasSeriesDaChave(chave, sessaoId), config.unidade)
  return db.transaction('rw', db.series, db.exercicios, async () => {
    const doExercicio = (await db.series.where('sessaoId').equals(sessaoId).toArray())
      .filter((s) => s.ordemExercicio === ordemExercicio)
      .sort((a, b) => a.ordem - b.ordem)
    const pendentes = doExercicio.filter((s) => !s.feita)
    for (const [i, s] of pendentes.entries()) {
      const anterior = ultimas[i] ?? ultimas[ultimas.length - 1]
      const valor = anterior?.cargaKg && anterior.cargaKg > 0 ? anterior.cargaKg : null
      const original = s.trocadoDe ?? s.chave
      await db.series.update(s.id, {
        nomeExercicio: nomeLimpo,
        chave,
        grupo,
        trocadoDe: original === chave ? null : original,
        exercicioId: naFicha ? s.exercicioId : null,
        ...(valor === null ? { cargaKg: null, placas: null } : cargaDaSerie(valor, config)),
        reps: anterior?.reps ?? s.reps,
      })
    }
    let plano: ExercicioPlano | null = null
    const exercicioId = doExercicio.find((s) => s.exercicioId)?.exercicioId
    if (naFicha && exercicioId) {
      plano = (await db.exercicios.get(exercicioId)) ?? null
      if (plano) await db.exercicios.update(plano.id, { nome: nomeLimpo, chave, grupo })
    }
    return { series: pendentes, plano }
  })
}

export async function desfazerTroca(troca: TrocaFeita): Promise<void> {
  await db.transaction('rw', db.series, db.exercicios, async () => {
    await db.series.bulkPut(troca.series)
    if (troca.plano) await db.exercicios.put(troca.plano)
  })
}

export async function ultimaVezDaChave(
  chave: string,
  sessaoId?: Id,
): Promise<{ cargaKg: number | null; reps: number | null } | null> {
  const ultimas = await ultimasSeriesDaChave(chave, sessaoId)
  const melhor = [...ultimas].sort((a, b) => (b.cargaKg ?? 0) - (a.cargaKg ?? 0))[0]
  return melhor ? { cargaKg: melhor.cargaKg, reps: melhor.reps } : null
}
