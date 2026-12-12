import type { CapiProps } from '@/components/capi/Capi'

export const LADO_CAPI_PNG = 256

const VARIAVEL = /var\((--[\w-]+)(?:\s*,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/g

export function resolverVariaveis(svg: string, valor: (nome: string) => string): string {
  let atual = svg
  for (let i = 0; i < 4 && atual.includes('var(--'); i++) {
    atual = atual.replace(VARIAVEL, (_, nome: string, reserva?: string) => {
      const v = valor(nome).trim()
      return v || reserva?.trim() || 'transparent'
    })
  }
  return atual
}

export function extrairSvg(html: string): string | null {
  const inicio = html.indexOf('<svg')
  const fim = html.lastIndexOf('</svg>')
  if (inicio < 0 || fim < inicio) return null
  let svg = html.slice(inicio, fim + 6)
  if (!/^<svg[^>]*\sxmlns=/.test(svg))
    svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')
  return svg
}

export async function capiEmSvg(
  props: Omit<CapiProps, 'tamanho'>,
  lado: number = LADO_CAPI_PNG,
): Promise<string> {
  const [{ createElement }, { renderToStaticMarkup }, { Capi }] = await Promise.all([
    import('react'),
    import('react-dom/server'),
    import('@/components/capi/Capi'),
  ])
  const bruto = extrairSvg(renderToStaticMarkup(createElement(Capi, { ...props, tamanho: lado })))
  if (!bruto) return ''
  const estilo = getComputedStyle(document.documentElement)
  return resolverVariaveis(bruto, (nome) => estilo.getPropertyValue(nome))
    .replace(/<svg([^>]*?)\swidth="[^"]*"/, '<svg$1')
    .replace(/<svg([^>]*?)\sheight="[^"]*"/, '<svg$1')
    .replace('<svg', `<svg width="${lado}" height="${lado}"`)
}

export async function capiEmPng(
  props: Omit<CapiProps, 'tamanho'>,
  lado: number = LADO_CAPI_PNG,
): Promise<string> {
  const svg = await capiEmSvg(props, lado)
  if (!svg) return ''
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const imagem = new Image()
    imagem.decoding = 'async'
    imagem.src = url
    await imagem.decode()
    const canvas = document.createElement('canvas')
    canvas.width = lado
    canvas.height = lado
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''
    ctx.drawImage(imagem, 0, 0, lado, lado)
    return canvas.toDataURL('image/png').split(',')[1] ?? ''
  } finally {
    URL.revokeObjectURL(url)
  }
}
