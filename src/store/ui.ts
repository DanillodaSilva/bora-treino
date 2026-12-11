import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ModoRegistroRapido } from '@/dominio/registroRapido'
import { HORA_PADRAO } from '@/dominio/lembretes'
import type { DataISO, DiaSemana, Humor } from '@/tipos'

export type Tema = 'sistema' | 'claro' | 'escuro'

interface EstadoUi {
  tema: Tema
  definirTema: (tema: Tema) => void
  tecladoAberto: boolean
  definirTeclado: (aberto: boolean) => void
  rapidoLigado: boolean
  rapidoModo: ModoRegistroRapido
  dicaVolumeVista: boolean
  definirRapidoLigado: (ligado: boolean) => void
  definirRapidoModo: (modo: ModoRegistroRapido) => void
  dispensarDicaVolume: () => void
  descansoBloqueio: boolean
  descansoPerguntadoEm: number | null
  definirDescansoBloqueio: (ligado: boolean) => void
  marcarDescansoPerguntado: () => void
  lembreteLigado: boolean
  lembreteHora: string
  lembreteDias: DiaSemana[] | null
  definirLembrete: (
    mudanca: Partial<Pick<EstadoUi, 'lembreteLigado' | 'lembreteHora' | 'lembreteDias'>>,
  ) => void
  exibicoesHumor: Partial<Record<Humor, DataISO>>
  marcarExibicaoHumor: (humor: Humor, data: DataISO) => void
}

export const useUi = create<EstadoUi>()(
  persist(
    (set) => ({
      tema: 'sistema',
      definirTema: (tema) => set({ tema }),
      tecladoAberto: false,
      definirTeclado: (tecladoAberto) => set({ tecladoAberto }),
      rapidoLigado: false,
      rapidoModo: 'andamento',
      dicaVolumeVista: false,
      definirRapidoLigado: (rapidoLigado) => set({ rapidoLigado }),
      definirRapidoModo: (rapidoModo) => set({ rapidoModo }),
      dispensarDicaVolume: () => set({ dicaVolumeVista: true }),
      descansoBloqueio: true,
      descansoPerguntadoEm: null,
      definirDescansoBloqueio: (descansoBloqueio) => set({ descansoBloqueio }),
      marcarDescansoPerguntado: () => set({ descansoPerguntadoEm: Date.now() }),
      lembreteLigado: false,
      lembreteHora: HORA_PADRAO,
      lembreteDias: null,
      definirLembrete: (mudanca) => set(mudanca),
      exibicoesHumor: {},
      marcarExibicaoHumor: (humor, data) =>
        set((s) => ({ exibicoesHumor: { ...s.exibicoesHumor, [humor]: data } })),
    }),
    {
      name: 'bora-ui',
      partialize: (s) => ({
        tema: s.tema,
        rapidoLigado: s.rapidoLigado,
        rapidoModo: s.rapidoModo,
        dicaVolumeVista: s.dicaVolumeVista,
        descansoBloqueio: s.descansoBloqueio,
        descansoPerguntadoEm: s.descansoPerguntadoEm,
        lembreteLigado: s.lembreteLigado,
        lembreteHora: s.lembreteHora,
        lembreteDias: s.lembreteDias,
        exibicoesHumor: s.exibicoesHumor,
      }),
    },
  ),
)
