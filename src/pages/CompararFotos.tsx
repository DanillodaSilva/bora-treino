import { Columns2, Replace } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useFotos } from '@/app/useFotos'
import { Deslizar } from '@/components/fotos/Deslizar'
import { GradeDeFotos } from '@/components/fotos/GradeDeFotos'
import { ImagemDaFoto } from '@/components/fotos/ImagemDaFoto'
import { Folha } from '@/components/shared/Folha'
import { Segmentado } from '@/components/shared/Segmentado'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Vazio } from '@/components/shared/Vazio'
import { Button } from '@/components/ui/button'
import { usePesagens } from '@/db/consultas'
import { dataCompleta } from '@/dominio/datas'
import {
  NOME_DA_POSE,
  parDaPose,
  posesParaComparar,
  textoDoPeso,
  textoEntreDatas,
} from '@/dominio/fotos'
import type { Foto, Id, Pesagem } from '@/tipos'

type Modo = 'lado' | 'deslizar'
type Lado = 0 | 1

const MODOS: { valor: Modo; rotulo: string }[] = [
  { valor: 'lado', rotulo: 'Lado a lado' },
  { valor: 'deslizar', rotulo: 'Deslizar' },
]
const LADOS = [
  { lado: 0, nome: 'primeira' },
  { lado: 1, nome: 'segunda' },
] as const

export default function CompararFotos() {
  const navigate = useNavigate()
  const fotos = useFotos()
  const pesagens = usePesagens()
  const [busca, setBusca] = useSearchParams()
  const [modo, setModo] = useState<Modo>('lado')
  const [trocas, setTrocas] = useState<Partial<Record<Lado, Id>>>({})
  const [trocando, setTrocando] = useState<Lado | null>(null)

  if (!fotos || !pesagens) return <main className="min-h-dvh bg-background" aria-busy="true" />

  const poses = posesParaComparar(fotos)
  const pose = poses.find((p) => p === busca.get('pose')) ?? poses[0]
  const daPose = fotos.filter((f) => f.pose === pose)
  const padrao = pose && parDaPose(fotos, pose)
  const doLado = (lado: Lado, inicial: Foto) => daPose.find((f) => f.id === trocas[lado]) ?? inicial
  const par = padrao && ([doLado(0, padrao[0]), doLado(1, padrao[1])] as const)
  const voltar = () => (history.length > 1 ? navigate(-1) : navigate('/corpo/fotos'))

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-10">
      <TopoPilha titulo="Comparar fotos" aoVoltar={voltar} />
      {!par ? (
        <div className="cartao mt-2">
          <Vazio
            titulo="Faltam fotos para comparar"
            texto="Guarde 2 fotos na mesma pose para comparar."
            icone={<Columns2 className="size-8" aria-hidden />}
          />
        </div>
      ) : (
        <div className="mt-2 flex flex-col gap-3">
          {poses.length > 1 && (
            <Segmentado
              rotulo="Pose"
              opcoes={poses.map((valor) => ({ valor, rotulo: NOME_DA_POSE[valor] }))}
              valor={pose}
              aoMudar={(nova) => {
                setTrocas({})
                setBusca({ pose: nova }, { replace: true })
              }}
            />
          )}
          <Segmentado rotulo="Modo" opcoes={MODOS} valor={modo} aoMudar={setModo} />
          {modo === 'lado' ? (
            <div className="grid grid-cols-2 gap-2">
              {LADOS.map(({ lado }) => (
                <ImagemDaFoto
                  key={lado}
                  foto={par[lado]}
                  className="aspect-[3/4] w-full rounded-card bg-black object-contain"
                />
              ))}
            </div>
          ) : (
            <Deslizar antes={par[0]} depois={par[1]} />
          )}
          <p className="text-center text-body font-semibold" aria-live="polite">
            {textoEntreDatas(par[0].data, par[1].data)}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {LADOS.map(({ lado, nome }) => (
              <Legenda
                key={lado}
                foto={par[lado]}
                pesagens={pesagens}
                nome={nome}
                aoTrocar={() => setTrocando(lado)}
              />
            ))}
          </div>
        </div>
      )}
      <Folha
        aberta={trocando !== null}
        aoFechar={() => setTrocando(null)}
        titulo={`Trocar a ${LADOS[trocando ?? 0].nome} foto`}
      >
        <div className="pb-2">
          <GradeDeFotos
            fotos={daPose}
            marcada={trocando !== null && par ? par[trocando].id : null}
            legenda={(f) => dataCompleta(f.data)}
            aoTocar={(f) => {
              if (trocando !== null) setTrocas({ ...trocas, [trocando]: f.id })
              setTrocando(null)
            }}
          />
        </div>
      </Folha>
    </main>
  )
}

function Legenda({
  foto,
  pesagens,
  nome,
  aoTrocar,
}: {
  foto: Foto
  pesagens: Pesagem[]
  nome: string
  aoTrocar: () => void
}) {
  return (
    <div className="cartao flex flex-col gap-1 p-3 text-center">
      <p className="tabular text-body font-semibold">{dataCompleta(foto.data)}</p>
      <p className="tabular text-label text-muted-foreground">
        {textoDoPeso(pesagens, foto.data) ?? 'Sem pesagem perto'}
      </p>
      <Button
        variant="ghost"
        className="mt-auto text-accent-text"
        aria-label={`Trocar a ${nome} foto`}
        onClick={aoTrocar}
      >
        <Replace aria-hidden /> Trocar
      </Button>
    </div>
  )
}
