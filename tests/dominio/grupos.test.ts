import { GRUPOS, NOMES_GRUPO, grupoAutomatico } from '@/dominio/grupos'
import { normalizarNome } from '@/dominio/formatos'
import type { Grupo } from '@/tipos'

describe('grupoAutomatico', () => {
  const casos: [string, Grupo][] = [
    ['Rosca martelo', 'biceps'],
    ['Rosca de punho', 'antebraco'],
    ['Leg press 45°', 'quadriceps'],
    ['Supino reto com barra', 'peito'],
    ['Crucifixo inverso', 'ombros'],
    ['Crucifixo', 'peito'],
    ['Remada curvada', 'costas'],
    ['Puxada frontal', 'costas'],
    ['Desenvolvimento com halteres', 'ombros'],
    ['Elevação lateral', 'ombros'],
    ['Tríceps corda', 'triceps'],
    ['Agachamento livre', 'quadriceps'],
    ['Mesa flexora', 'posterior'],
    ['Stiff', 'posterior'],
    ['Elevação pélvica', 'gluteos'],
    ['Panturrilha em pé', 'panturrilha'],
    ['Abdominal infra', 'abdomen'],
    ['Esteira', 'cardio'],
    ['Alongamento', 'outro'],
  ]
  it.each(casos)('classifica "%s" como %s', (nome, grupo) => {
    expect(grupoAutomatico(nome)).toBe(grupo)
  })
})

describe('NOMES_GRUPO e GRUPOS', () => {
  it('lista todos os grupos com nome', () => {
    expect(GRUPOS).toHaveLength(13)
    for (const g of GRUPOS) expect(NOMES_GRUPO[g]).toBeTruthy()
  })
})

describe('normalizarNome', () => {
  it('remove acentos, espaços extras e pontuação nas pontas', () => {
    expect(normalizarNome('  Supino Reto  com Barra.')).toBe('supino reto com barra')
  })
  it('remove acentos', () => {
    expect(normalizarNome('Elevação Lateral')).toBe('elevacao lateral')
  })
})
