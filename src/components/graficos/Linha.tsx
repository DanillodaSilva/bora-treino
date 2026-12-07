import { useReducedMotion } from 'motion/react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { dataCurta } from '@/dominio/datas'
import { Dica, Legenda, TabelaOculta } from './Legenda'
import { COR, DURACAO_DESENHO, EIXO, type SerieGrafico } from './tema'

export type Ponto = { data: string } & Record<string, number | string | null>

interface Props {
  titulo: string
  dados: Ponto[]
  series: SerieGrafico[]
  formatar: (v: number) => string
  meta?: { valor: number; rotulo: string } | null
  altura?: number
}

interface ConteudoDica {
  active?: boolean
  label?: string | number
  payload?: readonly { dataKey?: unknown; value?: unknown }[]
}

export function Linha({ titulo, dados, series, formatar, meta, altura = 200 }: Props) {
  const reduzido = useReducedMotion()
  const comPontos = dados.length <= 24
  return (
    <figure className="flex flex-col gap-2" aria-label={titulo}>
      <Legenda series={series} />
      <div style={{ height: altura }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={dados} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={COR.grade} />
            <XAxis
              dataKey="data"
              {...EIXO}
              tickFormatter={(d: string) => dataCurta(d)}
              minTickGap={24}
            />
            <YAxis
              {...EIXO}
              axisLine={false}
              width={44}
              domain={['auto', 'auto']}
              tickFormatter={(v: number) => formatar(v)}
            />
            {meta && (
              <ReferenceLine
                y={meta.valor}
                stroke={COR.meta}
                strokeDasharray="4 4"
                ifOverflow="extendDomain"
                label={{
                  value: meta.rotulo,
                  position: 'insideBottomLeft',
                  fill: COR.texto,
                  fontSize: 11,
                }}
              />
            )}
            <Tooltip
              cursor={{ stroke: COR.grade, strokeWidth: 1 }}
              content={(p: ConteudoDica) =>
                p.active && p.payload?.length ? (
                  <Dica
                    titulo={dataCurta(String(p.label))}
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
              <Line
                key={s.chave}
                type="monotone"
                dataKey={s.chave}
                name={s.nome}
                stroke={s.linha === false ? 'none' : s.cor}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                connectNulls
                dot={
                  (s.pontos ?? (s.linha !== false && comPontos))
                    ? { r: 4, fill: s.cor, stroke: COR.superficie, strokeWidth: 2 }
                    : false
                }
                activeDot={{ r: 6, fill: s.cor, stroke: COR.superficie, strokeWidth: 2 }}
                isAnimationActive={!reduzido}
                animationDuration={DURACAO_DESENHO}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <TabelaOculta
        titulo={titulo}
        colunas={['Data', ...series.map((s) => s.nome)]}
        linhas={dados.map((d) => [
          dataCurta(d.data),
          ...series.map((s) =>
            typeof d[s.chave] === 'number' ? formatar(d[s.chave] as number) : '–',
          ),
        ])}
      />
    </figure>
  )
}
