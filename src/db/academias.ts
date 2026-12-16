import {
  academiaDeAgora,
  academiasVisiveis,
  erroDoNome,
  limparNomeDaAcademia,
  MAX_ACADEMIAS,
  principalDe,
} from '@/dominio/academias'
import { agora } from '@/dominio/datas'
import { normalizarNome } from '@/dominio/formatos'
import type { Academia, Id, Perfil } from '@/tipos'
import { db, novoId } from './banco'

export async function academiaParaTreinar(): Promise<Academia | null> {
  const perfil = await db.perfil.get('perfil')
  if (!perfil?.academias?.length) return null
  return academiaDeAgora(perfil, await db.sessoes.toArray())
}

export async function escolherAcademia(id: Id): Promise<void> {
  await db.perfil.update('perfil', { academiaAtual: id })
}

export type ResultadoAcademia = { academia: Academia } | { erro: string }

export async function adicionarAcademia(nome: string): Promise<ResultadoAcademia> {
  return db.transaction('rw', db.perfil, async () => {
    const perfil = await db.perfil.get('perfil')
    if (!perfil) return { erro: 'Não deu para salvar. Tente de novo.' }
    const academias = perfil.academias ?? []
    const visiveis = academiasVisiveis(perfil)
    const erro = erroDoNome(nome, visiveis)
    if (erro) return { erro }
    if (visiveis.length >= MAX_ACADEMIAS) return { erro: 'Você já tem 10 academias.' }
    const em = agora().toISOString()
    const limpo = limparNomeDaAcademia(nome)
    const escondida = academias.find(
      (a) => a.apagada && normalizarNome(a.nome) === normalizarNome(limpo),
    )
    const academia: Academia = {
      id: novoId(),
      principal: !principalDe(academias),
      criadaEm: em,
      ...escondida,
      nome: limpo,
      apagada: false,
      atualizadaEm: em,
    }
    await db.perfil.update('perfil', {
      academias: [...academias.filter((a) => a.id !== academia.id), academia],
      academiaAtual: academia.id,
    })
    return { academia }
  })
}

async function mudarAcademia(
  id: Id,
  mudar: (perfil: Perfil, academia: Academia) => string | Partial<Academia>,
): Promise<string | null> {
  return db.transaction('rw', db.perfil, db.sessoes, async () => {
    const perfil = await db.perfil.get('perfil')
    const academia = perfil?.academias?.find((a) => a.id === id)
    if (!perfil || !academia) return 'Não deu para salvar. Tente de novo.'
    const parcial = mudar(perfil, academia)
    if (typeof parcial === 'string') return parcial
    const atualizadaEm = agora().toISOString()
    const academias = perfil.academias!.map((a) =>
      a.id === id ? { ...a, ...parcial, atualizadaEm } : a,
    )
    const atual = academiaDeAgora({ ...perfil, academias }, await db.sessoes.toArray())
    await db.perfil.update('perfil', { academias, academiaAtual: atual?.id ?? null })
    return null
  })
}

export async function renomearAcademia(id: Id, nome: string): Promise<string | null> {
  return mudarAcademia(id, (perfil) => {
    const outras = academiasVisiveis(perfil).filter((a) => a.id !== id)
    return erroDoNome(nome, outras) ?? { nome: limparNomeDaAcademia(nome) }
  })
}

export async function esconderAcademia(id: Id, apagada = true): Promise<string | null> {
  return mudarAcademia(id, (perfil) =>
    apagada && academiasVisiveis(perfil).length < 2
      ? 'Você precisa ter pelo menos uma academia.'
      : { apagada },
  )
}
