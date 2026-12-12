import { Check, EyeOff, Loader2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { entrarEmAmigos } from '@/app/useAmigos'
import { useVisualCapi } from '@/app/useMissoes'
import { Capi } from '@/components/capi/Capi'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { APELIDO_MAX, erroDoApelido, IDADE_MINIMA, podeEntrar } from '@/dominio/amigos'
import { hojeISO } from '@/dominio/datas'
import { cn } from '@/lib/utils'
import { mensagemAmigos } from '@/nuvem/amigos'
import { Campo, CampoTexto } from '@/pages/entrada/componentes'
import type { Perfil } from '@/tipos'

const VEEM = [
  'Seu apelido e a sua Capi',
  'Quantos treinos você fez na semana',
  'Suas semanas seguidas',
]
const NAO_VEEM = [
  'Seu peso e seus passos',
  'Cargas, séries e recordes',
  'Seu e-mail e nome completo',
]

function ListaVisivel({ titulo, itens, ve }: { titulo: string; itens: string[]; ve: boolean }) {
  const Icone = ve ? Check : EyeOff
  return (
    <div>
      <h2 className="text-label text-muted-foreground">{titulo}</h2>
      <ul className="mt-1.5 flex flex-col gap-1.5">
        {itens.map((i) => (
          <li key={i} className="flex items-center gap-2 text-body">
            <Icone
              className={cn('size-4.5 shrink-0', ve ? 'text-sucesso' : 'text-muted-foreground')}
              aria-hidden
            />
            {i}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function EntradaAmigos({ perfil, convidado }: { perfil: Perfil; convidado: boolean }) {
  const navigate = useNavigate()
  const capi = useVisualCapi()
  const primeiroNome = perfil.nome.trim().split(/\s+/)[0].slice(0, APELIDO_MAX)
  const [apelido, setApelido] = useState(() => (erroDoApelido(primeiroNome) ? '' : primeiroNome))
  const [mostraHoje, setMostraHoje] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const semData = !perfil.nascimento
  const liberado = podeEntrar(perfil.nascimento, hojeISO())

  async function entrar(e: FormEvent) {
    e.preventDefault()
    const problema = erroDoApelido(apelido)
    setErro(problema)
    if (problema) return
    setEnviando(true)
    try {
      await entrarEmAmigos(apelido, mostraHoje)
    } catch (falha) {
      toast.error(mensagemAmigos(falha))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <section className="cartao flex flex-col items-center gap-1 p-4 text-center">
        <Capi
          estagio={capi.estagio}
          humor="feliz"
          tamanho={132}
          nome={capi.nome}
          itens={capi.itens}
          acenando
        />
        <p className="text-heading">
          {convidado ? 'Você recebeu um convite' : 'Treine com os amigos'}
        </p>
        <p className="max-w-xs text-body text-muted-foreground">
          {convidado
            ? 'Entre em Amigos para ver quem chamou você.'
            : 'Veja quem treinou na semana e mostre a sua Capi. Vocês só se veem quando os dois aceitam.'}
        </p>
      </section>

      <section className="cartao flex flex-col gap-4 p-4" aria-label="O que os amigos veem">
        <ListaVisivel titulo="Seus amigos veem" itens={VEEM} ve />
        <ListaVisivel titulo="Ninguém vê" itens={NAO_VEEM} ve={false} />
      </section>

      {liberado ? (
        <form
          className="cartao flex flex-col gap-3 p-4"
          onSubmit={(e) => void entrar(e)}
          noValidate
        >
          <Campo rotulo="Seu apelido" erro={erro ?? undefined}>
            <CampoTexto
              name="apelido"
              value={apelido}
              onChange={(e) => setApelido(e.target.value)}
              maxLength={APELIDO_MAX}
              autoComplete="off"
              aria-invalid={!!erro}
            />
          </Campo>
          <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-campo bg-card-2 px-3">
            <span className="flex flex-1 flex-col py-2">
              <span className="text-body font-semibold">Mostrar “Treinou hoje”</span>
              <span className="text-label font-normal text-muted-foreground">
                O total da semana aparece de qualquer jeito.
              </span>
            </span>
            <Switch checked={mostraHoje} onCheckedChange={setMostraHoje} />
          </label>
          <Button type="submit" size="lg" disabled={enviando}>
            {enviando && <Loader2 className="animate-spin" aria-hidden />}
            {enviando ? 'Entrando…' : 'Entrar em Amigos'}
          </Button>
        </form>
      ) : (
        <section className="cartao flex flex-col gap-3 p-4">
          <p className="text-body">
            {semData
              ? 'Para entrar, preencha a sua data de nascimento no Perfil.'
              : `Amigos é para quem tem ${IDADE_MINIMA} anos ou mais. O resto do Bora continua igual para você.`}
          </p>
          {semData && <Button onClick={() => navigate('/perfil')}>Ir para o Perfil</Button>}
        </section>
      )}
    </div>
  )
}
