import { Columns2, ImageOff, Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useFotos } from '@/app/useFotos'
import { FolhaAdicionarFoto } from '@/components/fotos/FolhaAdicionarFoto'
import { FotoAberta } from '@/components/fotos/FotoAberta'
import { GradeDeFotos } from '@/components/fotos/GradeDeFotos'
import { Segmentado } from '@/components/shared/Segmentado'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Vazio } from '@/components/shared/Vazio'
import { Button } from '@/components/ui/button'
import { usePesagens } from '@/db/consultas'
import { hojeISO, nomeMes } from '@/dominio/datas'
import { fotosPorMes, POSES, posesParaComparar } from '@/dominio/fotos'
import { useAgora } from '@/lib/useAgora'
import type { Pose } from '@/tipos'

type Filtro = Pose | 'todas'

const FILTROS: { valor: Filtro; rotulo: string }[] = [{ valor: 'todas', rotulo: 'Todas' }, ...POSES]

export default function Fotos() {
  const navigate = useNavigate()
  const hoje = hojeISO(useAgora())
  const fotos = useFotos()
  const pesagens = usePesagens()
  const [busca, setBusca] = useSearchParams()
  const [adicionando, setAdicionando] = useState(false)

  if (!fotos || !pesagens) return <main className="min-h-dvh bg-background" aria-busy="true" />

  const voltar = () => (history.length > 1 ? navigate(-1) : navigate('/corpo'))
  const filtro = FILTROS.find((f) => f.valor === busca.get('pose'))?.valor ?? 'todas'
  const visiveis = filtro === 'todas' ? fotos : fotos.filter((f) => f.pose === filtro)
  const comparaveis = posesParaComparar(visiveis)
  const aberta = fotos.find((f) => f.id === busca.get('foto')) ?? null
  const irPara = (pose: Filtro, foto: string | null) =>
    setBusca({ ...(pose !== 'todas' && { pose }), ...(foto && { foto }) }, { replace: true })
  const abrir = (foto: string | null) => irPara(filtro, foto)

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-32">
      <TopoPilha titulo="Fotos de evolução" aoVoltar={voltar} />
      <div className="mt-2 flex flex-col gap-4">
        {fotos.length > 0 && (
          <Segmentado
            rotulo="Filtrar por pose"
            opcoes={FILTROS}
            valor={filtro}
            aoMudar={(pose) => irPara(pose, null)}
          />
        )}
        {comparaveis.length > 0 && (
          <Button
            variant="secondary"
            onClick={() => navigate(`/corpo/fotos/comparar?pose=${comparaveis[0]}`)}
          >
            <Columns2 aria-hidden /> Comparar
          </Button>
        )}
        {visiveis.length ? (
          fotosPorMes(visiveis).map(({ mes, fotos: doMes }) => (
            <section key={mes} aria-labelledby={`mes-${mes}`}>
              <h2 id={`mes-${mes}`} className="mb-2 text-heading">
                {nomeMes(mes)}
              </h2>
              <GradeDeFotos fotos={doMes} aoTocar={(f) => abrir(f.id)} />
            </section>
          ))
        ) : (
          <div className="cartao">
            <Vazio
              titulo={fotos.length ? 'Nenhuma foto nesta pose' : 'Nenhuma foto ainda'}
              texto={
                fotos.length
                  ? undefined
                  : 'Se quiser, guarde fotos para comparar depois. Elas ficam só neste celular.'
              }
              icone={<ImageOff className="size-8" aria-hidden />}
            />
          </div>
        )}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 bg-background/90 px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] backdrop-blur-md">
        <Button
          size="lg"
          className="mx-auto flex w-full max-w-lg"
          onClick={() => setAdicionando(true)}
        >
          <Plus aria-hidden /> Adicionar foto
        </Button>
      </div>
      <FolhaAdicionarFoto aberta={adicionando} hoje={hoje} aoFechar={() => setAdicionando(false)} />
      <FotoAberta foto={aberta} pesagens={pesagens} hoje={hoje} aoFechar={() => abrir(null)} />
    </main>
  )
}
