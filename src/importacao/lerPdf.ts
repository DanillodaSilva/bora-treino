import {
  ErroImportacao,
  extrairPaginas,
  LIMITE_BYTES,
  linhasDoDocumento,
  MENSAGENS,
  type Pdfjs,
} from './extrairTexto'
import {
  ehModeloAchatado,
  lerFormulario,
  lerModeloAchatado,
  temCampoDoModelo,
} from './lerFormulario'
import { ehSintaxe, lerSintaxe } from './parserSintaxe'
import type { Leitura } from './tipos'

function parecePdf(bytes: Uint8Array): boolean {
  const inicio = new TextDecoder('latin1').decode(bytes.subarray(0, 1024))
  return inicio.includes('%PDF-')
}

export async function lerPdf(bytes: Uint8Array, pdfjs: Pdfjs): Promise<Leitura> {
  if (bytes.byteLength > LIMITE_BYTES) throw new ErroImportacao('grande', MENSAGENS.grande)
  if (!parecePdf(bytes)) throw new ErroImportacao('invalido', MENSAGENS.invalido)
  const formulario = await temCampoDoModelo(bytes)
  if (formulario) return lerFormulario(formulario)
  const paginas = await extrairPaginas(bytes, pdfjs)
  if (!paginas.some((p) => p.itens.length > 0)) throw new ErroImportacao('imagem', MENSAGENS.imagem)
  if (ehModeloAchatado(paginas)) return lerModeloAchatado(paginas)
  const linhas = linhasDoDocumento(paginas, 2)
  if (ehSintaxe(linhas)) return lerSintaxe(linhas)
  return {
    origem: 'livre',
    fonte: { nome: 'Ficha importada', treinos: [] },
    naoReconhecidas: linhas,
    avisos: [],
  }
}
