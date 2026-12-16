import { hojeISO } from '@/dominio/datas'
import { alvoDeTempo, formatoDaSerie, SEGUNDOS_MAX, SEGUNDOS_MIN } from '@/dominio/formatoSerie'
import { saldoDaLoja } from '@/dominio/loja'
import { ganhosPorDia } from '@/dominio/mascote'
import { seriesConvertidas, type EscolhaRegistro, type Mudanca } from '@/dominio/comoRegistrar'
import { comLinhas, partesDaLinha } from '@/dominio/linhaDeCarga'
import { volumeDaSerie } from '@/dominio/progressao'
import { formatoDoRegistro } from '@/dominio/unidades'
import { SEM_FORMATO, valoresDasSeries } from '@/dominio/valoresSerie'
import type { ExercicioPlano, Serie } from '@/tipos'
import { db, novoId } from './banco'
import { recompensasDoBanco } from './missoes'
import {
  definirUnidade,
  faixaDoTipo,
  pesoDaData,
  salvarPesagem,
  sessaoEmAndamento,
  ultimasSeriesDaLinha,
} from './repositorios'

export async function seriesFeitasDaChave(chave: string): Promise<Serie[]> {
  const series = await db.series.where('chave').equals(chave).toArray()
  return series
    .filter((s) => s.feita)
    .sort((a, b) => a.feitaEm?.localeCompare(b.feitaEm ?? '') ?? 0)
}

async function mudancasDaEscolha(chave: string, escolha: EscolhaRegistro): Promise<Mudanca[]> {
  const [feitas, pesagens] = await Promise.all([seriesFeitasDaChave(chave), db.pesagens.toArray()])
  const sessoes = await db.sessoes.bulkGet([...new Set(feitas.map((s) => s.sessaoId))])
  const datas = new Map(sessoes.flatMap((s) => (s ? [[s.id, s.data] as const] : [])))
  const hoje = hojeISO()
  const comHoje = escolha.pesoHojeKg
    ? [...pesagens.filter((p) => p.data !== hoje), { data: hoje, pesoKg: escolha.pesoHojeKg }]
    : pesagens
  return seriesConvertidas(feitas, datas, comHoje, escolha)
}

export interface DiferencaDasAntigas {
  volumeKg: number
  xp: number
  moedas: number
}

async function totais(series: Serie[]) {
  const [perfil, sessoes, missoes] = await Promise.all([
    db.perfil.get('perfil'),
    db.sessoes.toArray(),
    recompensasDoBanco(series),
  ])
  const diasPorSemana = perfil?.diasPorSemana ?? 3
  const xp = ganhosPorDia({
    sessoes,
    series: comLinhas(sessoes, series, perfil),
    diasPorSemana,
    missoes,
  })
  return {
    volumeKg: series.reduce((soma, s) => soma + (s.feita ? volumeDaSerie(s) : 0), 0),
    xp: xp.reduce((soma, g) => soma + g.total, 0),
    moedas: saldoDaLoja(sessoes, diasPorSemana, perfil?.compras, missoes),
  }
}

export async function diferencaDasAntigas(
  chave: string,
  escolha: EscolhaRegistro,
): Promise<DiferencaDasAntigas> {
  const mudancas = new Map(
    (await mudancasDaEscolha(chave, escolha)).map((m) => [m.id, m.valores] as const),
  )
  const series = await db.series.toArray()
  const antes = await totais(series)
  const depois = await totais(series.map((s) => ({ ...s, ...mudancas.get(s.id) })))
  return {
    volumeKg: Math.round(depois.volumeKg - antes.volumeKg),
    xp: depois.xp - antes.xp,
    moedas: depois.moedas - antes.moedas,
  }
}

function faixaEmSegundos(e: ExercicioPlano, repsEramSegundos: boolean): Partial<ExercicioPlano> {
  const faixa = faixaDoTipo(true)
  if (!repsEramSegundos || !e.repsMax) return faixa
  const limitar = (n: number) => Math.min(SEGUNDOS_MAX, Math.max(SEGUNDOS_MIN, n))
  return { ...faixa, segMin: limitar(e.repsMin ?? e.repsMax), segMax: limitar(e.repsMax) }
}

export async function salvarComoRegistrar(linha: string, escolha: EscolhaRegistro): Promise<void> {
  const { chave } = partesDaLinha(linha)
  const tabelas = [db.perfil, db.series, db.sessoes, db.pesagens, db.exercicios]
  await db.transaction('rw', tabelas, async () => {
    if (escolha.pesoHojeKg) {
      await salvarPesagem({
        id: novoId(),
        data: hojeISO(),
        pesoKg: escolha.pesoHojeKg,
        cinturaCm: null,
        nota: null,
      })
    }
    for (const { id, valores } of await mudancasDaEscolha(chave, escolha)) {
      await db.series.update(id, valores)
    }
    const planos = (await db.exercicios.toArray()).filter((e) => e.chave === chave)
    for (const e of planos) {
      if ((e.tipo === 'tempo') === escolha.tempo) continue
      await db.exercicios.update(
        e.id,
        escolha.tempo ? faixaEmSegundos(e, escolha.repsEramSegundos) : faixaDoTipo(false),
      )
    }
    const destino = escolha.config.unidade === 'corpo' ? chave : linha
    await definirUnidade(destino, escolha.config, escolha.antigas === 'lastro')
    await refazerPendentes(linha, escolha)
  })
}

async function refazerPendentes(linha: string, { tempo, config }: EscolhaRegistro): Promise<void> {
  const { chave } = partesDaLinha(linha)
  const sessao = await sessaoEmAndamento()
  if (!sessao) return
  const pendentes = (await db.series.where('sessaoId').equals(sessao.id).toArray())
    .filter((s) => s.chave === chave && !s.feita && (formatoDaSerie(s) === 'tempo') !== tempo)
    .sort((a, b) => a.ordem - b.ordem)
  if (!pendentes.length) return
  const exercicioId = pendentes.find((s) => s.exercicioId)?.exercicioId
  const plano = exercicioId ? await db.exercicios.get(exercicioId) : undefined
  const base = plano ?? {
    series: pendentes.length,
    repsMin: null,
    repsMax: null,
    cargaInicialKg: null,
    incrementoKg: 0,
  }
  const valores = valoresDasSeries(
    { ...base, tipo: tempo ? 'tempo' : 'reps', segMax: alvoDeTempo(plano) },
    await ultimasSeriesDaLinha(linha, sessao.id, formatoDoRegistro(config.unidade, tempo)),
    config,
    { quantidade: pendentes.length, pesoKg: await pesoDaData(sessao.data) },
  )
  for (const [i, s] of pendentes.entries()) {
    await db.series.update(s.id, { ...SEM_FORMATO, ...valores[i] })
  }
}
