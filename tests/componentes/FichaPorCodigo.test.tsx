import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Layout } from '@/app/Layout'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { prepararFicha } from '@/dominio/fichaCompartilhada'
import { hojeISO } from '@/dominio/datas'
import { montarFichaPronta } from '@/dominio/fichasProntas'
import { FICHAS_PRONTAS } from '@/fichas/prontas'
import { montarFicha } from '@/importacao/tipos'
import { simularFichas } from '@/nuvem/fichas'
import { FichasFalsas } from '@/nuvem/fichasFalsas'
import FichaPorCodigo from '@/pages/FichaPorCodigo'
import RevisaoImportacao from '@/pages/RevisaoImportacao'
import { useUi } from '@/store/ui'

let nuvem: FichasFalsas

function fichaDoAmigo() {
  const pronta = FICHAS_PRONTAS.find((f) => f.id === 'biset-3')!
  const { ficha, treinos, exercicios } = montarFicha(
    montarFichaPronta(pronta, [1, 3, 5], 'intermediario'),
    'pronta',
    hojeISO(),
  )
  const porTreino = Object.fromEntries(
    treinos.map((t) => [t.id, exercicios.filter((e) => e.treinoId === t.id)]),
  )
  return {
    ids: [...treinos, ...exercicios].map((x) => x.id),
    exercicios,
    dados: prepararFicha({ ficha, treinos, exercicios: porTreino }, 'Bi-set da Bia')!,
  }
}

function abrir(entrada = '/importar/codigo') {
  render(
    <MemoryRouter initialEntries={[entrada]}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<p>Tela Hoje</p>} />
        </Route>
        <Route path="/importar/codigo" element={<FichaPorCodigo />} />
        <Route path="/importar/revisao" element={<RevisaoImportacao />} />
      </Routes>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

describe('Receber ficha', () => {
  beforeEach(async () => {
    await apagarTudo()
    nuvem = new FichasFalsas()
    simularFichas(nuvem)
  })
  afterEach(() => {
    simularFichas(null)
    useUi.setState({ fichaPendente: null })
  })

  it('aceita o código com traço e minúsculas, revisa e salva com ids novos', async () => {
    const { dados, exercicios, ids } = fichaDoAmigo()
    nuvem.enviadas.set('ABCD2345', { ...dados, uid: 'de-fora', id: 'de-fora' })
    const u = abrir()
    await u.type(screen.getByRole('textbox', { name: 'Código da ficha' }), 'abcd-2345')
    await u.click(screen.getByRole('button', { name: 'Abrir ficha' }))
    expect(await screen.findByRole('heading', { name: 'Ficha recebida' })).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Salvar ficha' }))
    await screen.findByText('Tela Hoje')

    const [ficha] = await db.fichas.toArray()
    expect(ficha).toMatchObject({ nome: 'Bi-set da Bia', origem: 'amigo', ativa: true })
    const treinos = await db.treinos.orderBy('id').toArray()
    const salvos = (
      await Promise.all(
        treinos
          .sort((a, b) => a.ordem - b.ordem)
          .map((t) => db.exercicios.where('treinoId').equals(t.id).sortBy('ordem')),
      )
    ).flat()
    const essencial = (lista: typeof salvos) =>
      lista.map((e) => [e.nome, e.grupo, e.series, e.repsMin, e.repsMax, e.segMin, e.descansoSeg])
    expect(essencial(salvos)).toEqual(essencial(exercicios))
    const pares = (lista: typeof salvos) =>
      lista.map((e, i) => !!e.conjunto && e.conjunto === lista[i - 1]?.conjunto)
    expect(pares(salvos)).toEqual(pares(exercicios))
    for (const x of [...treinos, ...salvos]) expect(ids).not.toContain(x.id)
    expect(salvos.every((e) => e.cargaInicialKg === null)).toBe(true)
    expect(JSON.stringify([ficha, treinos, salvos])).not.toContain('de-fora')
  })

  it('código errado, vencido, ficha estragada e sem internet', async () => {
    nuvem.enviadas.set('ABCD2346', { v: 1, nome: 'x', treinos: 'lixo' })
    const u = abrir()
    const campo = screen.getByRole('textbox', { name: 'Código da ficha' })
    const tentar = async (codigo: string, mensagem: string) => {
      await u.clear(campo)
      await u.type(campo, codigo)
      await u.click(screen.getByRole('button', { name: 'Abrir ficha' }))
      await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(mensagem))
    }
    await tentar('abc', 'Confira o código. São 8 letras e números.')
    await tentar('ZZZZ9999', 'Esse código não vale mais. Peça um novo para quem mandou.')
    await tentar('ABCD2346', 'Não deu para ler essa ficha.')
    nuvem.offline = true
    await tentar('ZZZZ9999', 'Sem internet. Tente de novo quando conectar.')
  })

  it('o código que chegou por link espera e abre sozinho', async () => {
    nuvem.enviadas.set('ABCD2345', fichaDoAmigo().dados)
    useUi.setState({ fichaPendente: 'ABCD2345' })
    abrir('/')
    const titulo = await screen.findByRole('heading', { name: 'Ficha recebida' })
    expect(within(titulo.closest('header')!).getByText('Recebida de um amigo')).toBeInTheDocument()
    expect(useUi.getState().fichaPendente).toBeNull()
  })
})
