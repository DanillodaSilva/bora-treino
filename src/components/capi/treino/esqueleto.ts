export type Ponto = readonly [number, number]

export type Membro =
  | { alvo: Ponto; dobra: 1 | -1 }
  | { noTronco: Ponto; dobra: 1 | -1 }
  | { angulos: readonly [number, number] }

export interface PoseLado {
  quadril: Ponto | { tornozelo: Ponto } | { ombro: Ponto }
  tronco: number
  cabeca: number
  braco: Membro
  perna: Membro
  pe: number
}

export interface PoseFrente {
  corpo: number
  mao: Ponto
}

export interface Giro {
  x: number
  y: number
  graus: number
  comprido?: number
}

export type Resolvida = Record<string, Giro>

export const CHAO = 214
export const TORNOZELO = CHAO - 11
export const OMBRO: Ponto = [0, -52]
export const PESCOCO: Ponto = [3, -63]
export const COXA = 31
export const CANELA = 31
export const BRACO = 29
export const ANTEBRACO = 29
export const OMBRO_FRENTE: Ponto = [31, 136]
export const CABO = 100

const RAD = Math.PI / 180

const entre = (a: number, b: number, t: number) => a + (b - a) * t
const ponto = (a: Ponto, b: Ponto, t: number): Ponto => [entre(a[0], b[0], t), entre(a[1], b[1], t)]

function interpolar(a: Membro, b: Membro, t: number): Membro {
  if ('alvo' in a && 'alvo' in b) return { alvo: ponto(a.alvo, b.alvo, t), dobra: a.dobra }
  if ('noTronco' in a && 'noTronco' in b)
    return { noTronco: ponto(a.noTronco, b.noTronco, t), dobra: a.dobra }
  if ('angulos' in a && 'angulos' in b) return { angulos: ponto(a.angulos, b.angulos, t) }
  return t < 1 ? a : b
}

export function girar([x, y]: Ponto, graus: number): Ponto {
  const r = graus * RAD
  return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]
}

const somar = (a: Ponto, b: Ponto): Ponto => [a[0] + b[0], a[1] + b[1]]
const giroDe = (de: Ponto, ate: Ponto) => Math.atan2(de[0] - ate[0], ate[1] - de[1]) / RAD

interface MembroResolvido {
  raiz: Giro
  ponta: Giro
  fim: Ponto
}

function resolverMembro(
  junta: Ponto,
  membro: Membro,
  medidas: readonly [number, number],
  noMundo: (p: Ponto) => Ponto,
): MembroResolvido {
  const [a, b] = medidas
  if ('angulos' in membro) {
    const [g1, g2] = membro.angulos
    const meio = somar(junta, girar([0, a], -g1))
    return {
      raiz: { x: junta[0], y: junta[1], graus: -g1 },
      ponta: { x: meio[0], y: meio[1], graus: -g2 },
      fim: somar(meio, girar([0, b], -g2)),
    }
  }
  const alvo = 'alvo' in membro ? membro.alvo : noMundo(membro.noTronco)
  const dx = alvo[0] - junta[0]
  const dy = alvo[1] - junta[1]
  const distancia = Math.hypot(dx, dy) || 0.01
  const d = Math.min(Math.max(distancia, Math.abs(a - b) + 0.01), a + b - 0.01)
  const [ux, uy] = [dx / distancia, dy / distancia]
  const ao = (a * a - b * b + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, a * a - ao * ao)) * membro.dobra
  const meio: Ponto = [junta[0] + ux * ao + uy * h, junta[1] + uy * ao - ux * h]
  const fim: Ponto = [junta[0] + ux * d, junta[1] + uy * d]
  return {
    raiz: { x: junta[0], y: junta[1], graus: giroDe(junta, meio) },
    ponta: { x: meio[0], y: meio[1], graus: giroDe(meio, fim) },
    fim,
  }
}

function interpolarQuadril(comeco: PoseLado, fim: PoseLado, t: number): Ponto {
  const [a, b] = [comeco.quadril, fim.quadril]
  if ('tornozelo' in a && 'tornozelo' in b) {
    const perna = interpolar(comeco.perna, fim.perna, t)
    const pe = ponto(a.tornozelo, b.tornozelo, t)
    if (!('angulos' in perna)) return pe
    const [coxa, canela] = perna.angulos
    const queda = somar(girar([0, COXA], -coxa), girar([0, CANELA], -canela))
    return [pe[0] - queda[0], pe[1] - queda[1]]
  }
  if ('ombro' in a && 'ombro' in b) {
    const ombro = ponto(a.ombro, b.ombro, t)
    const doQuadril = girar(OMBRO, entre(comeco.tronco, fim.tronco, t))
    return [ombro[0] - doQuadril[0], ombro[1] - doQuadril[1]]
  }
  return ponto(a as Ponto, b as Ponto, t)
}

export function cabo(polia: Ponto, mao: Giro): Giro {
  const ate: Ponto = [mao.x, mao.y]
  return {
    x: polia[0],
    y: polia[1],
    graus: giroDe(polia, ate),
    comprido: Math.hypot(ate[0] - polia[0], ate[1] - polia[1]) / CABO,
  }
}

export function resolverFrente(
  comeco: PoseFrente,
  fim: PoseFrente,
  { bracos, dobra = -1 }: { bracos: number; dobra?: 1 | -1 },
  t: number,
): Resolvida {
  const corpo = entre(comeco.corpo, fim.corpo, t)
  const alvo = ponto(comeco.mao, fim.mao, t)
  const ombro: Ponto = [OMBRO_FRENTE[0], OMBRO_FRENTE[1] + corpo]
  const braco = resolverMembro(ombro, { alvo, dobra }, [bracos, bracos], (p) => p)
  return {
    corpo: { x: 0, y: corpo, graus: 0 },
    braco: braco.raiz,
    antebraco: braco.ponta,
    mao: { x: braco.fim[0], y: braco.fim[1], graus: 0 },
    barra: { x: 0, y: braco.fim[1], graus: 0 },
  }
}

export function resolverPose(comeco: PoseLado, fim: PoseLado, t: number): Resolvida {
  const quadril = interpolarQuadril(comeco, fim, t)
  const tronco = entre(comeco.tronco, fim.tronco, t)
  const noMundo = (p: Ponto) => somar(quadril, girar(p, tronco))
  const ombro = noMundo(OMBRO)
  const pescoco = noMundo(PESCOCO)
  const braco = resolverMembro(
    ombro,
    interpolar(comeco.braco, fim.braco, t),
    [BRACO, ANTEBRACO],
    noMundo,
  )
  const perna = resolverMembro(
    quadril,
    interpolar(comeco.perna, fim.perna, t),
    [COXA, CANELA],
    noMundo,
  )
  return {
    tronco: { x: quadril[0], y: quadril[1], graus: tronco },
    cabeca: { x: pescoco[0], y: pescoco[1], graus: entre(comeco.cabeca, fim.cabeca, t) },
    coxa: perna.raiz,
    canela: perna.ponta,
    pe: { x: perna.fim[0], y: perna.fim[1], graus: entre(comeco.pe, fim.pe, t) },
    braco: braco.raiz,
    antebraco: braco.ponta,
    mao: { x: braco.fim[0], y: braco.fim[1], graus: 0 },
  }
}

export function transformacao({ x, y, graus, comprido }: Giro): string {
  const base = `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${graus.toFixed(2)})`
  return comprido === undefined ? base : `${base} scale(1 ${comprido.toFixed(3)})`
}
