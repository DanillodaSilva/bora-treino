import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { salvarFichaCompleta } from '@/db/repositorios'
import { hojeISO, somarDias } from '@/dominio/datas'
import { exercicioVazio, fichaDoRascunho, rascunhoVazio } from '@/importacao/tipos'
import Exercicio from '@/pages/Exercicio'
import Ficha from '@/pages/Ficha'
import Progresso from '@/pages/Progresso'
import ResumoSessao from '@/pages/ResumoSessao'
import type { Serie } from '@/tipos'

const HOJE = hojeISO()

async function treino(id: string, diasAtras: number, series: Partial<Serie>[]) {
  const data = somarDias(HOJE, -diasAtras)
  await db.sessoes.put({
    id,
    data,
    treinoId: null,
    nomeTreino: 'Treino A',
    tipo: 'completa',
    status: 'concluida',
    inicio: `${data}T10:00:00.000Z`,
    fim: `${data}T11:00:00.000Z`,
    sensacao: null,
    notas: null,
  })
  await db.series.bulkPut(
    series.map((s, i) => ({
      id: `${id}-${i}`,
      sessaoId: id,
      exercicioId: null,
      nomeExercicio: 'Barra fixa',
      chave: 'barra fixa',
      grupo: 'costas' as const,
      ordemExercicio: i,
      ordem: 0,
      cargaKg: null,
      reps: null,
      feita: true,
      feitaEm: null,
      ...s,
    })),
  )
}

const barra = (reps: number, ajusteKg = 0): Partial<Serie> => ({
  cargaKg: 82.5 + ajusteKg,
  corpoKg: 82.5,
  ajusteKg,
  reps,
})
const prancha = (segundos: number): Partial<Serie> => ({
  nomeExercicio: 'Prancha',
  chave: 'prancha',
  grupo: 'abdomen',
  segundos,
})

function abrir(caminho: string) {
  render(
    <MemoryRouter initialEntries={[caminho]}>
      <Routes>
        <Route path="/progresso" element={<Progresso />} />
        <Route path="/progresso/exercicio/:chave" element={<Exercicio />} />
        <Route path="/resumo/:id" element={<ResumoSessao />} />
        <Route path="/ficha" element={<Ficha />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(async () => {
  await apagarTudo()
  await db.perfil.put({
    id: 'perfil',
    nome: 'Dani',
    nascimento: null,
    alturaCm: 177,
    pesoMetaKg: null,
    objetivo: 'hipertrofia',
    diasPorSemana: 3,
    experiencia: 'intermediario',
    nomeMascote: 'Capi',
    criadoEm: '2026-11-01T10:00:00.000Z',
    unidades: { 'barra fixa': { unidade: 'corpo', kgPorPlaca: null, pctCorpo: 100 } },
  })
  await treino('t1', 7, [barra(8), prancha(60)])
  await treino('t2', 2, [barra(9), prancha(75)])
})

describe('telas nos formatos novos', () => {
  it('exercício de peso do corpo: gráfico de repetições com o lastro', async () => {
    await treino('t3', 1, [barra(5, 10)])
    abrir('/progresso/exercicio/barra%20fixa')
    const name = 'Repetições da melhor série por treino'
    await waitFor(() =>
      expect(
        within(screen.getByRole('table', { name })).getAllByRole('row').at(-1),
      ).toHaveTextContent(/Corpo \+10 kg5$/),
    )
    expect(screen.queryByText('1RM estimado')).toBeNull()
    expect(screen.getByText('Corpo × 9')).toBeInTheDocument()
  })

  it('exercício por tempo: gráfico de segundos, sem volume', async () => {
    abrir('/progresso/exercicio/prancha')
    const nome = 'Tempo da melhor série por treino'
    await waitFor(() => expect(screen.getByRole('table', { name: nome })).toHaveTextContent('1:15'))
    expect(screen.queryByText('Volume por treino')).toBeNull()
  })

  it('resumo do treino escreve o recorde no formato certo', async () => {
    abrir('/resumo/t2')
    expect(await screen.findByText('Corpo × 9')).toBeInTheDocument()
    expect(screen.getByText('1:15')).toBeInTheDocument()
    expect(screen.queryByText(/1RM est/)).toBeNull()
  })

  it('progresso mostra a última marca no lugar do 1RM', async () => {
    abrir('/progresso?aba=cargas')
    expect(await screen.findByText('Última: Corpo × 9')).toBeInTheDocument()
    expect(screen.getByText('Última: 1:15')).toBeInTheDocument()
  })

  it('ficha mostra o bi-set e a faixa em segundos', async () => {
    const r = rascunhoVazio(HOJE)
    r.treinos[0].exercicios = ['Supino reto', 'Prancha'].map((n) => ({
      ...exercicioVazio(n),
      conjunto: 'c',
    }))
    const { ficha, treinos, exercicios } = fichaDoRascunho(r, null, 'manual')
    exercicios.push({
      ...exercicios[0],
      id: 'barra',
      ordem: 2,
      nome: 'Barra fixa',
      chave: 'barra fixa',
      conjunto: null,
      cargaInicialKg: 5,
    })
    await salvarFichaCompleta(ficha, treinos, exercicios)
    abrir('/ficha')
    expect(await screen.findByText('Bi-set')).toBeInTheDocument()
    expect(screen.getByText(/3 × 30 a 45 s/)).toBeInTheDocument()
    expect(screen.getByText(/Corpo \+5 kg/)).toBeInTheDocument()
  })
})
