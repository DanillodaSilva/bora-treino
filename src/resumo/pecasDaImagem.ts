import { capiEmPng, cenarioEmPng } from '@/app/capiPng'
import type { Humor, ItensEquipados } from '@/tipos'
import {
  ALTURA_BLOCO,
  carregarFonte,
  carregarImagem,
  CLARO,
  desenharBloco,
  LARGURA,
  MARGEM,
  VAO,
} from './base'

export const RAIO_CAPI = 310
const FOLGA_DOS_BRACOS = 20
const LADO_CAPI = 520 * (1 + (2 * FOLGA_DOS_BRACOS) / 200)
const PE_NO_CHAO = 32

export interface CapiDaImagem {
  estagio: number
  nome: string
  itens: ItensEquipados
}

export interface BlocoDaImagem {
  valor: string
  rotulo: string
}

export async function prepararCapi(capi: CapiDaImagem, humor: Humor) {
  const { cenario, ...roupas } = capi.itens
  const [png, fundo] = await Promise.all([
    capiEmPng(
      { estagio: capi.estagio, humor, nome: capi.nome, itens: roupas },
      LADO_CAPI,
      FOLGA_DOS_BRACOS,
    ),
    cenario ? cenarioEmPng(cenario, RAIO_CAPI * 2) : '',
    carregarFonte(),
  ])
  return async (ctx: CanvasRenderingContext2D, topo: number) => {
    const meio = LARGURA / 2
    const centro = topo + RAIO_CAPI
    ctx.save()
    ctx.beginPath()
    ctx.arc(meio, centro, RAIO_CAPI, 0, Math.PI * 2)
    ctx.fillStyle = CLARO
    ctx.fill()
    ctx.clip()
    if (fundo)
      ctx.drawImage(
        await carregarImagem(fundo),
        meio - RAIO_CAPI,
        topo,
        2 * RAIO_CAPI,
        2 * RAIO_CAPI,
      )
    ctx.restore()
    if (png)
      ctx.drawImage(
        await carregarImagem(png),
        meio - LADO_CAPI / 2,
        centro - LADO_CAPI / 2 + (fundo ? PE_NO_CHAO : 0),
        LADO_CAPI,
        LADO_CAPI,
      )
  }
}

export function desenharBlocos(ctx: CanvasRenderingContext2D, blocos: BlocoDaImagem[], y: number) {
  const util = LARGURA - 2 * MARGEM
  blocos.forEach((bloco, i) => {
    const sozinho = i === blocos.length - 1 && i % 2 === 0
    const largura = sozinho ? util : (util - VAO) / 2
    const x = MARGEM + (i % 2) * (largura + VAO)
    desenharBloco(ctx, bloco, x, y + Math.floor(i / 2) * (ALTURA_BLOCO + VAO), largura)
  })
}
