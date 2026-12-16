import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Consulta } from '@/dominio/atualizacao'
import type { ModoRegistroRapido } from '@/dominio/registroRapido'
import { HORA_PADRAO } from '@/dominio/lembretes'
import type { SecoesDoRelatorio, TipoPeriodo } from '@/dominio/relatorio'
import type { PartesDaImagem } from '@/resumo/imagemTreino'
import type { DataISO, DiaSemana, Humor, Pose } from '@/tipos'

export interface AvisoDaTemporada {
  chave: string
  dia: DataISO
  fechado: boolean
}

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
  exibicoesHumor: Partial<Record<Humor, { dia: DataISO; em: number }>>
  marcarExibicaoHumor: (humor: Humor, vista: { dia: DataISO; em: number }) => void
  partesDoTreino: PartesDaImagem
  mudarPartesDoTreino: (mudanca: Partial<PartesDaImagem>) => void
  convitePendente: string | null
  fichaPendente: string | null
  saudeLigada: boolean
  saudeLidaEm: string | null
  missoesVistas: DataISO | null
  marcarMissoesVistas: (semana: DataISO) => void
  missoesAvisadas: string[]
  marcarMissoesAvisadas: (chaves: string[]) => void
  escudoAvisado: DataISO | null
  marcarEscudoAvisado: (semana: DataISO) => void
  avisoTemporada: AvisoDaTemporada | null
  marcarAvisoTemporada: (aviso: AvisoDaTemporada) => void
  consultaAtualizacao: Consulta | null
  atualizacaoAvisadaEm: DataISO | null
  retomarAtualizacao: boolean
  conviteAcademiaFechado: boolean
  relatorioTipo: TipoPeriodo
  relatorioSecoes: SecoesDoRelatorio
  avisoFotosVisto: boolean
  ultimaPose: Pose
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
      marcarExibicaoHumor: (humor, vista) =>
        set((s) => ({ exibicoesHumor: { ...s.exibicoesHumor, [humor]: vista } })),
      partesDoTreino: { duracao: true, series: true, volume: true, recordes: true },
      mudarPartesDoTreino: (mudanca) =>
        set((s) => ({ partesDoTreino: { ...s.partesDoTreino, ...mudanca } })),
      convitePendente: null,
      fichaPendente: null,
      saudeLigada: false,
      saudeLidaEm: null,
      missoesVistas: null,
      marcarMissoesVistas: (missoesVistas) => set({ missoesVistas }),
      missoesAvisadas: [],
      marcarMissoesAvisadas: (missoesAvisadas) => set({ missoesAvisadas }),
      escudoAvisado: null,
      marcarEscudoAvisado: (escudoAvisado) => set({ escudoAvisado }),
      avisoTemporada: null,
      marcarAvisoTemporada: (avisoTemporada) => set({ avisoTemporada }),
      consultaAtualizacao: null,
      atualizacaoAvisadaEm: null,
      retomarAtualizacao: false,
      conviteAcademiaFechado: false,
      relatorioTipo: 'semana',
      relatorioSecoes: { evolucao: true, musculos: true, faltas: true, peso: true },
      avisoFotosVisto: false,
      ultimaPose: 'frente',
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
        partesDoTreino: s.partesDoTreino,
        convitePendente: s.convitePendente,
        fichaPendente: s.fichaPendente,
        saudeLigada: s.saudeLigada,
        saudeLidaEm: s.saudeLidaEm,
        missoesVistas: s.missoesVistas,
        missoesAvisadas: s.missoesAvisadas,
        escudoAvisado: s.escudoAvisado,
        avisoTemporada: s.avisoTemporada,
        consultaAtualizacao: s.consultaAtualizacao,
        atualizacaoAvisadaEm: s.atualizacaoAvisadaEm,
        retomarAtualizacao: s.retomarAtualizacao,
        conviteAcademiaFechado: s.conviteAcademiaFechado,
        relatorioTipo: s.relatorioTipo,
        relatorioSecoes: s.relatorioSecoes,
        avisoFotosVisto: s.avisoFotosVisto,
        ultimaPose: s.ultimaPose,
      }),
    },
  ),
)
