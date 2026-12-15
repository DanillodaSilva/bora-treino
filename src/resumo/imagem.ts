import { capiEmPng } from '@/app/capiPng'
import { nomeDoMes } from '@/dominio/datas'
import { fmtInteiro, numeroPeso } from '@/dominio/formatos'
import { NOMES_GRUPO } from '@/dominio/grupos'
import type { ResumoMes } from '@/dominio/resumoMes'
import { compartilharImagem } from '@/nativo/arquivos'
import type { ItensEquipados } from '@/tipos'
import {
  ALTURA_BLOCO,
  carregarFonte,
  carregarImagem,
  CLARO,
  desenharBloco,
  escrever,
  escreverRodape,
  LARGURA,
  MARGEM,
  novaImagem,
  paraPng,
  TEXTO,
  VAO,
} from './base'

const LADO_CAPI = 520
const NOME_MAX = 18

type CapiDoResumo = { nome: string; itens: ItensEquipados }

export function cortarNome(nome: string): string {
  const letras = [...nome.trim()]
  return letras.length <= NOME_MAX
    ? letras.join('')
    : `${letras
        .slice(0, NOME_MAX - 1)
        .join('')
        .trimEnd()}…`
}

export function numerosDaImagem(r: ResumoMes): { valor: string; rotulo: string }[] {
  const escolher = (n: number, um: string, varios: string) => (n === 1 ? um : varios)
  return [
    { valor: fmtInteiro(r.treinos), rotulo: escolher(r.treinos, 'treino', 'treinos') },
    {
      valor: numeroPeso(r.toneladas),
      rotulo: escolher(r.toneladas, 'tonelada', 'toneladas'),
    },
    {
      valor: fmtInteiro(r.totalRecordes),
      rotulo: escolher(r.totalRecordes, 'recorde', 'recordes'),
    },
    {
      valor: fmtInteiro(r.semanas),
      rotulo: escolher(r.semanas, 'semana seguida', 'semanas seguidas'),
    },
  ]
}

export function textoCompartilhar(r: ResumoMes): string {
  const [treinos, toneladas] = numerosDaImagem(r)
  return r.volumeKg > 0
    ? `Meu mês no Bora: ${treinos.valor} ${treinos.rotulo} e ${toneladas.valor} ${toneladas.rotulo} ${r.toneladas === 1 ? 'levantada' : 'levantadas'}.`
    : `Meu mês no Bora: ${treinos.valor} ${treinos.rotulo}.`
}

export async function desenharResumo(r: ResumoMes, capi: CapiDoResumo): Promise<Blob> {
  const [png] = await Promise.all([
    capiEmPng(
      {
        estagio: r.capi.depois.estagio,
        humor: 'orgulhosa',
        nome: capi.nome,
        itens: capi.itens,
      },
      LADO_CAPI,
    ),
    carregarFonte(),
  ])

  const { canvas, ctx } = novaImagem()
  const meio = LARGURA / 2
  escrever(ctx, `Meu ${nomeDoMes(r.inicio)} no Bora`, meio, 190, 84, 800)

  ctx.fillStyle = CLARO
  ctx.beginPath()
  ctx.arc(meio, 570, 310, 0, Math.PI * 2)
  ctx.fill()
  if (png)
    ctx.drawImage(
      await carregarImagem(png),
      meio - LADO_CAPI / 2,
      570 - LADO_CAPI / 2,
      LADO_CAPI,
      LADO_CAPI,
    )
  ctx.fillStyle = TEXTO
  escrever(ctx, cortarNome(capi.nome), meio, 960, 48, 700)

  const largura = (LARGURA - 2 * MARGEM - VAO) / 2
  numerosDaImagem(r).forEach((numero, i) => {
    const x = MARGEM + (i % 2) * (largura + VAO)
    const y = 1020 + Math.floor(i / 2) * (ALTURA_BLOCO + VAO)
    desenharBloco(ctx, numero, x, y, largura)
  })

  if (r.musculoTop)
    escrever(ctx, `Músculo do mês: ${NOMES_GRUPO[r.musculoTop.grupo]}`, meio, 1710, 52, 700)
  escreverRodape(ctx)
  return paraPng(canvas)
}

export async function compartilharResumo(r: ResumoMes, capi: CapiDoResumo) {
  const blob = await desenharResumo(r, capi)
  return compartilharImagem(
    `bora-${r.mes}.png`,
    new Uint8Array(await blob.arrayBuffer()),
    textoCompartilhar(r),
  )
}
