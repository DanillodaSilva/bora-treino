import type { Humor } from '@/tipos'

export const FALAS: Record<Humor, string[]> = {
  recorde: [
    'Recorde! Eu vi, eu vi!',
    'Mais forte que ontem, literalmente',
    'Novo recorde! Que braço é esse?',
    'Isso merece uma foto do placar',
    'Recorde batido, Capi orgulhosa!',
  ],
  voltou: [
    'Que saudade! Bora retomar?',
    'Você voltou! Eu sabia',
    'Senti sua falta! Que bom te ver',
    'Voltou com tudo, hein?',
    'Recomeçar também é treino',
  ],
  embalada: [
    'Tá embalado, hein? Não para',
    '3 semanas seguidas, que fase',
    'Essa constância tá linda',
    'Ninguém segura a gente agora',
    'Mais uma semana pra coleção?',
  ],
  feliz: [
    'Bora pro treino de hoje?',
    'Hoje tem! Tô pronta quando você estiver',
    'Cada série conta, viu?',
    'Bora deixar esses braços mais fortes',
    'Tô aqui de olho na sua evolução',
  ],
  orgulhosa: [
    'Treino pago! Tô sentindo os músculos',
    'Olha só a gente ficando forte',
    'Missão cumprida por hoje',
    'Isso que é constância!',
    'Agora é descansar e crescer',
  ],
  descanso: [
    'Descanso também é treino',
    'Hoje é dia de recuperar as energias',
    'Bebe água e dorme bem, combinado?',
    'Músculo cresce no descanso',
    'Amanhã a gente volta com tudo',
  ],
  saudade: [
    'Bora voltar? Tô ficando molenga…',
    'Faz tempo, hein? Bora um treininho?',
    'Senti falta das nossas séries',
    'Um treino curto já vale muito',
    'Bora tirar a poeira dos halteres?',
  ],
  dormindo: [
    'Zzz… sonhando com supino',
    'Zzz… mais uma série…',
    'Zzz… recuperando os músculos',
    'Zzz… amanhã tem treino…',
    'Zzz… que agachamento lindo…',
  ],
  comemorando: [
    'Recorde! Olha esse braço!',
    'Isso! Treino concluído!',
    'Tô ficando cada vez mais forte',
    'Que treino, hein!',
    'Bora comemorar com proteína!',
  ],
}

export const FALA_CARINHO = 'Valeu! 💪'
export const FALA_VOLTOU = 'Você voltou!'

export function falaAleatoria(humor: Humor, anterior?: string): string {
  const opcoes = FALAS[humor].filter((f) => f !== anterior)
  return opcoes[Math.floor(Math.random() * opcoes.length)]
}
