import { guardarFoto, apagarFotosDaConta } from './fotos'
import { prepararFoto } from '@/nativo/fotos'
import type { DataISO, Pose } from '@/tipos'

const CONTA = 'conta-falsa'
const FOTOS: [DataISO, Pose, number][] = [
  ['2026-11-05', 'frente', 1.08],
  ['2026-11-05', 'lado', 1.08],
  ['2026-12-12', 'frente', 1.05],
  ['2027-01-09', 'costas', 1.03],
  ['2027-01-09', 'frente', 1.03],
  ['2027-02-06', 'lado', 1],
  ['2027-02-06', 'costas', 1],
  ['2027-03-03', 'frente', 0.97],
  ['2027-03-03', 'lado', 0.97],
]

const CORPOS: Record<Pose, string> = {
  frente: `<path d="M-58-250C-92-240-104-196-108-140L-122 10L-100 14L-74-120L-62-30L-66 60L-60 330L-18 330L-4 80L4 80L18 330L60 330L66 60L62-30L74-120L100 14L122 10L108-140C104-196 92-240 58-250L20-262L20-290L-20-290L-20-262Z"/><circle cy="-330" r="44"/>`,
  lado: `<path d="M-30-252C-58-230-56-170-48-110L-44 0L-52 70L-34 330L22 330L30 80L36 0C44-80 46-190 24-244L12-290L-18-290Z"/><path d="M-12-210L-22-90L12 16L30 8L6-88L18-200Z" opacity=".55"/><circle cy="-330" cx="4" r="42"/>`,
  costas: `<path d="M-58-250C-92-240-104-196-108-140L-122 10L-100 14L-74-120L-62-30L-66 60L-60 330L-18 330L-4 80L4 80L18 330L60 330L66 60L62-30L74-120L100 14L122 10L108-140C104-196 92-240 58-250L20-262L20-290L-20-290L-20-262Z"/><circle cy="-330" r="44"/><path d="M0-240L0-20M-44-200Q-20-150-40-110M44-200Q20-150 40-110" stroke="#c9ccd6" stroke-width="5" fill="none"/>`,
}

function silhueta(pose: Pose, largura: number): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200">
    <rect width="900" height="1200" fill="#c9ccd6"/><rect y="990" width="900" height="210" fill="#a7abb9"/>
    <g transform="translate(450 620) scale(${(1.15 * largura).toFixed(3)} 1.15)" fill="#4a5068">${CORPOS[pose]}</g></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export async function demonstrarFotos(): Promise<void> {
  await apagarFotosDaConta(CONTA)
  for (const [data, pose, largura] of FOTOS)
    await guardarFoto(await prepararFoto(silhueta(pose, largura)), { conta: CONTA, data, pose })
}
