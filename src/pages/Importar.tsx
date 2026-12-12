import {
  AlertTriangle,
  FileDown,
  FileText,
  FileUp,
  Loader2,
  PencilLine,
  TicketCheck,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Button } from '@/components/ui/button'
import { baixarModelo, NOMES_MODELO, type TipoModelo } from '@/importacao/baixarModelo'
import {
  carregarPdfjsNavegador,
  ErroImportacao,
  LIMITE_BYTES,
  MENSAGENS,
} from '@/importacao/extrairTexto'

type Erro = { codigo: ErroImportacao['codigo']; mensagem: string }

export default function Importar() {
  const navigate = useNavigate()
  const entrada = useRef<HTMLInputElement>(null)
  const [gerando, setGerando] = useState<TipoModelo | null>(null)
  const [lendo, setLendo] = useState(false)
  const [erro, setErro] = useState<Erro | null>(null)

  async function baixar(tipo: TipoModelo) {
    setGerando(tipo)
    try {
      const r = await baixarModelo(tipo)
      toast.success(
        r === 'baixado' ? `${NOMES_MODELO[tipo]} salvo` : 'Modelo salvo na pasta Documentos/Bora',
      )
    } catch {
      toast.error('Não deu para gerar o modelo. Tente de novo.')
    } finally {
      setGerando(null)
    }
  }

  async function ler(arquivo: File) {
    setErro(null)
    if (arquivo.size > LIMITE_BYTES) {
      setErro({ codigo: 'grande', mensagem: MENSAGENS.grande })
      return
    }
    setLendo(true)
    try {
      const { lerPdf } = await import('@/importacao/lerPdf')
      const bytes = new Uint8Array(await arquivo.arrayBuffer())
      const leitura = await lerPdf(bytes, await carregarPdfjsNavegador())
      navigate('/importar/revisao', { state: { leitura } })
    } catch (e) {
      setErro(
        e instanceof ErroImportacao
          ? { codigo: e.codigo, mensagem: e.message }
          : { codigo: 'invalido', mensagem: MENSAGENS.invalido },
      )
    } finally {
      setLendo(false)
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-10">
      <TopoPilha
        titulo="Importar ficha"
        aoVoltar={() => (history.length > 1 ? navigate(-1) : navigate('/'))}
      />

      <section className="cartao mt-2 flex flex-col gap-3 p-4" aria-labelledby="titulo-arquivo">
        <div className="flex items-start gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-primary/12 text-accent-text">
            <FileUp className="size-6" aria-hidden />
          </span>
          <div>
            <h2 id="titulo-arquivo" className="text-heading">
              Escolher PDF
            </h2>
            <p className="text-body text-muted-foreground">
              Do modelo do Bora ou do seu personal, em qualquer formato. Você revisa tudo antes de
              salvar.
            </p>
          </div>
        </div>
        <input
          ref={entrada}
          type="file"
          accept="application/pdf"
          className="sr-only"
          aria-label="Arquivo PDF da ficha"
          onChange={(e) => {
            const arquivo = e.target.files?.[0]
            e.target.value = ''
            if (arquivo) void ler(arquivo)
          }}
        />
        <Button size="lg" onClick={() => entrada.current?.click()} disabled={lendo}>
          {lendo ? <Loader2 className="animate-spin" aria-hidden /> : <FileUp aria-hidden />}
          {lendo ? 'Lendo o PDF…' : 'Escolher PDF'}
        </Button>

        {erro && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-campo border border-perigo/40 bg-perigo/10 p-3"
          >
            <p className="flex gap-2 text-body">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-perigo" aria-hidden />
              {erro.mensagem}
            </p>
            {erro.codigo === 'imagem' && (
              <div className="flex flex-col gap-2">
                <Button
                  variant="secondary"
                  onClick={() => void baixar('branco')}
                  disabled={gerando !== null}
                >
                  <FileDown aria-hidden /> Baixar modelo
                </Button>
                <Button variant="secondary" onClick={() => navigate('/ficha/editar')}>
                  <PencilLine aria-hidden /> Montar na mão
                </Button>
              </div>
            )}
          </div>
        )}
      </section>

      <Button
        variant="secondary"
        className="mt-3 w-full"
        onClick={() => navigate('/importar/codigo')}
      >
        <TicketCheck aria-hidden /> Tenho um código
      </Button>

      <section className="cartao mt-3 flex flex-col gap-3 p-4" aria-labelledby="titulo-modelo">
        <div className="flex items-start gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-primary/12 text-accent-text">
            <FileText className="size-6" aria-hidden />
          </span>
          <div>
            <h2 id="titulo-modelo" className="text-heading">
              Modelo do Bora
            </h2>
            <p className="text-body text-muted-foreground">
              Preencha no leitor de PDF ou mande para o seu personal. A leitura do modelo é exata.
            </p>
          </div>
        </div>
        <Button
          variant="secondary"
          onClick={() => void baixar('branco')}
          disabled={gerando !== null}
        >
          {gerando === 'branco' ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <FileDown aria-hidden />
          )}
          Baixar modelo em branco
        </Button>
        <Button
          variant="secondary"
          onClick={() => void baixar('exemplo')}
          disabled={gerando !== null}
        >
          {gerando === 'exemplo' ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <FileDown aria-hidden />
          )}
          Baixar exemplo preenchido
        </Button>
      </section>
    </main>
  )
}
