import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo, exportarBackup, importarBackup } from '@/db/backup'
import { db, novoId } from '@/db/banco'
import { useHistorico } from '@/db/consultas'
import { empacotar } from '@/db/pacotes'
import {
  apagarSerie,
  atualizarSerie,
  concluirSessao,
  desfazerSessao,
  iniciarSessao,
  marcarSerie,
  pularExercicio,
  salvarFichaCompleta,
  seriesDaSessao,
} from '@/db/repositorios'
import type { ExercicioPlano, Ficha, Treino } from '@/tipos'

async function criarFicha() {
  const ficha: Ficha = {
    id: novoId(),
    nome: 'Ficha',
    inicio: '2026-01-01',
    ativa: true,
    origem: 'manual',
    observacoes: null,
    criadaEm: '2026-01-01T10:00:00.000Z',
  }
  const treino: Treino = {
    id: novoId(),
    fichaId: ficha.id,
    letra: 'A',
    nome: 'Treino A',
    dias: [1],
    ordem: 0,
  }
  const exercicios: ExercicioPlano[] = ['Supino reto', 'Remada baixa'].map((nome, ordem) => ({
    id: novoId(),
    treinoId: treino.id,
    ordem,
    nome,
    chave: nome.toLowerCase(),
    grupo: ordem ? 'costas' : 'peito',
    series: 3,
    repsMin: 8,
    repsMax: 12,
    repsTexto: null,
    descansoSeg: 90,
    cargaInicialKg: 20,
    incrementoKg: 2.5,
    observacao: null,
  }))
  await salvarFichaCompleta(ficha, [treino], exercicios)
  return { treino, exercicios }
}

async function sessaoConcluida(data: string) {
  const { treino, exercicios } = await criarFicha()
  const sessao = await iniciarSessao(treino, exercicios, data)
  for (const s of await seriesDaSessao(sessao.id)) await marcarSerie(s.id, true)
  await concluirSessao(sessao.id)
  await empacotar([sessao.id])
  return sessao
}

const temPacote = async (id: string) => !!(await db.pacotes.get(id))

beforeEach(async () => {
  await apagarTudo()
})

describe('pacotes do histórico', () => {
  it('empacota só sessões completas e concluídas', async () => {
    const feita = await sessaoConcluida('2026-02-03')
    expect(await temPacote(feita.id)).toBe(true)

    const { treino, exercicios } = await criarFicha()
    const aberta = await iniciarSessao(treino, exercicios, '2026-02-05')
    await empacotar([aberta.id])
    expect(await temPacote(aberta.id)).toBe(false)
  })

  it('apaga o pacote quando qualquer série da sessão muda', async () => {
    const a = await sessaoConcluida('2026-02-02')
    const [primeira, segunda] = await seriesDaSessao(a.id)
    await atualizarSerie(primeira.id, { cargaKg: 30 })
    expect(await temPacote(a.id)).toBe(false)

    await empacotar([a.id])
    await apagarSerie(segunda.id)
    expect(await temPacote(a.id)).toBe(false)

    await empacotar([a.id])
    await marcarSerie(primeira.id, false)
    await pularExercicio(a.id, 0)
    expect(await temPacote(a.id)).toBe(false)
  })

  it('apaga só o pacote da sessão alterada', async () => {
    const a = await sessaoConcluida('2026-02-02')
    const b = await sessaoConcluida('2026-02-04')
    const [s] = await seriesDaSessao(a.id)
    await marcarSerie(s.id, false)
    expect(await temPacote(a.id)).toBe(false)
    expect(await temPacote(b.id)).toBe(true)
  })

  it('desfazer a sessão e apagar tudo limpam os pacotes', async () => {
    const a = await sessaoConcluida('2026-02-02')
    const b = await sessaoConcluida('2026-02-04')
    await desfazerSessao(a.id)
    expect(await temPacote(a.id)).toBe(false)
    expect(await temPacote(b.id)).toBe(true)
    await apagarTudo()
    expect(await db.pacotes.count()).toBe(0)
  })

  it('importar backup troca os pacotes antigos', async () => {
    const a = await sessaoConcluida('2026-02-02')
    const dados = await exportarBackup()
    expect(dados).not.toHaveProperty('pacotes')
    await importarBackup(dados)
    expect(await temPacote(a.id)).toBe(false)
  })

  it('useHistorico devolve o mesmo que as séries cruas e empacota o que falta', async () => {
    const a = await sessaoConcluida('2026-02-02')
    const b = await sessaoConcluida('2026-02-04')
    const [s] = await seriesDaSessao(b.id)
    await atualizarSerie(s.id, { reps: 5 })
    expect(await temPacote(b.id)).toBe(false)

    const ids = [a.id, b.id].sort()
    const cruas = await db.series.where('sessaoId').anyOf(ids).toArray()
    const { result } = renderHook(() => useHistorico())
    await waitFor(() => expect(result.current?.series).toHaveLength(cruas.length))
    expect(result.current?.series).toEqual(cruas)
    await waitFor(async () => expect(await temPacote(b.id)).toBe(true))
  })
})
