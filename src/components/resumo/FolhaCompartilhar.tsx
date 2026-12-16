import { Loader2, Share2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  blocoDaParte,
  compartilharTreino,
  desenharTreino,
  type CapiDoTreino,
  type ParteDaImagem,
  type TreinoDaImagem,
} from '@/resumo/imagemTreino'
import { useUi } from '@/store/ui'

interface Props {
  aberta: boolean
  aoFechar: () => void
  treino: TreinoDaImagem
  capi: CapiDoTreino
}

const PARTES: { parte: ParteDaImagem; rotulo: string }[] = [
  { parte: 'duracao', rotulo: 'Duração' },
  { parte: 'series', rotulo: 'Séries' },
  { parte: 'volume', rotulo: 'Volume' },
  { parte: 'recordes', rotulo: 'Recordes com carga' },
]

export function FolhaCompartilhar(props: Props) {
  return (
    <Folha aberta={props.aberta} aoFechar={props.aoFechar} titulo="Compartilhar treino">
      {props.aberta && <Conteudo {...props} />}
    </Folha>
  )
}

function Conteudo({ treino, capi, aoFechar }: Props) {
  const partes = useUi((s) => s.partesDoTreino)
  const mudarPartes = useUi((s) => s.mudarPartesDoTreino)
  const [imagem, setImagem] = useState<{ blob: Blob; url: string } | null>(null)
  const [falhou, setFalhou] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const temAlgo = PARTES.some(({ parte }) => blocoDaParte(treino, parte))

  useEffect(() => {
    let vivo = true
    desenharTreino(treino, partes, capi)
      .then((blob) => {
        if (!vivo) return
        setFalhou(false)
        setImagem({ blob, url: URL.createObjectURL(blob) })
      })
      .catch(() => vivo && setFalhou(true))
    return () => {
      vivo = false
    }
  }, [treino, partes, capi])

  useEffect(() => () => void (imagem && URL.revokeObjectURL(imagem.url)), [imagem])

  async function compartilhar() {
    if (!imagem || enviando) return
    setEnviando(true)
    try {
      const fim = await compartilharTreino(imagem.blob, treino, partes)
      if (fim === 'baixado') toast.success('Imagem salva nos downloads')
      aoFechar()
    } catch {
      toast.error('Não deu para compartilhar a imagem. Tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 pb-2">
      <div className="mx-auto grid aspect-9/16 h-[min(44dvh,22rem)] place-items-center overflow-hidden rounded-campo bg-card-2">
        {imagem ? (
          <img
            src={imagem.url}
            alt="Prévia da imagem do treino"
            width={1080}
            height={1920}
            className="size-full"
          />
        ) : falhou ? (
          <p className="px-3 text-center text-label text-muted-foreground">
            Não deu para montar a imagem. Feche e tente de novo.
          </p>
        ) : (
          <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Montando" />
        )}
      </div>
      {temAlgo && (
        <div className="flex flex-col divide-y divide-border rounded-campo bg-card-2 px-3">
          {PARTES.map(({ parte, rotulo }) => {
            const tem = blocoDaParte(treino, parte) !== null
            return (
              <label key={parte} className="flex min-h-12 items-center gap-3">
                <span className="flex-1 text-body font-semibold">
                  {rotulo}
                  {!tem && (
                    <span className="font-normal text-muted-foreground"> · nada neste treino</span>
                  )}
                </span>
                <Switch
                  checked={tem && partes[parte]}
                  disabled={!tem}
                  onCheckedChange={(ligada) => mudarPartes({ [parte]: ligada })}
                />
              </label>
            )
          })}
        </div>
      )}
      <Button size="lg" disabled={!imagem || enviando} onClick={() => void compartilhar()}>
        <Share2 aria-hidden /> Compartilhar
      </Button>
    </div>
  )
}
