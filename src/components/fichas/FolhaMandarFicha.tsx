import { Copy, Link, Loader2, Share2, Trash2 } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { carregarFicha } from '@/db/consultas'
import { codigoLegivel } from '@/dominio/amigos'
import { NOME_MAX, prepararFicha } from '@/dominio/fichaCompartilhada'
import { linkDaFicha } from '@/lib/links'
import { compartilharTexto, copiarTexto } from '@/nativo/compartilhar'
import { ErroFichas, mensagemFichas, nuvemFichas } from '@/nuvem/fichas'
import { Campo, CampoTexto } from '@/pages/entrada/componentes'
import type { Ficha } from '@/tipos'
import { QrCode } from './QrCode'

interface Props {
  ficha: Pick<Ficha, 'id' | 'nome'> | null
  aoFechar: () => void
}

export function FolhaMandarFicha({ ficha, aoFechar }: Props) {
  return (
    <Folha aberta={ficha !== null} aoFechar={aoFechar} titulo="Mandar ficha">
      {ficha && <Mandar key={ficha.id} ficha={ficha} />}
    </Folha>
  )
}

function Mandar({ ficha }: { ficha: Pick<Ficha, 'id' | 'nome'> }) {
  const dica = useId()
  const [nome, setNome] = useState(ficha.nome)
  const [codigo, setCodigo] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)

  async function tentar(acao: () => Promise<void>) {
    setOcupado(true)
    try {
      await acao()
    } catch (e) {
      toast.error(mensagemFichas(e))
    } finally {
      setOcupado(false)
    }
  }

  function criar(e: FormEvent) {
    e.preventDefault()
    void tentar(async () => {
      const completa = await carregarFicha(ficha.id)
      const pronta = completa && prepararFicha(completa, nome)
      if (!pronta) throw new ErroFichas(completa?.treinos.length ? 'grande' : 'outro')
      setCodigo(await nuvemFichas().enviar(pronta))
    })
  }

  async function copiar(valor: string) {
    if (await copiarTexto(valor)) toast.success('Código copiado.')
    else toast.error('Não deu para copiar.')
  }

  async function compartilhar(valor: string) {
    const resultado = await compartilharTexto(
      `Essa é a minha ficha no Bora: ${linkDaFicha(valor)}`,
      'Mandar ficha',
    ).catch(() => 'falhou' as const)
    if (resultado === 'copiado') toast.success('Link copiado.')
    if (resultado === 'falhou') toast.error('Não deu agora. Tente de novo.')
  }

  if (!codigo)
    return (
      <form className="flex flex-col gap-4 pt-1" onSubmit={criar} noValidate>
        <p className="text-body">
          <strong>Vai:</strong> os treinos, os dias, as séries e os descansos.
          <br />
          <strong>Não vai:</strong> as suas cargas, observações e histórico.
        </p>
        <div className="flex flex-col gap-1.5">
          <Campo rotulo="Nome que vai aparecer">
            <CampoTexto
              name="nome"
              value={nome}
              maxLength={NOME_MAX}
              autoComplete="off"
              aria-describedby={dica}
              onChange={(e) => setNome(e.target.value)}
            />
          </Campo>
          <p id={dica} className="text-label text-muted-foreground">
            Quem receber vê este nome. A sua ficha não muda.
          </p>
        </div>
        <Button type="submit" size="lg" disabled={ocupado || !nome.trim()}>
          {ocupado ? <Loader2 className="animate-spin" aria-hidden /> : <Link aria-hidden />}
          Criar link
        </Button>
      </form>
    )

  return (
    <div className="flex flex-col gap-3 pt-1">
      <div className="grid place-items-center">
        <QrCode texto={linkDaFicha(codigo)} rotulo="QR com o link da ficha" />
      </div>
      <div className="flex items-center gap-2 rounded-campo bg-card-2 p-3">
        <div className="min-w-0 flex-1">
          <p className="text-label text-muted-foreground">Código</p>
          <p className="tabular text-title" translate="no">
            {codigoLegivel(codigo)}
          </p>
        </div>
        <Button variant="ghost" onClick={() => void copiar(codigo)}>
          <Copy aria-hidden /> Copiar
        </Button>
      </div>
      <Button size="lg" onClick={() => void compartilhar(codigo)}>
        <Share2 aria-hidden /> Compartilhar
      </Button>
      <p className="text-center text-label text-muted-foreground">Vale por 30 dias</p>
      <Button
        variant="ghost"
        className="text-perigo"
        disabled={ocupado}
        onClick={() =>
          void tentar(async () => {
            await nuvemFichas().apagar(codigo)
            setCodigo(null)
            toast.success('Link apagado.')
          })
        }
      >
        <Trash2 aria-hidden /> Apagar link
      </Button>
    </div>
  )
}
