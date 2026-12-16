import { db, novoId } from '@/db/banco'
import { recompensasDoBanco } from '@/db/missoes'
import { comCardios, NOME_SO_CARDIO } from '@/dominio/cardio'
import { ordemSessao } from '@/dominio/mascote'
import { agora, hojeISO } from '@/dominio/datas'
import {
  avaliarCompra,
  itemPorId,
  podePegar,
  saldoDaLoja,
  type ItemLoja,
  type ResultadoCompra,
} from '@/dominio/loja'
import { normalizarNome } from '@/dominio/formatos'
import { comAjuste, pctDoCorpo, pesoNaData, usaPesoDoCorpo } from '@/dominio/corpoNaSerie'
import { FAIXA_PADRAO, formatoDaSerie, type FormatoSerie } from '@/dominio/formatoSerie'
import { noCatalogo } from '@/dominio/equivalentes'
import { grupoAutomatico } from '@/dominio/grupos'
import { melhorSerie } from '@/dominio/progressao'
import {
  cargaDaSerie,
  cargaDeReserva,
  configDaChave,
  converterSerie,
  formatoDoRegistro,
  kgDasPlacas,
  unidadeDaCarga,
  valorNaUnidade,
} from '@/dominio/unidades'
import { anteciparTroca, unirTrocas } from '@/dominio/trocas'
import { academiaDoTreino } from '@/dominio/academias'
import { semanaLeveEm } from '@/dominio/estagnacao'
import {
  linhaDeCarga,
  metaDaAcademia,
  partesDaLinha,
  planoNaLinha,
  separa,
} from '@/dominio/linhaDeCarga'
import { metasAtivas, serieBateMeta } from '@/dominio/metas'
import {
  prepararSeries,
  seriesDoPlano,
  textoPrimeiraVez,
  type OutraAcademia,
  type SeriePreparada,
} from '@/dominio/prepararSeries'
import type { ContextoDaChave } from '@/dominio/registroRapido'
import { repetirUltima } from '@/dominio/repetirUltima'
import { SEM_FORMATO } from '@/dominio/valoresSerie'
import type {
  Cardio,
  ConfigUnidade,
  DataISO,
  DiaSemana,
  Encaixe,
  ExercicioPlano,
  Ficha,
  Grupo,
  Id,
  MetaSeries,
  MinutosPressa,
  Perfil,
  Pesagem,
  Serie,
  Sessao,
  Treino,
  TrocaDeDia,
} from '@/tipos'
import { academiaParaTreinar } from './academias'

export async function obterPerfil(): Promise<Perfil | undefined> {
  return db.perfil.get('perfil')
}

export async function salvarPerfil(p: Perfil): Promise<void> {
  await db.perfil.put(p)
}

export async function definirMetaSeries(metaSeries: MetaSeries | null): Promise<void> {
  await db.perfil.update('perfil', { metaSeries })
}

export async function definirUnidade(
  linha: string,
  config: ConfigUnidade,
  cargaEraLastro = false,
): Promise<void> {
  await db.transaction('rw', db.perfil, db.series, db.sessoes, db.pesagens, async () => {
    const perfil = await db.perfil.get('perfil')
    if (!perfil) return
    const { chave } = partesDaLinha(linha)
    const antigas = Object.entries(perfil.unidades ?? {}).filter(
      ([l]) => config.unidade !== 'corpo' || !l.startsWith(`${chave}@`),
    )
    const novo = { ...perfil, unidades: { ...Object.fromEntries(antigas), [linha]: config } }
    await db.perfil.put(novo)
    const emAndamento = await sessaoEmAndamento()
    const pesoKg = emAndamento ? await pesoDaData(emAndamento.data) : null
    const series = await db.series.where('chave').equals(chave).toArray()
    const sessoes = await db.sessoes.bulkGet([...new Set(series.map((s) => s.sessaoId))])
    const linhas = new Map(
      sessoes.flatMap((s) => (s ? [[s.id, linhaDeCarga(novo, chave, s.academiaId)] as const] : [])),
    )
    for (const s of series) {
      const daSerie = linhas.get(s.sessaoId) ?? chave
      const herda = daSerie !== linha && !novo.unidades[daSerie] && linha === chave
      if (daSerie !== linha && !herda) continue
      if (!s.feita && s.sessaoId === emAndamento?.id) {
        const carga = unidadeDaCarga(configDaChave(novo, daSerie), formatoDaSerie(s) === 'tempo')
        await db.series.update(s.id, {
          ...converterSerie(s, carga, pesoKg, cargaEraLastro),
          ...(s.quedas?.length && carga.unidade !== valorAtual(s) ? { quedas: undefined } : {}),
        })
      } else if (
        !herda &&
        config.unidade === 'placa' &&
        s.placas !== null &&
        s.placas !== undefined
      ) {
        await db.series.update(s.id, { cargaKg: kgDasPlacas(s.placas, config.kgPorPlaca) })
      }
    }
  })
}

export async function pesoDaData(data: DataISO): Promise<number | null> {
  return pesoNaData(await db.pesagens.toArray(), data)
}

function valorAtual(s: Serie): ConfigUnidade['unidade'] {
  if (formatoDaSerie(s) === 'corpo') return 'corpo'
  return s.placas !== null && s.placas !== undefined ? 'placa' : 'kg'
}

export async function ligarPesoDoCorpo(nomes: string[]): Promise<void> {
  const candidatos = [...new Set(nomes.filter(usaPesoDoCorpo))]
  if (!candidatos.length) return
  await db.transaction('rw', db.perfil, db.series, async () => {
    const perfil = await db.perfil.get('perfil')
    if (!perfil) return
    const novas = await unidadesDoCorpo(perfil, candidatos)
    if (!Object.keys(novas).length) return
    await db.perfil.put({ ...perfil, unidades: { ...perfil.unidades, ...novas } })
  })
}

async function unidadesDoCorpo(perfil: Perfil, nomes: string[]) {
  const novas: Record<string, ConfigUnidade> = {}
  for (const nome of nomes) {
    const chave = normalizarNome(nome)
    if (perfil.unidades?.[chave]) continue
    if (await db.series.where('chave').equals(chave).count()) continue
    novas[chave] = { unidade: 'corpo', kgPorPlaca: null, pctCorpo: pctDoCorpo(nome) }
  }
  return novas
}

export async function ignorarPesoDoCorpo(chave: string): Promise<void> {
  await db.transaction('rw', db.perfil, async () => {
    const perfil = await db.perfil.get('perfil')
    const ignorados = perfil?.corpoIgnorados ?? []
    if (perfil && !ignorados.includes(chave))
      await db.perfil.update('perfil', { corpoIgnorados: [...ignorados, chave] })
  })
}

export async function chaveEhTempo(nome: string, antes?: Referencia): Promise<boolean> {
  const chave = normalizarNome(nome)
  const ficha = await fichaAtiva()
  const treinos = ficha ? await db.treinos.where('fichaId').equals(ficha.id).primaryKeys() : []
  const plano = await db.exercicios
    .where('treinoId')
    .anyOf(treinos)
    .filter((e) => e.chave === chave)
    .first()
  if (plano) return plano.tipo === 'tempo'
  const daLinha = await ultimasSeriesDaLinha(chave, antes)
  const [ultima] = daLinha.length
    ? daLinha
    : (await ultimaVez(chave, antes, undefined, true)).series
  if (ultima) return formatoDaSerie(ultima) === 'tempo'
  return noCatalogo(nome)?.porTempo === true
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
  if (item?.medalha) await ganharItem(item)
}

export async function pegarItem(id: string): Promise<void> {
  const item = itemPorId(id)
  if (!item) return
  const [sessoes, perfil] = await Promise.all([db.sessoes.toArray(), db.perfil.get('perfil')])
  if (podePegar(item, sessoes, hojeISO(), perfil?.desafiosCumpridos)) await ganharItem(item)
}

async function ganharItem({ id, encaixe }: ItemLoja): Promise<void> {
  await db.transaction('rw', db.perfil, async () => {
    const perfil = await db.perfil.get('perfil')
    if (!perfil) return
    const compras = perfil.compras ?? []
    await db.perfil.put({
      ...perfil,
      compras: compras.includes(id) ? compras : [...compras, id],
      visual: { ...perfil.visual, [encaixe]: id },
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
  await ligarPesoDoCorpo(exercicios.filter((e) => e.tipo !== 'tempo').map((e) => e.nome))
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

export type Referencia = Id | Sessao

const idDe = (antes?: Referencia) => (typeof antes === 'string' ? antes : antes?.id)

async function sessaoDe(antes?: Referencia): Promise<Sessao | undefined> {
  return typeof antes === 'string' ? db.sessoes.get(antes) : antes
}

interface FiltroDaLinha {
  excluirSessaoId?: Id
  formato?: FormatoSerie
  outras?: boolean
}

async function feitasDaLinha(linha: string, f: FiltroDaLinha = {}) {
  const { chave } = partesDaLinha(linha)
  const todas = await db.series.where('chave').equals(chave).toArray()
  const feitas = todas.filter(
    (s) =>
      s.feita &&
      s.sessaoId !== f.excluirSessaoId &&
      (!f.formato || formatoDaSerie(s) === f.formato),
  )
  const ids = [...new Set(feitas.map((s) => s.sessaoId))]
  const perfil = await obterPerfil()
  const sessoes = (await db.sessoes.bulkGet(ids)).filter(
    (s): s is Sessao => !!s && (linhaDeCarga(perfil, chave, s.academiaId) === linha) !== !!f.outras,
  )
  return { feitas, sessoes }
}

export async function linhaDeHoje(chave: string, sessaoId?: Id): Promise<string> {
  const sessao = sessaoId ? await db.sessoes.get(sessaoId) : undefined
  const academiaId = sessao ? sessao.academiaId : (await academiaParaTreinar())?.id
  return linhaDeCarga(await obterPerfil(), chave, academiaId)
}

export async function ultimasSeriesDaLinha(
  linha: string,
  antes?: Referencia,
  formato?: FormatoSerie,
): Promise<Serie[]> {
  return (await ultimaVez(linha, antes, formato)).series
}

async function ultimaVez(
  linha: string,
  antes?: Referencia,
  formato?: FormatoSerie,
  outras = false,
): Promise<{ series: Serie[]; data: DataISO | null; sessao: Sessao | null }> {
  const todas = await feitasDaLinha(linha, { excluirSessaoId: idDe(antes), formato, outras })
  const feitas = todas.feitas.filter((s) => !s.leve)
  const firmes = new Set(feitas.map((s) => s.sessaoId))
  const sessoes = todas.sessoes.filter((s) => s.status === 'concluida' && firmes.has(s.id))
  const ref = await sessaoDe(antes)
  const candidatas = ref ? sessoes.filter((s) => ordemSessao(s, ref) < 0) : sessoes
  if (!candidatas.length) return { series: [], data: null, sessao: null }
  const ultima = [...candidatas].sort(ordemSessao)[candidatas.length - 1]
  const series = feitas.filter((s) => s.sessaoId === ultima.id)
  return {
    series: series.sort((a, b) => a.ordem - b.ordem),
    data: ultima.data,
    sessao: ultima,
  }
}

async function outraAcademia(
  linha: string,
  formato: FormatoSerie,
  antes?: Referencia,
): Promise<OutraAcademia | null> {
  const perfil = await obterPerfil()
  const { chave } = partesDaLinha(linha)
  if ((perfil?.academias?.length ?? 0) < 2 || !separa(perfil, chave)) return null
  const { series, sessao } = await ultimaVez(linha, antes, formato, true)
  const academia = sessao && academiaDoTreino(perfil, sessao.academiaId)
  if (!academia) return null
  const { unidade } = configDaChave(perfil, linhaDeCarga(perfil, chave, sessao.academiaId))
  return {
    nome: academia.nome,
    unidade: formato === 'tempo' && unidade === 'corpo' ? 'kg' : unidade,
    ultimas: series,
  }
}

export async function textoDaPrimeiraVez(linha: string, sessaoId: Id): Promise<string | null> {
  const { chave } = partesDaLinha(linha)
  const series = await db.series.where('sessaoId').equals(sessaoId).toArray()
  const serie = series.find((s) => s.chave === chave)
  const outra = serie && (await outraAcademia(linha, formatoDaSerie(serie), sessaoId))
  return outra ? textoPrimeiraVez(outra) : null
}

export async function contextoDaLinha(
  linha: string,
  config: ConfigUnidade,
  formato: FormatoSerie,
  antes?: Referencia,
): Promise<ContextoDaChave> {
  const ultima = await ultimaVez(linha, antes, formato)
  const anteriores = await feitasAntes(linha, antes)
  return {
    ultimas: ultima.series,
    ultimaData: ultima.data,
    reserva: cargaDeReserva(
      anteriores.filter((s) => !s.leve),
      config,
    ),
    outra: anteriores.length ? null : await outraAcademia(linha, formato, antes),
  }
}

async function feitasAntes(
  linha: string,
  antes?: Referencia,
  soConcluidas = false,
): Promise<Serie[]> {
  const ref = await sessaoDe(antes)
  const { feitas, sessoes } = await feitasDaLinha(linha, { excluirSessaoId: idDe(antes) })
  const anteriores = sessoes.filter(
    (s) => (!soConcluidas || s.status === 'concluida') && (!ref || ordemSessao(s, ref) < 0),
  )
  const ordem = new Map([...anteriores].sort(ordemSessao).map((s, i) => [s.id, i] as const))
  return feitas
    .filter((s) => ordem.has(s.sessaoId))
    .sort((a, b) => ordem.get(a.sessaoId)! - ordem.get(b.sessaoId)! || a.ordem - b.ordem)
}

export async function seriesAnterioresDaLinha(linha: string, sessaoId: Id): Promise<Serie[]> {
  return feitasAntes(linha, sessaoId, true)
}

export async function montarSeriesDoPlano(
  sessaoId: Id,
  exercicios: ExercicioPlano[],
  data: DataISO,
  jaCortado = false,
  academiaId: Id | null = null,
  antes?: Sessao,
): Promise<Serie[]> {
  const perfil = await obterPerfil()
  const pesoKg = await pesoDaData(data)
  const linhas: Serie[] = []
  const ordenados = [...exercicios].sort((a, b) => a.ordem - b.ordem)
  for (const [ordemExercicio, daFicha] of ordenados.entries()) {
    const recomecaDepois = !!daFicha.recomecarCom && daFicha.recomecarCom.desde > data
    const ex = recomecaDepois ? { ...daFicha, recomecarCom: null } : daFicha
    const linha = linhaDeCarga(perfil, ex.chave, academiaId)
    const config = configDaChave(perfil, linha)
    const formato = formatoDoRegistro(config.unidade, ex.tipo === 'tempo')
    const valores = prepararSeries(planoNaLinha(perfil, ex, linha), {
      ...(await contextoDaLinha(linha, config, formato, antes)),
      config,
      pesoKg,
      semanaLeve: !!semanaLeveEm(perfil?.semanasLeves, ex.chave, data),
      ...(jaCortado && { quantidade: ex.series }),
    })
    valores.forEach((v, ordem) => {
      linhas.push({
        id: novoId(),
        sessaoId,
        exercicioId: ex.id,
        nomeExercicio: ex.nome,
        chave: ex.chave,
        grupo: ex.grupo,
        ordemExercicio,
        ordem,
        ...v,
        feita: false,
        feitaEm: null,
        ...(ex.conjunto && { conjunto: ex.conjunto }),
      })
    })
  }
  return linhas
}

export interface TreinoCurto {
  minutos: MinutosPressa
  series: Record<Id, number>
}

export async function iniciarSessao(
  treino: Treino,
  exercicios: ExercicioPlano[],
  data: DataISO = hojeISO(),
  curto?: TreinoCurto,
): Promise<Sessao> {
  const id = novoId()
  const planejados = curto
    ? exercicios.flatMap((e) => {
        const series = curto.series[e.id] ?? e.series
        return series > 0 ? [{ ...e, series }] : []
      })
    : exercicios
  const academiaId = (await academiaParaTreinar())?.id
  const linhas = await montarSeriesDoPlano(id, planejados, data, !!curto, academiaId)
  const leves = (await obterPerfil())?.semanasLeves
  return db.transaction('rw', db.sessoes, db.series, async () => {
    if (await sessaoEmAndamento()) throw new Error('Já existe um treino em andamento.')
    const sessao: Sessao = {
      id,
      data,
      treinoId: treino.id,
      nomeTreino: treino.nome,
      tipo: 'completa',
      status: 'em_andamento',
      inicio: agora().toISOString(),
      fim: null,
      sensacao: null,
      notas: null,
      ...(academiaId && { academiaId }),
      ...(curto && {
        encurtada: {
          minutos: curto.minutos,
          seriesOriginais: exercicios.reduce(
            (n, e) => n + seriesDoPlano(e, !!semanaLeveEm(leves, e.chave, data)),
            0,
          ),
        },
      }),
    }
    await db.sessoes.add(sessao)
    await db.series.bulkAdd(linhas)
    return sessao
  })
}

export async function gravarTroca(troca: Omit<TrocaDeDia, 'em'>): Promise<void> {
  await db.transaction('rw', db.perfil, async () => {
    const perfil = await db.perfil.get('perfil')
    if (!perfil) return
    const nova = { ...troca, em: agora().toISOString() }
    await db.perfil.update('perfil', { trocasDeDia: unirTrocas(perfil.trocasDeDia, [nova]) })
  })
}

export async function trazerTrocaParaODia(treinoId: Id | null, data: DataISO): Promise<void> {
  if (!treinoId) return
  const trocas = (await db.perfil.get('perfil'))?.trocasDeDia
  const nova = anteciparTroca(trocas, treinoId, data, agora().toISOString())
  if (nova) await db.perfil.update('perfil', { trocasDeDia: unirTrocas(trocas, [nova]) })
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
  await db.transaction('rw', db.sessoes, db.perfil, async () => {
    await db.sessoes.add(sessao)
    await trazerTrocaParaODia(sessao.treinoId, data)
  })
  return sessao
}

export async function registrarSoCardio(data: DataISO, cardios: Cardio[]): Promise<Sessao> {
  const quando = (data === hojeISO() ? agora() : new Date(`${data}T12:00`)).toISOString()
  const sessao: Sessao = {
    id: novoId(),
    data,
    treinoId: null,
    nomeTreino: NOME_SO_CARDIO,
    tipo: 'checkin',
    status: 'concluida',
    inicio: quando,
    fim: quando,
    sensacao: null,
    notas: null,
    ...comCardios(cardios),
  }
  await db.sessoes.add(sessao)
  return sessao
}

export async function concluirSessao(id: Id, cardios: Cardio[] = []): Promise<void> {
  await db.transaction('rw', db.sessoes, db.series, db.perfil, async () => {
    const feitas = await db.series
      .where('sessaoId')
      .equals(id)
      .filter((s) => s.feita)
      .count()
    await db.sessoes.update(id, {
      fim: agora().toISOString(),
      status: 'concluida',
      ...comCardios(cardios),
      ...(feitas === 0 ? { tipo: 'checkin' as const } : {}),
    })
    const sessao = await db.sessoes.get(id)
    if (!sessao) return
    await trazerTrocaParaODia(sessao.treinoId, sessao.data)
    await baterMetas(sessao)
  })
}

async function baterMetas(sessao: Sessao): Promise<void> {
  const perfil = await db.perfil.get('perfil')
  const metasCarga = perfil?.metasCarga
  if (!metasCarga?.length) return
  const series = await db.series.where('sessaoId').equals(sessao.id).toArray()
  const ids = new Set(
    metasAtivas(metasCarga)
      .filter((m) => metaDaAcademia(perfil, m, sessao.academiaId))
      .filter((m) => series.some((s) => s.chave === m.chave && serieBateMeta(s, m)))
      .map((m) => m.id),
  )
  if (!ids.size) return
  const atualizadaEm = agora().toISOString()
  await db.perfil.update('perfil', {
    metasCarga: metasCarga.map((m) =>
      ids.has(m.id) ? { ...m, batidaEm: sessao.data, atualizadaEm } : m,
    ),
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

async function corpoDeHoje(s: Serie): Promise<number | null> {
  const sessao = await db.sessoes.get(s.sessaoId)
  const perfil = await obterPerfil()
  const { pctCorpo } = configDaChave(perfil, linhaDeCarga(perfil, s.chave, sessao?.academiaId))
  const config: ConfigUnidade = { unidade: 'corpo', kgPorPlaca: null, pctCorpo }
  return cargaDaSerie(0, config, sessao ? await pesoDaData(sessao.data) : null).corpoKg ?? null
}

export async function marcarSerie(id: Id, feita: boolean): Promise<void> {
  await db.transaction('rw', db.series, db.sessoes, db.perfil, db.pesagens, async () => {
    const antes = await db.series.get(id)
    const ajusteKg = antes ? valorNaUnidade(antes, 'corpo') : null
    const corpo =
      antes && feita && !antes.feita && ajusteKg !== null
        ? comAjuste(antes, await corpoDeHoje(antes), ajusteKg)
        : {}
    await db.series.update(id, { ...corpo, feita, feitaEm: feita ? agora().toISOString() : null })
    const serie = await db.series.get(id)
    if (serie) await copiarParaPendentes(serie)
  })
}

export async function copiarParaPendentes(marcada: Serie): Promise<void> {
  const daSessao = await db.series.where('sessaoId').equals(marcada.sessaoId).toArray()
  for (const { id, valores } of repetirUltima(marcada, daSessao)) {
    await db.series.update(id, valores)
  }
}

const AJUSTAVEIS = ['cargaKg', 'placas', 'ajusteKg', 'reps', 'segundos'] as const

export async function ajustarSerie(id: Id, parcial: Partial<Omit<Serie, 'id'>>): Promise<void> {
  await db.transaction('rw', db.series, async () => {
    const antes = await db.series.get(id)
    if (!antes) return
    const mudou = AJUSTAVEIS.some(
      (c) => c in parcial && (parcial[c] ?? null) !== (antes[c] ?? null),
    )
    await db.series.update(id, { ...parcial, ...(mudou && !antes.feita && { editada: true }) })
    const serie = await db.series.get(id)
    if (mudou && serie) await copiarParaPendentes(serie)
  })
}

export async function adicionarSerie(sessaoId: Id, base: Serie): Promise<Serie> {
  return db.transaction('rw', db.series, async () => {
    const doExercicio = (await db.series.where('sessaoId').equals(sessaoId).toArray())
      .filter((s) => s.ordemExercicio === base.ordemExercicio && s.chave === base.chave)
      .sort((a, b) => a.ordem - b.ordem)
    const nova: Serie = { ...serieSeguinte(doExercicio, base), sessaoId }
    await db.series.add(nova)
    return nova
  })
}

export function serieSeguinte(doExercicio: Serie[], base: Serie): Serie {
  const ultima = doExercicio[doExercicio.length - 1] ?? base
  return {
    ...base,
    id: novoId(),
    ordem: ultima.ordem + 1,
    cargaKg: ultima.cargaKg,
    placas: ultima.placas ?? null,
    reps: ultima.reps,
    corpoKg: ultima.corpoKg,
    ajusteKg: ultima.ajusteKg,
    segundos: ultima.segundos,
    quedas: undefined,
    editada: undefined,
    feita: false,
    feitaEm: null,
  }
}

export async function apagarSerie(id: Id): Promise<void> {
  await db.series.delete(id)
}

const PLANO_VAZIO = {
  series: 1,
  repsMin: null,
  repsMax: null,
  cargaInicialKg: null,
  incrementoKg: 0,
}

async function registroDoExercicio(nome: string, antes: Referencia) {
  const tempo = await chaveEhTempo(nome, antes)
  const rascunho = typeof antes !== 'string'
  if (!tempo && !rascunho) await ligarPesoDoCorpo([nome])
  const chave = normalizarNome(nome)
  let perfil = await obterPerfil()
  if (perfil && rascunho && !tempo && usaPesoDoCorpo(nome)) {
    const novas = await unidadesDoCorpo(perfil, [nome])
    perfil = { ...perfil, unidades: { ...perfil.unidades, ...novas } }
  }
  const sessao = await sessaoDe(antes)
  const linha = linhaDeCarga(perfil, chave, sessao?.academiaId)
  const config = configDaChave(perfil, linha)
  return {
    linha,
    config,
    tempo,
    formato: formatoDoRegistro(config.unidade, tempo),
    pesoKg: sessao ? await pesoDaData(sessao.data) : null,
    semanaLeve: !!sessao && !!semanaLeveEm(perfil?.semanasLeves, chave, sessao.data),
  }
}

export async function adicionarExercicioNaSessao(
  sessaoId: Id,
  nome: string,
  series = 3,
): Promise<Serie[]> {
  const novas = await seriesDoExercicio(sessaoId, nome, series)
  return db.transaction('rw', db.series, async () => {
    const existentes = await db.series.where('sessaoId').equals(sessaoId).toArray()
    const ordemExercicio = existentes.reduce((m, s) => Math.max(m, s.ordemExercicio + 1), 0)
    const linhas = novas.map((s) => ({ ...s, ordemExercicio }))
    await db.series.bulkAdd(linhas)
    return linhas
  })
}

export async function seriesDoExercicio(
  antes: Referencia,
  nome: string,
  series: number,
): Promise<Serie[]> {
  const { linha, config, tempo, formato, pesoKg, semanaLeve } = await registroDoExercicio(
    nome,
    antes,
  )
  const [sugerida] = prepararSeries(
    { ...PLANO_VAZIO, tipo: tempo ? 'tempo' : 'reps' },
    { ...(await contextoDaLinha(linha, config, formato, antes)), config, pesoKg, semanaLeve },
  )
  return Array.from({ length: series }, (_, i) => ({
    id: novoId(),
    sessaoId: idDe(antes)!,
    exercicioId: null,
    nomeExercicio: nome.trim(),
    chave: normalizarNome(nome),
    grupo: grupoAutomatico(nome),
    ordemExercicio: 0,
    ordem: i,
    ...sugerida,
    feita: false,
    feitaEm: null,
  }))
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

export function faixaDoTipo(tempo: boolean): Partial<ExercicioPlano> {
  return tempo
    ? { tipo: 'tempo', ...FAIXA_PADRAO, repsMin: null, repsMax: null, repsTexto: null }
    : { tipo: 'reps', segMin: null, segMax: null, repsMin: 8, repsMax: 12, repsTexto: null }
}

export interface TrocaFeita {
  series: Serie[]
  plano: ExercicioPlano | null
}

interface NovoExercicio {
  nome: string
  chave: string
  grupo: Grupo
  tempo: boolean
}

export async function trocarPendentes(
  pendentes: Serie[],
  { nome, chave, grupo, tempo }: NovoExercicio,
  valores: SeriePreparada[],
  naFicha = false,
): Promise<void> {
  for (const [i, s] of pendentes.entries()) {
    await db.series.update(s.id, {
      ...identidadeTrocada(s, { nome, chave, grupo }),
      exercicioId: naFicha ? s.exercicioId : null,
      ...SEM_FORMATO,
      leve: undefined,
      editada: undefined,
      ...valores[i],
      reps: tempo ? null : (valores[i].reps ?? s.reps),
    })
  }
}

function identidadeTrocada(s: Serie, novo: Pick<NovoExercicio, 'nome' | 'chave' | 'grupo'>) {
  const original = s.trocadoDe ?? s.chave
  return {
    nomeExercicio: novo.nome,
    chave: novo.chave,
    grupo: novo.grupo,
    trocadoDe: original === novo.chave ? null : original,
    exercicioId: null,
  }
}

export async function seriesTrocadas(
  antes: Referencia,
  doExercicio: Serie[],
  nome: string,
): Promise<Serie[]> {
  const nomeLimpo = nome.trim()
  const novo = {
    nome: nomeLimpo,
    chave: normalizarNome(nomeLimpo),
    grupo: noCatalogo(nomeLimpo)?.grupo ?? grupoAutomatico(nomeLimpo),
  }
  const { linha, config, tempo, formato, pesoKg, semanaLeve } = await registroDoExercicio(
    nomeLimpo,
    antes,
  )
  const valores = prepararSeries(
    { ...PLANO_VAZIO, tipo: tempo ? 'tempo' : 'reps' },
    {
      ...(await contextoDaLinha(linha, config, formato, antes)),
      reserva: undefined,
      config,
      pesoKg,
      semanaLeve,
      quantidade: doExercicio.length,
    },
  )
  return doExercicio.map((s, i) => {
    const trocada = { ...s, ...identidadeTrocada(s, novo) }
    if (s.feita && formatoDaSerie(s) === formato) return trocada
    return {
      ...trocada,
      ...SEM_FORMATO,
      leve: undefined,
      editada: undefined,
      ...valores[i],
      reps: tempo ? null : (valores[i].reps ?? s.reps),
    }
  })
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
  const { linha, config, tempo, formato, pesoKg, semanaLeve } = await registroDoExercicio(
    nomeLimpo,
    sessaoId,
  )
  const contexto = await contextoDaLinha(linha, config, formato, sessaoId)
  return db.transaction('rw', db.series, db.exercicios, async () => {
    const doExercicio = (await db.series.where('sessaoId').equals(sessaoId).toArray())
      .filter((s) => s.ordemExercicio === ordemExercicio)
      .sort((a, b) => a.ordem - b.ordem)
    const pendentes = doExercicio.filter((s) => !s.feita)
    const valores = prepararSeries(
      { ...PLANO_VAZIO, tipo: tempo ? 'tempo' : 'reps' },
      {
        ...contexto,
        reserva: undefined,
        config,
        pesoKg,
        semanaLeve,
        quantidade: pendentes.length,
      },
    )
    await trocarPendentes(pendentes, { nome: nomeLimpo, chave, grupo, tempo }, valores, naFicha)
    let plano: ExercicioPlano | null = null
    const exercicioId = doExercicio.find((s) => s.exercicioId)?.exercicioId
    if (naFicha && exercicioId) {
      plano = (await db.exercicios.get(exercicioId)) ?? null
      if (plano) {
        const faixa = (plano.tipo === 'tempo') === tempo ? {} : faixaDoTipo(tempo)
        await db.exercicios.update(plano.id, {
          nome: nomeLimpo,
          chave,
          grupo,
          ...faixa,
          ...(plano.recomecarCom && { recomecarCom: null }),
        })
      }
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

export async function ultimaVezDaChave(chave: string, sessaoId?: Id): Promise<Serie | null> {
  const ultimas = await ultimasSeriesDaLinha(await linhaDeHoje(chave, sessaoId), sessaoId)
  if (ultimas.some((s) => formatoDaSerie(s) !== 'carga')) return melhorSerie(ultimas)
  return [...ultimas].sort((a, b) => (b.cargaKg ?? 0) - (a.cargaKg ?? 0))[0] ?? null
}

export interface AcademiaTrocada {
  sessaoId: Id
  academiaId: Id | null | undefined
  atual: Id | null | undefined
  series: Serie[]
}

export async function refazerPendentes(
  perfil: Perfil,
  { id: sessaoId, data }: Sessao,
  academiaId: Id | null,
  muda: (chave: string) => boolean,
): Promise<{ pendentes: Serie[]; novos: [Id, Partial<Serie>][] }> {
  const series = await db.series.where('sessaoId').equals(sessaoId).toArray()
  const pendentes = series.filter((s) => !s.feita && !s.editada && muda(s.chave))
  const pesoKg = await pesoDaData(data)
  const blocos = new Map<string, Serie[]>()
  for (const s of pendentes) {
    const bloco = `${s.ordemExercicio}|${s.chave}`
    blocos.set(bloco, [...(blocos.get(bloco) ?? []), s])
  }
  const novos: [Id, Partial<Serie>][] = []
  for (const lista of blocos.values()) {
    const { chave, exercicioId } = lista[0]
    const linha = linhaDeCarga(perfil, chave, academiaId)
    const config = configDaChave(perfil, linha)
    const tempo = formatoDaSerie(lista[0]) === 'tempo'
    const formato = formatoDoRegistro(config.unidade, tempo)
    const daFicha = exercicioId ? await db.exercicios.get(exercicioId) : undefined
    const plano = daFicha
      ? planoNaLinha(perfil, daFicha, linha)
      : { ...PLANO_VAZIO, tipo: tempo ? ('tempo' as const) : ('reps' as const) }
    const valores = prepararSeries(plano, {
      ...(await contextoDaLinha(linha, config, formato, sessaoId)),
      config,
      pesoKg,
      semanaLeve: lista.some((s) => s.leve),
      quantidade: Math.max(...lista.map((s) => s.ordem)) + 1,
    })
    for (const s of lista) {
      const v = valores[s.ordem]
      novos.push([
        s.id,
        { ...SEM_FORMATO, quedas: s.quedas, ...v, reps: tempo ? null : (v.reps ?? s.reps) },
      ])
    }
  }
  return { pendentes, novos }
}

export async function trocarAcademiaDaSessao(
  sessaoId: Id,
  academiaId: Id,
): Promise<AcademiaTrocada | null> {
  const sessao = await db.sessoes.get(sessaoId)
  const perfil = await obterPerfil()
  if (!sessao || !perfil) return null
  const { pendentes, novos } = await refazerPendentes(perfil, sessao, academiaId, (chave) =>
    separa(perfil, chave),
  )
  await db.transaction('rw', db.sessoes, db.series, db.perfil, async () => {
    await db.sessoes.update(sessaoId, { academiaId })
    await db.perfil.update('perfil', { academiaAtual: academiaId })
    for (const [id, valores] of novos) await db.series.update(id, valores)
  })
  return {
    sessaoId,
    academiaId: sessao.academiaId,
    atual: academiaDoTreino(perfil, sessao.academiaId)?.id,
    series: pendentes,
  }
}

export async function desfazerAcademia(troca: AcademiaTrocada): Promise<void> {
  await db.transaction('rw', db.sessoes, db.series, db.perfil, async () => {
    await db.sessoes.update(troca.sessaoId, { academiaId: troca.academiaId ?? null })
    await db.perfil.update('perfil', { academiaAtual: troca.atual ?? null })
    for (const antes of troca.series) {
      const agora = await db.series.get(antes.id)
      if (agora && !agora.feita && !agora.editada) await db.series.put(antes)
    }
  })
}

export async function separarCarga(chave: string, separada: boolean): Promise<void> {
  const perfil = await obterPerfil()
  if (!perfil) return
  const cargaPorAcademia = { ...perfil.cargaPorAcademia, [chave]: separada }
  const novo = { ...perfil, cargaPorAcademia }
  const sessao = await sessaoEmAndamento()
  const linha = (p: Perfil) => linhaDeCarga(p, chave, sessao?.academiaId)
  const { novos } =
    sessao && linha(perfil) !== linha(novo)
      ? await refazerPendentes(novo, sessao, sessao.academiaId ?? null, (c) => c === chave)
      : { novos: [] }
  await db.transaction('rw', db.perfil, db.series, async () => {
    await db.perfil.update('perfil', { cargaPorAcademia })
    for (const [id, valores] of novos) await db.series.update(id, valores)
  })
}
