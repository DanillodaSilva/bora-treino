import { Loader2 } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Button } from '@/components/ui/button'
import { codigoLegivel, extrairCodigo } from '@/dominio/amigos'
import { lerFichaCompartilhada } from '@/dominio/fichaCompartilhada'
import { leituraDaFicha } from '@/importacao/fichaRecebida'
import { mensagemFichas, nuvemFichas } from '@/nuvem/fichas'
import { Campo, CampoTexto } from '@/pages/entrada/componentes'

export default function FichaPorCodigo() {
  const navigate = useNavigate()
  const recebido = (useLocation().state as { codigo?: string } | null)?.codigo ?? null
  const [texto, setTexto] = useState(recebido ? codigoLegivel(recebido) : '')
  const [busca, setBusca] = useState(recebido ? { codigo: recebido } : null)
  const [erro, setErro] = useState<string | null>(null)
  const campo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!busca) return
    let valendo = true
    nuvemFichas()
      .abrir(busca.codigo)
      .then((dado) => {
        if (!valendo) return
        const ficha = lerFichaCompartilhada(dado)
        if (ficha) {
          void navigate('/importar/revisao', {
            replace: true,
            state: { leitura: leituraDaFicha(ficha) },
          })
          return
        }
        setErro('Não deu para ler essa ficha. Atualize o Bora e tente de novo.')
        setBusca(null)
      })
      .catch((e: unknown) => {
        if (!valendo) return
        setErro(mensagemFichas(e))
        setBusca(null)
      })
    return () => {
      valendo = false
    }
  }, [busca, navigate])

  useEffect(() => {
    if (erro) campo.current?.focus()
  }, [erro])

  function abrir(e: FormEvent) {
    e.preventDefault()
    const codigo = extrairCodigo(texto)
    setErro(codigo ? null : 'Confira o código. São 8 letras e números.')
    if (codigo) setBusca({ codigo })
  }

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-10">
      <TopoPilha
        titulo="Receber ficha"
        aoVoltar={() => (history.length > 1 ? navigate(-1) : navigate('/'))}
      />
      <form className="cartao mt-2 flex flex-col gap-4 p-4" onSubmit={abrir} noValidate>
        <p className="text-body text-muted-foreground">
          Digite o código que você recebeu. Você revisa tudo antes de salvar.
        </p>
        <Campo rotulo="Código da ficha" erro={erro ?? undefined}>
          <CampoTexto
            ref={campo}
            name="codigo"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="ABCD-2345"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={!!erro}
            readOnly={busca !== null}
          />
        </Campo>
        <Button type="submit" size="lg" disabled={busca !== null} aria-busy={busca !== null}>
          {busca && <Loader2 className="animate-spin" aria-hidden />}
          {busca ? 'Buscando a ficha…' : 'Abrir ficha'}
        </Button>
      </form>
    </main>
  )
}
