import { normalizarNome } from '@/dominio/formatos'
import { grupoAutomatico } from '@/dominio/grupos'
import type {
  Academia,
  ExercicioPlano,
  Ficha,
  Perfil,
  Pesagem,
  Serie,
  Sessao,
  Treino,
} from '@/tipos'
import { diaSemana, somarDias } from '@/dominio/datas'
import { novoId } from './banco'

interface Base {
  ficha: Ficha
  treinos: Treino[]
  exercicios: ExercicioPlano[]
  academias: Academia[]
}

type Ajuste = (series: Serie[]) => Serie[]

const FALTAS = ['2027-02-11', '2027-02-26']
const MUDANCA = { de: '2027-02-23', para: '2027-02-24' }

const INICIAIS: Record<string, number> = {
  'supino reto com barra': 60,
  'supino inclinado com halteres': 22,
  'desenvolvimento com halteres': 18,
  'elevacao lateral': 8,
  'triceps na corda': 25,
  'puxada frontal': 55,
  'remada baixa': 50,
  'remada unilateral com halter': 24,
  'rosca direta com barra': 27.5,
  'rosca martelo': 12,
  'agachamento livre': 70,
  'leg press 45': 160,
  'mesa flexora': 35,
  'panturrilha em pe': 60,
}
const SOBE: Record<string, number> = {
  'supino reto com barra': 2.5,
  'puxada frontal': 2.5,
  'rosca direta com barra': 1.25,
  'agachamento livre': 2.5,
  'leg press 45': 5,
  'triceps na corda': 1.25,
}

const trocar =
  (de: string, para: string, cargaKg: number): Ajuste =>
  (series) =>
    series.map((s) =>
      s.chave === de
        ? {
            ...s,
            exercicioId: null,
            nomeExercicio: para,
            chave: normalizarNome(para),
            grupo: grupoAutomatico(para),
            trocadoDe: de,
            cargaKg,
          }
        : s,
    )

const soAte =
  (chave: string, quantas: number): Ajuste =>
  (series) =>
    series.map((s) => (s.chave === chave && s.ordem >= quantas ? { ...s, feita: false } : s))

const comQueda =
  (chave: string): Ajuste =>
  (series) => {
    const ultima = series.filter((s) => s.chave === chave).at(-1)
    return series.map((s) =>
      s === ultima ? { ...s, quedas: [{ cargaKg: (s.cargaKg ?? 0) - 10, reps: 6 }] } : s,
    )
  }

const NO_DIA: Record<string, { sessao?: Partial<Sessao>; series?: Ajuste[] }> = {
  '2027-02-02': {
    sessao: { sensacao: 4, notas: 'ombro incomodou no desenvolvimento' },
  },
  '2027-02-04': {
    sessao: { sensacao: 3 },
    series: [trocar('agachamento livre', 'Hack machine', 100)],
  },
  '2027-02-08': { sessao: { cardioMin: 20 } },
  '2027-02-15': {
    sessao: { sensacao: 5, notas: 'Melhor supino até hoje. Descansei 3 minutos entre as séries.' },
  },
  '2027-02-18': {
    sessao: { sensacao: 2, notas: 'Dormi mal, cortei a última série da panturrilha.' },
    series: [soAte('panturrilha em pe', 3)],
  },
  '2027-02-22': {
    sessao: { sensacao: 4, cardioMin: 15 },
    series: [comQueda('triceps na corda')],
  },
  '2027-02-24': {
    sessao: { sensacao: 3, notas: 'Puxada com pegada neutra, senti menos o cotovelo.' },
    series: [trocar('remada baixa', 'Remada curvada com barra', 45)],
  },
  '2027-02-25': { sessao: { sensacao: 2 }, series: [soAte('agachamento livre', 2)] },
}

export function demonstrarRelatorio({ ficha, treinos, exercicios, academias }: Base) {
  const [a, b, c] = treinos
  Object.assign(ficha, {
    nome: 'Superior e pernas',
    inicio: '2027-01-04',
    criadaEm: '2027-01-04T08:00:00',
  })
  a.dias = [1, 5]
  b.dias = [2]
  c.dias = [4]
  const extensora = exercicios.find((e) => e.chave === 'cadeira extensora')!
  const blocos: { sessao: Sessao; series: Serie[] }[] = []
  for (let dia = 0; dia < 56; dia++) {
    const planejada = somarDias('2027-01-04', dia)
    const treino = treinos.find((t) => t.dias.includes(diaSemana(planejada)))
    if (!treino || FALTAS.includes(planejada)) continue
    const data = planejada === MUDANCA.de ? MUDANCA.para : planejada
    const semana = Math.floor(dia / 7)
    const naSegunda = treino === c && semana % 2 === 1
    const minutos = 50 + ((dia * 7) % 15)
    const { sessao: extra, series: ajustes = [] } = NO_DIA[data] ?? {}
    const sessao: Sessao = {
      id: novoId(),
      data,
      treinoId: treino.id,
      nomeTreino: treino.nome,
      tipo: 'completa',
      status: 'concluida',
      inicio: `${data}T07:00:00`,
      fim: `${data}T${minutos < 60 ? `07:${minutos}` : `08:0${minutos - 60}`}:00`,
      sensacao: null,
      notas: null,
      academiaId: academias[naSegunda ? 1 : 0].id,
      ...extra,
    }
    const series = exercicios
      .filter((e) => e.treinoId === treino.id)
      .sort((x, y) => x.ordem - y.ordem)
      .flatMap((e) =>
        Array.from({ length: e.series }, (_, ordem): Serie => {
          const passos = Math.floor(semana / 2)
          const placas = e === extensora ? (naSegunda ? 10 : 7) + passos : null
          const carga = (INICIAIS[e.chave] ?? 20) + (SOBE[e.chave] ?? 0) * passos
          return {
            id: novoId(),
            sessaoId: sessao.id,
            exercicioId: e.id,
            nomeExercicio: e.nome,
            chave: e.chave,
            grupo: e.grupo,
            ordemExercicio: e.ordem,
            ordem,
            cargaKg: placas ? null : carga + (naSegunda && e.chave === 'leg press 45' ? 40 : 0),
            ...(placas && { placas }),
            reps: (e.repsMax ?? 10) - (ordem > 1 ? ordem - 1 : 0),
            feita: true,
            feitaEm: sessao.inicio,
          }
        }),
      )
    blocos.push({ sessao, series: ajustes.reduce((lista, f) => f(lista), series) })
  }

  const pesos = [80.2, 80.4, 80, 80.1, 79.8, 79.9, 79.6, 79.7, 79.5, 79.4]
  const pesagens = pesos.map((pesoKg, i): Pesagem => ({
    id: novoId(),
    data: somarDias('2027-02-01', i * 3),
    pesoKg,
    cinturaCm: null,
    nota: null,
  }))
  const perfil: Partial<Perfil> = {
    diasPorSemana: 4,
    criadoEm: '2027-01-04T08:00:00',
    academias,
    academiaAtual: academias[0].id,
    unidades: { 'cadeira extensora': { unidade: 'placa', kgPorPlaca: null } },
    trocasDeDia: [{ ...MUDANCA, treinoId: b.id, em: '2027-02-23T09:00:00.000Z' }],
  }
  return { ficha, treinos, exercicios, blocos, pesagens, perfil }
}
