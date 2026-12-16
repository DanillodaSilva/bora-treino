import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { caminhoDoEsquecido } from '@/dominio/correcao'
import { hojeISO, somarDias } from '@/dominio/datas'
import CorrigirSessao from '@/pages/CorrigirSessao'

const ontem = somarDias(hojeISO(), -1)

async function montar() {
  await db.sessoes.put({
    id: 's1',
    data: ontem,
    treinoId: null,
    nomeTreino: 'Superior A',
    tipo: 'completa',
    status: 'concluida',
    inicio: `${ontem}T15:00:00.000Z`,
    fim: `${ontem}T16:00:00.000Z`,
    sensacao: null,
    notas: null,
  })
  await db.series.put({
    id: 'a',
    sessaoId: 's1',
    exercicioId: null,
    nomeExercicio: 'Supino reto com barra',
    chave: 'supino reto com barra',
    grupo: 'peito',
    ordemExercicio: 0,
    ordem: 0,
    cargaKg: 80,
    reps: 8,
    feita: true,
    feitaEm: `${ontem}T15:10:00.000Z`,
  })
}

function abrir(caminho = '/sessao/s1/editar') {
  render(
    <MemoryRouter initialEntries={[caminho]}>
      <Routes>
        <Route path="/sessao/:id/editar" element={<CorrigirSessao />} />
        <Route path="/sessao/:id/resumo" element={<p>resumo do treino</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

async function montarFicha() {
  await db.treinos.put({
    id: 't',
    fichaId: 'f',
    letra: 'A',
    nome: 'Superior A',
    dias: [],
    ordem: 0,
  })
  await db.exercicios.put({
    id: 'e',
    treinoId: 't',
    ordem: 0,
    nome: 'Supino reto com barra',
    chave: 'supino reto com barra',
    grupo: 'peito',
    series: 3,
    repsMin: 8,
    repsMax: 10,
    repsTexto: null,
    descansoSeg: 60,
    cargaInicialKg: 40,
    incrementoKg: 2.5,
    observacao: null,
  })
}

describe('tela de registrar treino esquecido', () => {
  beforeEach(async () => {
    await apagarTudo()
    await montar()
    await montarFicha()
  })

  it('marca todas e pergunta se o dia já tem treino', async () => {
    const user = userEvent.setup()
    abrir(caminhoDoEsquecido(ontem, 't'))
    await user.click(await screen.findByRole('button', { name: 'Marcar todas como feitas' }))
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(
      await screen.findByText('Já tem um treino neste dia. Registrar outro?'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Registrar outro' }))
    expect(await screen.findByText('resumo do treino')).toBeInTheDocument()
    expect(await db.sessoes.where('data').equals(ontem).count()).toBe(2)
    expect(await db.series.filter((s) => s.feita).count()).toBe(4)
  })

  it('não abre um dia com mais de 30 dias', async () => {
    abrir(caminhoDoEsquecido(somarDias(hojeISO(), -31), 't'))
    expect(await screen.findByText('Treino não encontrado')).toBeInTheDocument()
  })
})

describe('tela de corrigir treino', () => {
  beforeEach(async () => {
    await apagarTudo()
    await montar()
  })

  it('voltar e descartar não grava nada', async () => {
    const user = userEvent.setup()
    const antes = [await db.sessoes.toArray(), await db.series.toArray()]
    abrir()
    await user.click(await screen.findByRole('button', { name: 'Desmarcar série 1' }))
    await user.type(screen.getByLabelText('Notas'), 'joelho')
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(await screen.findByText('Descartar as mudanças?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(await screen.findByText('resumo do treino')).toBeInTheDocument()
    expect([await db.sessoes.toArray(), await db.series.toArray()]).toEqual(antes)
  })

  it('voltar sem mudar nada não pergunta', async () => {
    const user = userEvent.setup()
    abrir()
    await user.click(await screen.findByRole('button', { name: 'Voltar' }))
    expect(await screen.findByText('resumo do treino')).toBeInTheDocument()
  })

  it('avisa antes de salvar sem nenhuma série e vira presença', async () => {
    const user = userEvent.setup()
    abrir()
    await user.click(await screen.findByRole('button', { name: 'Desmarcar série 1' }))
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    await user.click(await screen.findByRole('button', { name: 'Salvar assim' }))
    await waitFor(async () => expect((await db.sessoes.get('s1'))?.tipo).toBe('checkin'))
  })
})
