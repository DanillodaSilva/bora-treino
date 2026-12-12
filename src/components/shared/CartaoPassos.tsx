import { Footprints } from 'lucide-react'
import { Barras } from '@/components/graficos/Barras'
import { COR } from '@/components/graficos/tema'
import { usePassos } from '@/db/consultas'
import { dataPorExtenso, diaMes, diaSemana, NOMES_DIAS } from '@/dominio/datas'
import { fmtInteiro } from '@/dominio/formatos'
import { mediaDePassos, semanaDePassos } from '@/dominio/saude'
import type { DataISO } from '@/tipos'

export function CartaoPassos({ hoje }: { hoje: DataISO }) {
  const passos = usePassos()
  if (!passos) return null
  const dias = semanaDePassos(passos, hoje)
  const doDia = dias.at(-1)!.total
  const vazio = dias.every((d) => d.total === 0)
  const rotulos = new Map(dias.map((d) => [NOMES_DIAS[diaSemana(d.data)].curto, d.data]))
  return (
    <section className="cartao flex flex-col gap-2 p-3" aria-labelledby="titulo-passos">
      <h2 id="titulo-passos" className="flex items-center gap-2 px-1 text-heading">
        <Footprints className="size-5 text-accent-text" aria-hidden /> Passos
      </h2>
      {vazio ? (
        <p className="px-1 pb-1 text-body text-muted-foreground">Sem passos registrados</p>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-1">
            <p className="tabular text-title">
              {fmtInteiro(doDia)} <span className="text-body font-semibold">passos hoje</span>
            </p>
            <p className="tabular text-label text-muted-foreground">
              Média de 7 dias: {fmtInteiro(mediaDePassos(dias))}
            </p>
          </div>
          <Barras
            titulo="Passos nos últimos 7 dias"
            dados={dias.map((d) => ({
              rotulo: NOMES_DIAS[diaSemana(d.data)].curto,
              passos: d.total,
            }))}
            series={[{ chave: 'passos', nome: 'Passos', cor: COR.serie1 }]}
            formatar={fmtInteiro}
            altura={150}
            rotuloDica={(r) => {
              const data = rotulos.get(r)
              return data ? `${dataPorExtenso(data).split(',')[0]}, ${diaMes(data)}` : r
            }}
          />
        </>
      )}
    </section>
  )
}
