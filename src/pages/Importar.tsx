import { FileDown, FileText, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Button } from '@/components/ui/button'
import { baixarModelo, NOMES_MODELO, type TipoModelo } from '@/importacao/baixarModelo'

export default function Importar() {
  const navigate = useNavigate()
  const [gerando, setGerando] = useState<TipoModelo | null>(null)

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

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-10">
      <TopoPilha
        titulo="Importar ficha"
        aoVoltar={() => (history.length > 1 ? navigate(-1) : navigate('/'))}
      />
      <section className="cartao mt-2 flex flex-col gap-3 p-4" aria-labelledby="titulo-modelo">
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
