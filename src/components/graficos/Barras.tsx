import { useReducedMotion } from 'motion/react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Dica, Legenda, TabelaOculta } from './Legenda'
import { COR, DURACAO_DESENHO, EIXO, larguraEixo, marcasLimpas, type SerieGrafico } from './tema'

export type Item = { rotulo: string } & Record<string, number | string>

interface Props {
  titulo: string
  dados: Item[]
  series: SerieGrafico[]
  formatar: (v: number) => string
  horizontal?: boolean
  meta?: { valor: number; rotulo: string } | null
  altura?: number
  rotuloDica?: (rotulo: string) => string
}

interface ConteudoDica {
  active?: boolean
  label?: string | number
  payload?: readonly { dataKey?: unknown; value?: unknown }[]
}

export function Barras({
  titulo,
  dados,
  series,
  formatar,
  horizontal = false,
  meta,
  altura,
  rotuloDica = (r) => r,
}: Props) {
  const reduzido = useReducedMotion()
  const maximo = Math.max(
    meta?.valor ?? 0,
    ...dados.flatMap((d) =>
      series.map((s) => (typeof d[s.chave] === 'number' ? (d[s.chave] as number) : 0)),
    ),
  )
  const marcas = marcasLimpas(maximo)
  const dominio: [number, number] = [0, marcas[marcas.length - 1]]
  const alturaFinal = altura ?? (horizontal ? Math.max(120, dados.length * 44 + 28) : 180)
  return (
    <figure className="flex flex-col gap-2" aria-label={titulo}>
      <Legenda series={series.map((s) => ({ ...s, linha: false }))} />
      <div style={{ height: alturaFinal }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={dados}
            layout={horizontal ? 'vertical' : 'horizontal'}
            margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
            barGap={2}
            barCategoryGap="24%"
          >
            <CartesianGrid horizontal={!horizontal} vertical={horizontal} stroke={COR.grade} />
            {horizontal ? (
              <>
                <XAxis
                  type="number"
                  {...EIXO}
                  domain={dominio}
                  ticks={marcas}
                  tickFormatter={formatar}
                />
                <YAxis type="category" dataKey="rotulo" {...EIXO} axisLine={false} width={92} />
              </>
            ) : (
              <>
                <XAxis dataKey="rotulo" {...EIXO} minTickGap={8} />
                <YAxis
                  {...EIXO}
                  axisLine={false}
                  width={larguraEixo(marcas.map(formatar))}
                  domain={dominio}
                  ticks={marcas}
                  tickFormatter={formatar}
                />
              </>
            )}
            {meta && (
              <ReferenceLine
                {...(horizontal ? { x: meta.valor } : { y: meta.valor })}
                stroke={COR.meta}
                strokeDasharray="4 4"
                ifOverflow="extendDomain"
                label={{
                  value: meta.rotulo,
                  position: 'insideTopRight',
                  fill: COR.texto,
                  fontSize: 11,
                }}
              />
            )}
            <Tooltip
              cursor={{ fill: 'var(--card-2)' }}
              content={(p: ConteudoDica) =>
                p.active && p.payload?.length ? (
                  <Dica
                    titulo={rotuloDica(String(p.label))}
                    linhas={series.flatMap((s) => {
                      const item = p.payload!.find((x) => x.dataKey === s.chave)
                      return typeof item?.value === 'number'
                        ? [{ nome: s.nome, valor: formatar(item.value), cor: s.cor }]
                        : []
                    })}
                  />
                ) : null
              }
            />
            {series.map((s) => (
              <Bar
                key={s.chave}
                dataKey={s.chave}
                name={s.nome}
                fill={s.cor}
                maxBarSize={24}
                radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
                isAnimationActive={!reduzido}
                animationDuration={DURACAO_DESENHO}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <TabelaOculta
        titulo={titulo}
        colunas={['', ...series.map((s) => s.nome)]}
        linhas={dados.map((d) => [
          rotuloDica(d.rotulo),
          ...series.map((s) =>
            typeof d[s.chave] === 'number' ? formatar(d[s.chave] as number) : '–',
          ),
        ])}
      />
    </figure>
  )
}
