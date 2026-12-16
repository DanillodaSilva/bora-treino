export type Id = string
export type DataISO = string
export type DiaSemana = 1 | 2 | 3 | 4 | 5 | 6 | 7

export type Grupo =
  | 'peito'
  | 'costas'
  | 'ombros'
  | 'biceps'
  | 'triceps'
  | 'antebraco'
  | 'quadriceps'
  | 'posterior'
  | 'gluteos'
  | 'panturrilha'
  | 'abdomen'
  | 'cardio'
  | 'outro'

export type Objetivo = 'hipertrofia' | 'forca' | 'emagrecimento' | 'condicionamento' | 'saude'
export type Experiencia = 'iniciante' | 'intermediario' | 'avancado'
export type OrigemFicha = 'modelo' | 'sintaxe' | 'livre' | 'manual' | 'exemplo' | 'pronta' | 'amigo'

export interface TrocaDeDia {
  de: DataISO
  para: DataISO | null
  treinoId: Id
  em: string
}

export interface Perfil {
  atualizadoEm?: string
  id: 'perfil'
  nome: string
  nascimento: DataISO | null
  alturaCm: number
  pesoMetaKg: number | null
  objetivo: Objetivo
  diasPorSemana: number
  experiencia: Experiencia
  nomeMascote: string
  criadoEm: string
  unidades?: Record<string, ConfigUnidade>
  compras?: string[]
  missoesDesde?: DataISO
  medalhasVistas?: string[]
  resumosVistos?: string[]
  saudeIgnorados?: string[]
  corpoIgnorados?: string[]
  visual?: ItensEquipados
  metaSeries?: MetaSeries | null
  trocasDeDia?: TrocaDeDia[]
  metasCarga?: MetaCarga[]
  semanasLeves?: SemanaLeve[]
  estagnacaoIgnorada?: Record<string, DataISO>
  academias?: Academia[]
  academiaAtual?: Id | null
  cargaPorAcademia?: Record<string, boolean>
  desafiosCumpridos?: string[]
  bonusJuntos?: BonusJuntos[]
}

export interface BonusJuntos {
  id: string
  data: DataISO
  moedas: 20
}

export interface Academia {
  id: Id
  nome: string
  principal: boolean
  criadaEm: string
  atualizadaEm: string
  apagada?: boolean
}

export type TipoMeta = 'carga' | 'placa' | 'corpo' | 'tempo'

export interface MetaCarga {
  id: Id
  chave: string
  nome: string
  tipo: TipoMeta
  alvo: number
  reps: number | null
  ate: DataISO | null
  inicio: number
  criadaEm: string
  batidaEm: DataISO | null
  atualizadaEm: string
  apagada?: boolean
  academiaId?: Id | null
}

export interface SemanaLeve {
  chave: string
  de: DataISO
  ate: DataISO
}

export interface MetaSeries {
  min: number
  max: number
}

export type Encaixe = 'cabeca' | 'rosto' | 'pescoco' | 'corpo' | 'costas' | 'mao' | 'cenario'

export type ItensEquipados = Partial<Record<Encaixe, string>>

export type Unidade = 'kg' | 'placa' | 'corpo'
export type TipoSerie = 'reps' | 'tempo'
export type MinutosPressa = 20 | 30 | 45

export interface ConfigUnidade {
  unidade: Unidade
  kgPorPlaca: number | null
  pctCorpo?: number | null
}

export interface Queda {
  cargaKg: number | null
  placas?: number | null
  ajusteKg?: number | null
  reps: number | null
}

export interface Ficha {
  atualizadoEm?: string
  id: Id
  nome: string
  inicio: DataISO
  ativa: boolean
  origem: OrigemFicha
  observacoes: string | null
  criadaEm: string
}

export interface Treino {
  atualizadoEm?: string
  id: Id
  fichaId: Id
  letra: string
  nome: string
  dias: DiaSemana[]
  ordem: number
}

export interface ExercicioPlano {
  atualizadoEm?: string
  id: Id
  treinoId: Id
  ordem: number
  nome: string
  chave: string
  grupo: Grupo
  series: number
  repsMin: number | null
  repsMax: number | null
  repsTexto: string | null
  descansoSeg: number | null
  cargaInicialKg: number | null
  incrementoKg: number
  observacao: string | null
  tipo?: TipoSerie
  segMin?: number | null
  segMax?: number | null
  conjunto?: string | null
  recomecarCom?: { valor: number; desde: DataISO; academiaId?: Id | null } | null
}

export type TipoCardio =
  'esteira' | 'corrida' | 'caminhada' | 'bike' | 'eliptico' | 'escada' | 'remo' | 'corda' | 'outro'

export interface Cardio {
  id: Id
  tipo: TipoCardio
  minutos: number
  distanciaKm: number | null
}

export type TipoSessao = 'completa' | 'checkin'
export type StatusSessao = 'em_andamento' | 'concluida'

export interface Sessao {
  atualizadoEm?: string
  id: Id
  data: DataISO
  treinoId: Id | null
  nomeTreino: string
  tipo: TipoSessao
  status: StatusSessao
  inicio: string | null
  fim: string | null
  sensacao: 1 | 2 | 3 | 4 | 5 | null
  notas: string | null
  cardioMin?: number | null
  cardios?: Cardio[]
  encurtada?: { minutos: MinutosPressa; seriesOriginais: number } | null
  academiaId?: Id | null
  corrigidaEm?: string
}

export interface Serie {
  atualizadoEm?: string
  id: Id
  sessaoId: Id
  exercicioId: Id | null
  nomeExercicio: string
  chave: string
  grupo: Grupo
  ordemExercicio: number
  ordem: number
  cargaKg: number | null
  placas?: number | null
  reps: number | null
  feita: boolean
  feitaEm: string | null
  origemId?: Id | null
  trocadoDe?: string | null
  corpoKg?: number | null
  ajusteKg?: number | null
  segundos?: number | null
  conjunto?: string | null
  quedas?: Queda[]
  leve?: boolean
  editada?: boolean
}

export type Pose = 'frente' | 'lado' | 'costas'

export interface Foto {
  id: Id
  conta: string | null
  data: DataISO
  pose: Pose
  largura: number
  altura: number
  criadaEm: string
}

export interface Pesagem {
  atualizadoEm?: string
  id: Id
  data: DataISO
  pesoKg: number
  cinturaCm: number | null
  nota: string | null
  origem?: 'manual' | 'health_connect'
  origemId?: string
}

export interface PassosDia {
  data: DataISO
  total: number
  lidoEm: string
}

export type Humor =
  | 'recorde'
  | 'comemorando'
  | 'dormindo'
  | 'voltou'
  | 'orgulhosa'
  | 'saudade'
  | 'descanso'
  | 'embalada'
  | 'feliz'

export interface EstadoMascote {
  xp: number
  estagio: number
  nomeEstagio: string
  xpNoEstagio: number
  xpParaProximo: number | null
  humor: Humor
  ultimoGanho: number
}
