import { Loader2, Share2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'

interface Props {
  previa: string
  partes: { id: string; rotulo: string; tem: boolean; ligada: boolean }[]
  semDado: string
  aoLigar: (id: string, ligada: boolean) => void
  desenhar: () => Promise<Blob>
  enviar: (imagem: Blob) => Promise<string>
  aoFechar: () => void
}

export function FolhaImagem({
  previa,
  partes,
  semDado,
  aoLigar,
  desenhar,
  enviar,
  aoFechar,
}: Props) {
  const [imagem, setImagem] = useState<{ blob: Blob; url: string } | null>(null)
  const [falhou, setFalhou] = useState(false)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    let vivo = true
    desenhar()
      .then((blob) => {
        if (!vivo) return
        setFalhou(false)
        setImagem({ blob, url: URL.createObjectURL(blob) })
      })
      .catch(() => vivo && setFalhou(true))
    return () => {
      vivo = false
    }
  }, [desenhar])

  useEffect(() => () => void (imagem && URL.revokeObjectURL(imagem.url)), [imagem])

  async function compartilhar() {
    if (!imagem || enviando) return
    setEnviando(true)
    try {
      const fim = await enviar(imagem.blob)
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
          <img src={imagem.url} alt={previa} width={1080} height={1920} className="size-full" />
        ) : falhou ? (
          <p className="px-3 text-center text-label text-muted-foreground">
            Não deu para montar a imagem. Feche e tente de novo.
          </p>
        ) : (
          <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Montando" />
        )}
      </div>
      {partes.some((p) => p.tem) && (
        <div className="flex flex-col divide-y divide-border rounded-campo bg-card-2 px-3">
          {partes.map(({ id, rotulo, tem, ligada }) => (
            <label key={id} className="flex min-h-12 items-center gap-3">
              <span className="flex-1 text-body font-semibold">
                {rotulo}
                {!tem && <span className="font-normal text-muted-foreground"> · {semDado}</span>}
              </span>
              <Switch
                checked={tem && ligada}
                disabled={!tem}
                onCheckedChange={(v) => aoLigar(id, v)}
              />
            </label>
          ))}
        </div>
      )}
      <Button size="lg" disabled={!imagem || enviando} onClick={() => void compartilhar()}>
        <Share2 aria-hidden /> Compartilhar
      </Button>
    </div>
  )
}
