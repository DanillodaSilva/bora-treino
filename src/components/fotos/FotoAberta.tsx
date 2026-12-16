import { CalendarCog, Download, Loader2, Trash2, X } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useState } from 'react'
import { toast } from 'sonner'
import { Confirmar } from '@/components/shared/Confirmar'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { apagarFoto, mudarFoto } from '@/db/fotos'
import { dataDaFoto, dataDaFotoVale, NOME_DA_POSE, textoDoPeso } from '@/dominio/fotos'
import { salvarCopia } from '@/nativo/fotos'
import type { DataISO, Foto, Pesagem } from '@/tipos'
import { ImagemDaFoto } from './ImagemDaFoto'
import { PoseEData } from './PoseEData'

interface Props {
  foto: Foto | null
  pesagens: Pesagem[]
  hoje: DataISO
  aoFechar: () => void
}

export function FotoAberta({ foto, ...resto }: Props) {
  return (
    <DialogPrimitive.Root open={foto !== null} onOpenChange={(v) => !v && resto.aoFechar()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col bg-black outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0"
        >
          {foto && <Conteudo key={foto.id} foto={foto} {...resto} />}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

function Conteudo({ foto, pesagens, hoje, aoFechar }: Props & { foto: Foto }) {
  const [salvando, setSalvando] = useState(false)
  const [mudando, setMudando] = useState(false)
  const [apagando, setApagando] = useState(false)
  const peso = textoDoPeso(pesagens, foto.data)

  async function salvar() {
    setSalvando(true)
    try {
      const fim = await salvarCopia(foto.id, `bora-foto-${foto.data}-${foto.pose}.jpg`)
      if (fim === 'baixado') toast.success('Cópia salva nos downloads')
    } catch {
      toast.error('Não deu para salvar a cópia. Tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  async function apagar() {
    try {
      await apagarFoto(foto.id)
      toast('Foto apagada')
      aoFechar()
    } catch {
      toast.error('Não deu para apagar a foto. Tente de novo.')
    }
  }

  return (
    <>
      <div className="flex justify-end px-2 pt-[max(8px,env(safe-area-inset-top))]">
        <DialogPrimitive.Close asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Fechar"
            className="text-white hover:bg-white/15 hover:text-white active:bg-white/15"
          >
            <X aria-hidden />
          </Button>
        </DialogPrimitive.Close>
      </div>
      <div className="min-h-0 flex-1 px-2 pb-3">
        <ImagemDaFoto foto={foto} className="mx-auto size-full bg-black object-contain" />
      </div>
      <div className="mx-auto w-full max-w-lg rounded-t-card bg-card px-4 pt-4 pb-[max(16px,env(safe-area-inset-bottom))]">
        <DialogPrimitive.Title className="text-heading">
          {dataDaFoto(foto.data)}
        </DialogPrimitive.Title>
        <p className="tabular mt-0.5 text-body text-muted-foreground">
          {[NOME_DA_POSE[foto.pose], peso].filter(Boolean).join(' · ')}
        </p>
        <div className="mt-3 flex flex-col gap-2">
          <Button disabled={salvando} aria-busy={salvando} onClick={() => void salvar()}>
            {salvando ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />}
            Salvar uma cópia
          </Button>
          <Button variant="secondary" onClick={() => setMudando(true)}>
            <CalendarCog aria-hidden /> Mudar pose ou data
          </Button>
          <Button variant="ghost" className="text-perigo" onClick={() => setApagando(true)}>
            <Trash2 aria-hidden /> Apagar
          </Button>
        </div>
      </div>
      <Folha aberta={mudando} aoFechar={() => setMudando(false)} titulo="Mudar pose ou data">
        <Mudanca foto={foto} hoje={hoje} aoFechar={() => setMudando(false)} />
      </Folha>
      <Confirmar
        aberto={apagando}
        aoFechar={() => setApagando(false)}
        aoConfirmar={() => void apagar()}
        titulo="Apagar esta foto?"
        descricao="Ela some deste celular. Não dá para desfazer."
        confirmar="Apagar"
        perigo
      />
    </>
  )
}

function Mudanca({ foto, hoje, aoFechar }: { foto: Foto; hoje: DataISO; aoFechar: () => void }) {
  const [pose, setPose] = useState(foto.pose)
  const [data, setData] = useState(foto.data)
  const vale = dataDaFotoVale(data, hoje)

  async function salvar() {
    if (!vale) return
    try {
      await mudarFoto(foto.id, { pose, data })
      aoFechar()
    } catch {
      toast.error('Não deu para salvar. Tente de novo.')
    }
  }

  return (
    <form
      className="flex flex-col gap-4 pb-2"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void salvar()
      }}
    >
      <PoseEData pose={pose} data={data} hoje={hoje} aoMudarPose={setPose} aoMudarData={setData} />
      <Button type="submit" size="lg" disabled={!vale}>
        Salvar
      </Button>
    </form>
  )
}
