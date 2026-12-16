import { Camera, Images, Loader2, Settings } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useContaDasFotos } from '@/app/useFotos'
import { Folha } from '@/components/shared/Folha'
import { OpcaoMenu } from '@/components/shared/OpcaoMenu'
import { Button } from '@/components/ui/button'
import { guardarFoto } from '@/db/fotos'
import { dataDaFotoVale } from '@/dominio/fotos'
import { pegarFoto, SemPermissao, type OrigemDaFoto } from '@/nativo/camera'
import { FotoInvalida, prepararFoto, SemEspaco, type FotoPronta } from '@/nativo/fotos'
import { abrirConfiguracoesDoApp } from '@/nativo/tela'
import { useUi } from '@/store/ui'
import type { DataISO } from '@/tipos'
import { PoseEData } from './PoseEData'

interface Props {
  aberta: boolean
  hoje: DataISO
  aoFechar: () => void
}

interface Escolhida {
  pronta: FotoPronta
  url: string
}

export function FolhaAdicionarFoto({ aberta, hoje, aoFechar }: Props) {
  const conta = useContaDasFotos()
  const avisoVisto = useUi((s) => s.avisoFotosVisto)
  const ultimaPose = useUi((s) => s.ultimaPose)
  const [escolhida, setEscolhida] = useState<Escolhida | null>(null)
  const [semPermissao, setSemPermissao] = useState(false)
  const [ocupada, setOcupada] = useState(false)
  const [pose, setPose] = useState(ultimaPose)
  const [data, setData] = useState(hoje)
  const dataVale = dataDaFotoVale(data, hoje)

  useEffect(() => {
    if (!escolhida) return
    return () => URL.revokeObjectURL(escolhida.url)
  }, [escolhida])

  function fechar() {
    if (ocupada) return
    setEscolhida(null)
    setSemPermissao(false)
    aoFechar()
  }

  async function escolher(origem: OrigemDaFoto) {
    if (ocupada) return
    setOcupada(true)
    try {
      const foto = await pegarFoto(origem)
      if (!foto) return
      try {
        const pronta = await prepararFoto(foto.url)
        const blob = new Blob([new Uint8Array(pronta.grande)], { type: 'image/jpeg' })
        setPose(ultimaPose)
        setData(hoje)
        setSemPermissao(false)
        setEscolhida({ pronta, url: URL.createObjectURL(blob) })
      } finally {
        await foto.soltar()
      }
    } catch (e) {
      if (e instanceof SemPermissao && origem === 'camera') setSemPermissao(true)
      else toast.error(new FotoInvalida().message)
    } finally {
      setOcupada(false)
    }
  }

  async function guardar() {
    if (!escolhida || ocupada || !dataVale) return
    setOcupada(true)
    try {
      await guardarFoto(escolhida.pronta, { conta, data, pose })
      useUi.setState({ ultimaPose: pose })
      toast.success('Foto guardada neste celular')
      setEscolhida(null)
      aoFechar()
    } catch (e) {
      toast.error(e instanceof SemEspaco ? e.message : 'Não deu para guardar a foto.')
    } finally {
      setOcupada(false)
    }
  }

  const passo = !avisoVisto
    ? 'aviso'
    : escolhida
      ? 'confirmar'
      : ocupada
        ? 'preparando'
        : semPermissao
          ? 'permissao'
          : 'escolher'

  return (
    <Folha
      aberta={aberta}
      aoFechar={fechar}
      titulo={
        {
          aviso: 'Antes da primeira foto',
          confirmar: 'Guardar foto',
          preparando: 'Adicionar foto',
          permissao: 'Câmera sem permissão',
          escolher: 'Adicionar foto',
        }[passo]
      }
    >
      {passo === 'aviso' && (
        <div className="flex flex-col gap-4 pb-2">
          <p className="text-body text-muted-foreground">
            As fotos ficam só neste celular. Se você desinstalar o app ou trocar de celular, elas
            somem. Para não perder, salve uma cópia.
          </p>
          <Button size="lg" onClick={() => useUi.setState({ avisoFotosVisto: true })}>
            Entendi
          </Button>
        </div>
      )}
      {passo === 'escolher' && (
        <ul className="pb-2">
          <OpcaoMenu
            icone={<Camera aria-hidden />}
            texto="Tirar foto"
            onClick={() => void escolher('camera')}
          />
          <OpcaoMenu
            icone={<Images aria-hidden />}
            texto="Escolher da galeria"
            onClick={() => void escolher('galeria')}
          />
        </ul>
      )}
      {passo === 'preparando' && (
        <p
          role="status"
          className="flex min-h-28 items-center justify-center gap-2 pb-2 text-body text-muted-foreground"
        >
          <Loader2 className="size-5 animate-spin" aria-hidden /> Preparando a foto…
        </p>
      )}
      {passo === 'permissao' && (
        <div className="flex flex-col gap-4 pb-2">
          <p className="text-body text-muted-foreground">
            O Bora precisa da câmera para tirar a foto.
          </p>
          <div className="flex flex-col gap-2">
            <Button size="lg" onClick={() => void abrirConfiguracoesDoApp()}>
              <Settings aria-hidden /> Abrir configurações
            </Button>
            <Button size="lg" variant="secondary" onClick={() => void escolher('galeria')}>
              <Images aria-hidden /> Escolher da galeria
            </Button>
          </div>
        </div>
      )}
      {passo === 'confirmar' && escolhida && (
        <form
          className="flex flex-col gap-4 pb-2"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void guardar()
          }}
        >
          <img
            src={escolhida.url}
            alt="Foto escolhida"
            className="max-h-[42dvh] w-full rounded-card bg-card-2 object-contain"
          />
          <PoseEData
            pose={pose}
            data={data}
            hoje={hoje}
            aoMudarPose={setPose}
            aoMudarData={setData}
          />
          <Button type="submit" size="lg" disabled={ocupada || !dataVale} aria-busy={ocupada}>
            {ocupada && <Loader2 className="animate-spin" aria-hidden />}
            Guardar
          </Button>
        </form>
      )}
    </Folha>
  )
}
