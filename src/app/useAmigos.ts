import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { liveQuery } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useState } from 'react'
import { db, type GuardaAmigos } from '@/db/banco'
import { conferirJuntos } from '@/db/juntos'
import { recompensasDoBanco } from '@/db/missoes'
import { montarCartao, type CartaoPublico } from '@/dominio/amigos'
import { comLinhas } from '@/dominio/linhaDeCarga'
import { agora, hojeISO } from '@/dominio/datas'
import { type Juntos, faseDoCombinado, pedidosDeJuntos } from '@/dominio/juntos'
import { calcularMascote } from '@/dominio/mascote'
import { ErroAmigos, mensagemAmigos, nuvemAmigos } from '@/nuvem/amigos'
import { useConta } from '@/nuvem/conta'
import { sincronizarAgora } from '@/nuvem/motor'

const ESPERA_PUBLICAR_MS = 1500

const uidAtual = () => useConta.getState().usuario?.uid ?? null

async function guardar(uid: string | null, mudar: (g: GuardaAmigos | undefined) => GuardaAmigos) {
  if (!uid || uidAtual() !== uid) return
  await db.transaction('rw', db.amigos, async () => {
    await db.amigos.put(mudar(await db.amigos.get('amigos')))
  })
}

type Busca = Juntos | 'sem_juntos' | 'como_estava'

async function buscarJuntos(): Promise<Busca> {
  const hoje = hojeISO()
  if ((await db.amigos.get('amigos'))?.semJuntosEm === hoje) return 'como_estava'
  try {
    return await nuvemAmigos().juntos(hoje)
  } catch (e) {
    return e instanceof ErroAmigos && e.codigo === 'sem_juntos' ? 'sem_juntos' : 'como_estava'
  }
}

export async function atualizarAmigos(): Promise<void> {
  const uid = uidAtual()
  const cartao = await nuvemAmigos().meuCartao()
  const [lista, busca] = cartao
    ? await Promise.all([nuvemAmigos().lista(hojeISO()), buscarJuntos()])
    : [[], null]
  let antes: Juntos | null | undefined
  let depois: Juntos | null | undefined
  await guardar(uid, (g) => {
    antes = g?.juntos
    depois = busca === 'como_estava' ? antes : busca === 'sem_juntos' ? null : busca
    return {
      ...g,
      chave: 'amigos',
      cartao,
      lista,
      em: agora().toISOString(),
      publicado: cartao ? (g?.publicado ?? null) : null,
      juntos: depois,
      semJuntosEm:
        busca === 'sem_juntos' ? hojeISO() : busca === 'como_estava' ? g?.semJuntosEm : null,
    }
  })
  const ficaram = new Set(depois?.desafios.map((d) => d.id))
  await conferirJuntos(antes?.desafios.filter((d) => !ficaram.has(d.id)))
}

async function cartaoDoBanco(): Promise<CartaoPublico | null> {
  const perfil = await db.perfil.get('perfil')
  if (!perfil) return null
  const [sessoes, series, missoes] = await Promise.all([
    db.sessoes.toArray(),
    db.series.toArray(),
    recompensasDoBanco(),
  ])
  const base = { sessoes, diasPorSemana: perfil.diasPorSemana }
  const { estagio } = calcularMascote({
    ...base,
    series: comLinhas(sessoes, series, perfil),
    treinos: [],
    agora: agora(),
    missoes,
  })
  return montarCartao({
    ...base,
    capi: perfil.nomeMascote,
    estagio,
    visual: perfil.visual,
    compras: perfil.compras,
    hoje: hojeISO(),
  })
}

export async function publicarCartao(): Promise<boolean> {
  const uid = uidAtual()
  const guardado = await db.amigos.get('amigos')
  if (!guardado?.cartao) return false
  const cartao = await cartaoDoBanco()
  if (!cartao) return false
  const texto = JSON.stringify(cartao)
  if (texto === guardado.publicado) return false
  await nuvemAmigos().publicar(cartao)
  await guardar(uid, (g) => ({ ...(g ?? guardado), publicado: texto }))
  return true
}

async function esperaOsDois(): Promise<boolean> {
  const hoje = hojeISO()
  const juntos = (await db.amigos.get('amigos'))?.juntos
  return !!juntos?.combinados.some(
    (c) => c.aceito && c.data <= hoje && faseDoCombinado(c, hoje) !== 'feito',
  )
}

async function aoTreinar(): Promise<void> {
  await conferirJuntos()
  if ((await publicarCartao()) && (await esperaOsDois())) await atualizarAmigos()
}

async function aoAbrir(): Promise<void> {
  await conferirJuntos()
  if (!uidAtual() || !(await db.amigos.get('amigos'))?.cartao) return
  await publicarCartao().catch(() => undefined)
  await atualizarAmigos()
}

export async function entrarEmAmigos(apelido: string, mostraHoje: boolean): Promise<void> {
  await sincronizarAgora()
  await nuvemAmigos().entrar(apelido, mostraHoje)
  await atualizarAmigos()
  await publicarCartao().catch(() => undefined)
}

export function useAmigos() {
  const guardado = useLiveQuery(async () => (await db.amigos.get('amigos')) ?? null, [])
  const [erro, setErro] = useState<string | null>(null)
  const atualizar = useCallback(async () => {
    try {
      await atualizarAmigos()
      setErro(null)
    } catch (e) {
      setErro(mensagemAmigos(e))
    }
  }, [])
  useEffect(() => {
    const inicio = setTimeout(() => void atualizar(), 0)
    const aoVoltar = () => void (document.visibilityState === 'visible' && atualizar())
    document.addEventListener('visibilitychange', aoVoltar)
    window.addEventListener('online', aoVoltar)
    return () => {
      clearTimeout(inicio)
      document.removeEventListener('visibilitychange', aoVoltar)
      window.removeEventListener('online', aoVoltar)
    }
  }, [atualizar])
  return { guardado, erro, atualizar }
}

export function usePedidosRecebidos(): number {
  return (
    useLiveQuery(async () => {
      const guardado = await db.amigos.get('amigos')
      const amizades = guardado?.lista.filter((a) => a.situacao === 'recebido').length ?? 0
      return amizades + pedidosDeJuntos(guardado?.juntos)
    }, []) ?? 0
  )
}

export function usePublicarCartao(): void {
  const uid = useConta((s) => s.usuario?.uid)
  useEffect(() => {
    let espera: ReturnType<typeof setTimeout> | undefined
    const depois = () => {
      clearTimeout(espera)
      espera = setTimeout(() => void aoTreinar().catch(() => undefined), ESPERA_PUBLICAR_MS)
    }
    const abrir = () => void aoAbrir().catch(() => undefined)
    const primeira = setTimeout(abrir, ESPERA_PUBLICAR_MS)
    const assinatura = liveQuery(async () => {
      const guardado = await db.amigos.get('amigos')
      if (!guardado?.cartao) return null
      return Promise.all([db.sessoes.toArray(), db.perfil.get('perfil')])
    }).subscribe({ next: (v) => v && depois(), error: () => undefined })
    window.addEventListener('online', abrir)
    const ouvinte = Capacitor.isNativePlatform()
      ? App.addListener('appStateChange', ({ isActive }) => {
          if (isActive) abrir()
        })
      : null
    return () => {
      clearTimeout(espera)
      clearTimeout(primeira)
      assinatura.unsubscribe()
      window.removeEventListener('online', abrir)
      void ouvinte?.then((h) => h.remove())
    }
  }, [uid])
}
