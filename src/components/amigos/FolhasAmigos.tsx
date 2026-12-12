import { Copy, Loader2, RefreshCw, Share2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { atualizarAmigos } from '@/app/useAmigos'
import { Confirmar } from '@/components/shared/Confirmar'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  APELIDO_MAX,
  codigoLegivel,
  type Convite,
  erroDoApelido,
  extrairCodigo,
  type MeuCartao,
} from '@/dominio/amigos'
import { linkDoConvite } from '@/lib/links'
import { compartilharTexto, copiarTexto } from '@/nativo/compartilhar'
import { type Bloqueado, mensagemAmigos, nuvemAmigos } from '@/nuvem/amigos'
import { Campo, CampoTexto } from '@/pages/entrada/componentes'
import { CapiParada } from './PecasAmigo'

const falhou = (e: unknown) => toast.error(mensagemAmigos(e))

interface PropsFolha {
  aberta: boolean
  aoFechar: () => void
}

export function FolhaConvidar({
  aberta,
  aoFechar,
  codigo,
  aoUsarCodigo,
}: PropsFolha & { codigo: string; aoUsarCodigo: (codigo: string) => void }) {
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState<string | null>(null)

  async function compartilhar() {
    const resultado = await compartilharTexto(
      `Bora treinar comigo? Me adiciona no Bora: ${linkDoConvite(codigo)}`,
    ).catch(() => 'falhou' as const)
    if (resultado === 'copiado') toast.success('Convite copiado.')
    if (resultado === 'falhou') toast.error('Não deu agora. Tente de novo.')
  }

  async function copiar() {
    if (await copiarTexto(codigo)) toast.success('Código copiado.')
    else toast.error('Não deu para copiar.')
  }

  function usar(e: FormEvent) {
    e.preventDefault()
    const valido = extrairCodigo(texto)
    setErro(valido ? null : 'Confira o código. São 8 letras e números.')
    if (!valido) return
    setTexto('')
    aoUsarCodigo(valido)
  }

  return (
    <Folha aberta={aberta} aoFechar={aoFechar} titulo="Adicionar amigo">
      <div className="flex flex-col gap-3 pt-1">
        <div className="flex items-center gap-2 rounded-campo bg-card-2 p-3">
          <div className="min-w-0 flex-1">
            <p className="text-label text-muted-foreground">Seu código</p>
            <p className="tabular text-title" translate="no">
              {codigoLegivel(codigo)}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Copiar código"
            onClick={() => void copiar()}
          >
            <Copy aria-hidden />
          </Button>
        </div>
        <Button size="lg" onClick={() => void compartilhar()}>
          <Share2 aria-hidden /> Mandar convite
        </Button>
        <form
          className="flex flex-col gap-2 border-t border-border pt-3"
          onSubmit={usar}
          noValidate
        >
          <Campo rotulo="Recebeu um código?" erro={erro ?? undefined}>
            <CampoTexto
              name="codigo"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="ABCD-2345"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={!!erro}
            />
          </Campo>
          <Button type="submit" variant="secondary" size="lg">
            Procurar
          </Button>
        </form>
      </div>
    </Folha>
  )
}

const TEXTO_SITUACAO: Record<Convite['situacao'], string> = {
  eu: 'Esse código é o seu. Mande para um amigo.',
  amigo: 'Vocês já são amigos.',
  enviado: 'Pedido enviado. Falta a pessoa aceitar.',
  recebido: 'Essa pessoa já pediu a sua amizade.',
  nenhuma: 'Se a pessoa aceitar, vocês veem os treinos da semana um do outro.',
}

export function FolhaPedido({ codigo, aoFechar }: { codigo: string | null; aoFechar: () => void }) {
  return (
    <Folha aberta={codigo !== null} aoFechar={aoFechar} titulo="Convite">
      {codigo && <Pedido key={codigo} codigo={codigo} aoFechar={aoFechar} />}
    </Folha>
  )
}

function Pedido({ codigo, aoFechar }: { codigo: string; aoFechar: () => void }) {
  const [convite, setConvite] = useState<Convite | null | undefined>(undefined)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    let vivo = true
    nuvemAmigos()
      .convite(codigo)
      .then(
        (c) => vivo && setConvite(c),
        (e: unknown) => vivo && setErro(mensagemAmigos(e)),
      )
    return () => {
      vivo = false
    }
  }, [codigo])

  async function pedir() {
    setEnviando(true)
    try {
      const situacao = await nuvemAmigos().pedir(codigo)
      await atualizarAmigos().catch(() => undefined)
      toast.success(situacao === 'amigo' ? 'Agora vocês são amigos.' : 'Pedido enviado.')
      aoFechar()
    } catch (e) {
      falhou(e)
      setEnviando(false)
    }
  }

  if (erro || convite === null)
    return (
      <div className="flex flex-col gap-4 pt-1">
        <p className="text-body">{erro ?? 'Esse código não existe mais. Peça um novo.'}</p>
        <Button variant="secondary" size="lg" onClick={aoFechar}>
          Fechar
        </Button>
      </div>
    )
  if (!convite)
    return (
      <div className="grid h-56 place-items-center" role="status" aria-label="Procurando">
        <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
      </div>
    )
  const podePedir = convite.situacao === 'nenhuma' || convite.situacao === 'recebido'
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <CapiParada pessoa={convite} tamanho={128} />
      <p className="max-w-full truncate text-title">{convite.apelido}</p>
      <p className="text-label text-muted-foreground">Capi: {convite.capi}</p>
      <p className="mt-2 max-w-xs text-body text-muted-foreground">
        {TEXTO_SITUACAO[convite.situacao]}
      </p>
      {podePedir ? (
        <Button size="lg" className="mt-3 w-full" disabled={enviando} onClick={() => void pedir()}>
          {enviando && <Loader2 className="animate-spin" aria-hidden />}
          {convite.situacao === 'recebido' ? 'Aceitar amizade' : 'Pedir amizade'}
        </Button>
      ) : (
        <Button variant="secondary" size="lg" className="mt-3 w-full" onClick={aoFechar}>
          Fechar
        </Button>
      )}
    </div>
  )
}

export function FolhaAjustes({ aberta, aoFechar, cartao }: PropsFolha & { cartao: MeuCartao }) {
  return (
    <Folha aberta={aberta} aoFechar={aoFechar} titulo="Ajustes de Amigos">
      {aberta && <Ajustes cartao={cartao} aoFechar={aoFechar} />}
    </Folha>
  )
}

function Ajustes({ cartao, aoFechar }: { cartao: MeuCartao; aoFechar: () => void }) {
  const [apelido, setApelido] = useState(cartao.apelido)
  const [mostraHoje, setMostraHoje] = useState(cartao.mostraHoje)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [bloqueados, setBloqueados] = useState<Bloqueado[]>([])
  const [confirmando, setConfirmando] = useState<'codigo' | 'sair' | null>(null)

  useEffect(() => {
    nuvemAmigos()
      .bloqueados()
      .then(setBloqueados, () => undefined)
  }, [])

  async function fazer(acao: () => Promise<unknown>, pronto: string, fechar = false) {
    setOcupado(true)
    try {
      await acao()
      await atualizarAmigos()
      toast.success(pronto)
      if (fechar) aoFechar()
    } catch (e) {
      falhou(e)
    } finally {
      setOcupado(false)
    }
  }

  function salvar(e: FormEvent) {
    e.preventDefault()
    const problema = erroDoApelido(apelido)
    setErro(problema)
    if (!problema)
      void fazer(() => nuvemAmigos().entrar(apelido, mostraHoje), 'Ajustes salvos.', true)
  }

  async function desbloquear(b: Bloqueado) {
    await nuvemAmigos().desbloquear(b.uid)
    setBloqueados((l) => l.filter((x) => x.uid !== b.uid))
  }

  return (
    <div className="flex flex-col gap-3 pt-1">
      <form className="flex flex-col gap-3" onSubmit={salvar} noValidate>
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
          <span className="flex-1 text-body font-semibold">Mostrar “Treinou hoje”</span>
          <Switch checked={mostraHoje} onCheckedChange={setMostraHoje} />
        </label>
        <Button type="submit" size="lg" disabled={ocupado}>
          Salvar
        </Button>
      </form>

      {bloqueados.length > 0 && (
        <section aria-labelledby="titulo-bloqueados" className="border-t border-border pt-3">
          <h3 id="titulo-bloqueados" className="text-label text-muted-foreground">
            Bloqueados
          </h3>
          <ul>
            {bloqueados.map((b) => (
              <li key={b.uid} className="flex min-h-12 items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-body">{b.apelido}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={ocupado}
                  aria-label={`Desbloquear ${b.apelido}`}
                  onClick={() => void fazer(() => desbloquear(b), 'Pessoa desbloqueada.')}
                >
                  Desbloquear
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <Button variant="secondary" disabled={ocupado} onClick={() => setConfirmando('codigo')}>
          <RefreshCw aria-hidden /> Trocar meu código
        </Button>
        <Button
          variant="ghost"
          className="text-perigo"
          disabled={ocupado}
          onClick={() => setConfirmando('sair')}
        >
          Sair de Amigos
        </Button>
      </div>

      <Confirmar
        aberto={confirmando === 'codigo'}
        aoFechar={() => setConfirmando(null)}
        aoConfirmar={() => void fazer(() => nuvemAmigos().trocarCodigo(), 'Código trocado.')}
        titulo="Trocar o código?"
        descricao="Os convites que você já mandou param de funcionar. Seus amigos continuam."
        confirmar="Trocar"
      />
      <Confirmar
        aberto={confirmando === 'sair'}
        aoFechar={() => setConfirmando(null)}
        aoConfirmar={() => void fazer(() => nuvemAmigos().sair(), 'Você saiu de Amigos.', true)}
        titulo="Sair de Amigos?"
        descricao="Você some da lista dos seus amigos e perde a sua. Seus treinos continuam no Bora."
        confirmar="Sair"
        perigo
      />
    </div>
  )
}
