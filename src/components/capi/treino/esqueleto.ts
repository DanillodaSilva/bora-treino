export type Ponto = readonly [number, number]

export type Membro =
  | { alvo: Ponto; dobra: 1 | -1 }
  | { noTronco: Ponto; dobra: 1 | -1 }
  | { angulos: readonly [number, number] }

export interface PoseLado {
  quadril: Ponto
  tronco: number
  cabeca: number
  braco: Membro
  perna: Membro
  pe: number
}

export interface Giro {
  x: number
  y: number
  graus: number
}

export interface Resolvida {
  tronco: Giro
  cabeca: Giro
  coxa: Giro
  canela: Giro
  pe: Giro
  braco: Giro
  antebraco: Giro
  mao: Giro
}

export const CHAO = 214
export const TORNOZELO = CHAO - 11
export const OMBRO: Ponto = [0, -52]
export const PESCOCO: Ponto = [3, -63]
export const COXA = 31
export const CANELA = 31
export const BRACO = 29
export const ANTEBRACO = 29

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

export function resolverPose(comeco: PoseLado, fim: PoseLado, t: number): Resolvida {
  const quadril = ponto(comeco.quadril, fim.quadril, t)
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

export function transformacao({ x, y, graus }: Giro): string {
  return `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${graus.toFixed(2)})`
}
