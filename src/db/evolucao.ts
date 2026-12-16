import { agora, hojeISO, somarDias } from '@/dominio/datas'
import { noCatalogo } from '@/dominio/equivalentes'
import { DIAS_SEMANA_LEVE, type Faixa } from '@/dominio/estagnacao'
import { normalizarNome } from '@/dominio/formatos'
import { grupoAutomatico } from '@/dominio/grupos'
import { metaDaAcademia } from '@/dominio/linhaDeCarga'
import { MAX_METAS, metasAtivas } from '@/dominio/metas'
import type { DataISO, ExercicioPlano, Id, MetaCarga, Perfil } from '@/tipos'
import { db, novoId } from './banco'
import { chaveEhTempo, faixaDoTipo, fichaAtiva, ligarPesoDoCorpo } from './repositorios'

async function mudarPerfil(mudar: (perfil: Perfil) => Partial<Perfil> | null): Promise<boolean> {
  return db.transaction('rw', db.perfil, async () => {
    const perfil = await db.perfil.get('perfil')
    const parcial = perfil && mudar(perfil)
    if (!parcial) return false
    await db.perfil.update('perfil', parcial)
    return true
  })
}

export type DadosDaMeta = Pick<
  MetaCarga,
  'chave' | 'nome' | 'tipo' | 'alvo' | 'reps' | 'ate' | 'inicio' | 'academiaId'
>

export async function salvarMeta(dados: DadosDaMeta): Promise<'salva' | 'limite'> {
  const em = agora().toISOString()
  const salvou = await mudarPerfil((perfil) => {
    const { metasCarga = [] } = perfil
    const ativas = metasAtivas(metasCarga)
    const atual = ativas.find(
      (m) => m.chave === dados.chave && metaDaAcademia(perfil, m, dados.academiaId),
    )
    if (!atual && ativas.length >= MAX_METAS) return null
    const inicio = atual?.tipo === dados.tipo ? Math.min(atual.inicio, dados.inicio) : dados.inicio
    const meta: MetaCarga = {
      id: atual?.id ?? novoId(),
      criadaEm: atual?.criadaEm ?? em,
      batidaEm: null,
      ...dados,
      inicio,
      atualizadaEm: em,
    }
    return { metasCarga: [...metasCarga.filter((m) => m.id !== meta.id), meta] }
  })
  return salvou ? 'salva' : 'limite'
}

export async function marcarMetaApagada(id: string, apagada: boolean): Promise<void> {
  const atualizadaEm = agora().toISOString()
  await mudarPerfil(({ metasCarga = [] }) => ({
    metasCarga: metasCarga.map((m) => (m.id === id ? { ...m, apagada, atualizadaEm } : m)),
  }))
}

export async function ignorarEstagnacao(linha: string, desde: DataISO | null): Promise<void> {
  await mudarPerfil(({ estagnacaoIgnorada }) => {
    const ignorada = { ...estagnacaoIgnorada }
    if (desde) ignorada[linha] = desde
    else delete ignorada[linha]
    return { estagnacaoIgnorada: ignorada }
  })
}

export async function comecarSemanaLeve(chave: string): Promise<void> {
  const de = hojeISO()
  await mudarPerfil(({ semanasLeves = [] }) => ({
    semanasLeves: [
      ...semanasLeves.filter((s) => s.chave !== chave && s.ate >= de),
      { chave, de, ate: somarDias(de, DIAS_SEMANA_LEVE - 1) },
    ],
  }))
}

export async function encerrarSemanaLeve(chave: string): Promise<void> {
  await mudarPerfil(({ semanasLeves = [] }) => ({
    semanasLeves: semanasLeves.filter((s) => s.chave !== chave),
  }))
}

async function planosDaChave(chave: string): Promise<ExercicioPlano[]> {
  const ficha = await fichaAtiva()
  if (!ficha) return []
  const treinos = await db.treinos.where('fichaId').equals(ficha.id).primaryKeys()
  const planos = await db.exercicios.where('treinoId').anyOf(treinos).toArray()
  return planos.filter((e) => e.chave === chave)
}

async function treinouHoje(chave: string, hoje: DataISO): Promise<boolean> {
  const ids = await db.sessoes.where('data').equals(hoje).primaryKeys()
  const series = await db.series.where('sessaoId').anyOf(ids).toArray()
  return series.some((s) => s.chave === chave)
}

export async function mudarRepeticoes(
  plano: ExercicioPlano,
  { min, max }: Faixa,
  valor: number,
  academiaId: Id | null = null,
): Promise<ExercicioPlano[]> {
  const hoje = hojeISO()
  const desde = (await treinouHoje(plano.chave, hoje)) ? somarDias(hoje, 1) : hoje
  const iguais = (await planosDaChave(plano.chave)).filter(
    (e) => e.repsMin === plano.repsMin && e.repsMax === plano.repsMax,
  )
  await db.exercicios.bulkPut(
    iguais.map((e) => ({
      ...e,
      repsMin: min,
      repsMax: max,
      repsTexto: null,
      recomecarCom: { valor, desde, ...(academiaId && { academiaId }) },
    })),
  )
  return iguais
}

export async function trocarNaFicha(chave: string, nome: string): Promise<ExercicioPlano[]> {
  const nomeLimpo = nome.trim()
  const nova = normalizarNome(nomeLimpo)
  const antigos = await planosDaChave(chave)
  const tempo = await chaveEhTempo(nomeLimpo)
  if (!tempo) await ligarPesoDoCorpo([nomeLimpo])
  await db.exercicios.bulkPut(
    antigos.map((e) => ({
      ...e,
      nome: nomeLimpo,
      chave: nova,
      grupo: noCatalogo(nomeLimpo)?.grupo ?? grupoAutomatico(nomeLimpo),
      cargaInicialKg: null,
      recomecarCom: null,
      ...((e.tipo === 'tempo') === tempo ? {} : faixaDoTipo(tempo)),
    })),
  )
  return antigos
}

export async function desfazerNaFicha(antigos: ExercicioPlano[]): Promise<void> {
  await db.exercicios.bulkPut(antigos)
}
