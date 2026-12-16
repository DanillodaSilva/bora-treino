import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { liveQuery } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useState } from 'react'
import { db, type GuardaAmigos } from '@/db/banco'
import { recompensasDoBanco } from '@/db/missoes'
import { montarCartao, type CartaoPublico } from '@/dominio/amigos'
import { comLinhas } from '@/dominio/linhaDeCarga'
import { agora, hojeISO } from '@/dominio/datas'
import { calcularMascote } from '@/dominio/mascote'
import { mensagemAmigos, nuvemAmigos } from '@/nuvem/amigos'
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

export async function atualizarAmigos(): Promise<void> {
  const uid = uidAtual()
  const cartao = await nuvemAmigos().meuCartao()
  const lista = cartao ? await nuvemAmigos().lista(hojeISO()) : []
  await guardar(uid, (g) => ({
    chave: 'amigos',
    cartao,
    lista,
    em: agora().toISOString(),
    publicado: cartao ? (g?.publicado ?? null) : null,
  }))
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

export async function publicarCartao(): Promise<void> {
  const uid = uidAtual()
  const guardado = await db.amigos.get('amigos')
  if (!guardado?.cartao) return
  const cartao = await cartaoDoBanco()
  if (!cartao) return
  const texto = JSON.stringify(cartao)
  if (texto === guardado.publicado) return
  await nuvemAmigos().publicar(cartao)
  await guardar(uid, (g) => ({ ...(g ?? guardado), publicado: texto }))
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
      return guardado?.lista.filter((a) => a.situacao === 'recebido').length ?? 0
    }, []) ?? 0
  )
}

export function usePublicarCartao(): void {
  useEffect(() => {
    let espera: ReturnType<typeof setTimeout> | undefined
    const depois = () => {
      clearTimeout(espera)
      espera = setTimeout(() => void publicarCartao().catch(() => undefined), ESPERA_PUBLICAR_MS)
    }
    const assinatura = liveQuery(async () => {
      const guardado = await db.amigos.get('amigos')
      if (!guardado?.cartao) return null
      return Promise.all([db.sessoes.toArray(), db.perfil.get('perfil')])
    }).subscribe({ next: (v) => v && depois(), error: () => undefined })
    window.addEventListener('online', depois)
    const ouvinte = Capacitor.isNativePlatform()
      ? App.addListener('appStateChange', ({ isActive }) => {
          if (isActive) depois()
        })
      : null
    return () => {
      clearTimeout(espera)
      assinatura.unsubscribe()
      window.removeEventListener('online', depois)
      void ouvinte?.then((h) => h.remove())
    }
  }, [])
}
