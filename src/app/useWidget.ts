import { App } from '@capacitor/app'
import { liveQuery } from 'dexie'
import { useEffect } from 'react'
import { recompensasDoBanco } from '@/db/missoes'
import { db } from '@/db/banco'
import { fichaAtiva, treinosDaFicha } from '@/db/repositorios'
import { agora, hojeISO } from '@/dominio/datas'
import { comLinhas } from '@/dominio/linhaDeCarga'
import { visualValido } from '@/dominio/loja'
import { calcularMascote } from '@/dominio/mascote'
import { montarDadosWidget } from '@/dominio/widget'
import { notificacoesNativas } from '@/nativo/notificacoes'
import { widgetNativo } from '@/nativo/widget'
import { useConta } from '@/nuvem/conta'
import { capiEmPng } from './capiPng'

export const ESPERA_WIDGET_MS = 800

async function contaComDados(): Promise<boolean> {
  const uid = useConta.getState().usuario?.uid
  if (!uid) return false
  return (await db.sync.get('estado'))?.uid === uid
}

export async function publicarWidget(): Promise<void> {
  if (!notificacoesNativas()) return
  if (!(await contaComDados())) {
    await widgetNativo().limpar()
    return
  }
  const instante = agora()
  const [ficha, sessoes, series, perfil] = await Promise.all([
    fichaAtiva(),
    db.sessoes.toArray(),
    db.series.toArray(),
    db.perfil.get('perfil'),
  ])
  const treinos = ficha ? await treinosDaFicha(ficha.id) : []
  const diasPorSemana = perfil?.diasPorSemana ?? 3
  const missoes = await recompensasDoBanco()
  const mascote = calcularMascote({
    sessoes,
    series: comLinhas(sessoes, series, perfil),
    diasPorSemana,
    treinos,
    trocas: perfil?.trocasDeDia,
    agora: instante,
    missoes,
  })
  const capiPng = await capiEmPng({
    estagio: mascote.estagio,
    humor: mascote.humor,
    nome: perfil?.nomeMascote,
    itens: visualValido(perfil?.visual, perfil?.compras),
  }).catch(() => '')
  const dados = montarDadosWidget({
    treinos,
    trocas: perfil?.trocasDeDia,
    sessoes,
    diasPorSemana,
    hoje: hojeISO(instante),
    capiPng,
  })
  await widgetNativo().publicar({ dados: JSON.stringify(dados) })
}

export function useWidget(): void {
  useEffect(() => {
    if (!notificacoesNativas()) return
    let espera: ReturnType<typeof setTimeout> | undefined
    const publicarDepois = () => {
      clearTimeout(espera)
      espera = setTimeout(() => void publicarWidget().catch(() => undefined), ESPERA_WIDGET_MS)
    }
    const assinatura = liveQuery(() =>
      Promise.all([
        db.sessoes.toCollection().primaryKeys(),
        db.sessoes.where('status').equals('em_andamento').count(),
        db.treinos.toArray(),
        db.fichas.toArray(),
        db.perfil.get('perfil'),
        db.sync.get('estado'),
      ]),
    ).subscribe({ next: publicarDepois, error: () => undefined })
    const desligarConta = useConta.subscribe((c, antes) => {
      if (c.usuario?.uid !== antes.usuario?.uid) publicarDepois()
    })
    const ouvinte = App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) publicarDepois()
    })
    return () => {
      clearTimeout(espera)
      assinatura.unsubscribe()
      desligarConta()
      void ouvinte.then((h) => h.remove())
    }
  }, [])
}
