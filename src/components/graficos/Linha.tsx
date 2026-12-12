import { useReducedMotion } from 'motion/react'
import { useMemo } from 'react'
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
import { COR, DURACAO_DESENHO, EIXO, larguraEixo, marcasLimpas, type SerieGrafico } from './tema'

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
  payload?: readonly { dataKey?: unknown; value?: unknown; payload?: { detalhe?: string } }[]
}

const DIA_MS = 86_400_000

const comDetalhe = (data: string, detalhe: unknown) => (detalhe ? `${data} · ${detalhe}` : data)
const paraTempo = (data: string) => Date.parse(`${data}T00:00:00Z`)
const paraData = (t: number) => new Date(t).toISOString().slice(0, 10)

function marcasDeTempo(tempos: number[], alvo = 4): number[] {
  if (tempos.length <= alvo) return tempos
  const passo = (tempos.length - 1) / (alvo - 1)
  return Array.from({ length: alvo }, (_, i) => tempos[Math.round(i * passo)])
}

export function Linha({ titulo, dados, series, formatar, meta, altura = 200 }: Props) {
  const reduzido = useReducedMotion()
  const comPontos = dados.length <= 24
  const denso = dados.length > 60
  const comTempo = useMemo(() => dados.map((d) => ({ ...d, t: paraTempo(d.data) })), [dados])
  const tempos = comTempo.map((d) => d.t)
  const inicio = tempos.length ? Math.min(...tempos) : 0
  const fim = tempos.length ? Math.max(...tempos) : 0
  const folga = fim === inicio ? DIA_MS : 0
  const valores = dados.flatMap((d) =>
    series.flatMap((s) => (typeof d[s.chave] === 'number' ? [d[s.chave] as number] : [])),
  )
  if (meta) valores.push(meta.valor)
  const topo = marcasLimpas(Math.max(0, ...valores)).at(-1) ?? 0
  const largura = larguraEixo([topo, ...valores].map((v) => formatar(v)))
  return (
    <figure className="flex flex-col gap-2" aria-label={titulo}>
      <Legenda series={series} />
      <div style={{ height: altura }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={comTempo} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={COR.grade} />
            <XAxis
              dataKey="t"
              type="number"
              scale="time"
              domain={[inicio - folga, fim + folga]}
              ticks={marcasDeTempo(tempos)}
              {...EIXO}
              tickFormatter={(t: number) => dataCurta(paraData(t))}
              minTickGap={24}
            />
            <YAxis
              {...EIXO}
              axisLine={false}
              width={largura}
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
                    titulo={comDetalhe(
                      dataCurta(paraData(Number(p.label))),
                      p.payload[0].payload?.detalhe,
                    )}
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
                    ? denso
                      ? { r: 1.5, fill: s.cor, stroke: 'none' }
                      : { r: 4, fill: s.cor, stroke: COR.superficie, strokeWidth: 2 }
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
          comDetalhe(dataCurta(d.data), d.detalhe),
          ...series.map((s) =>
            typeof d[s.chave] === 'number' ? formatar(d[s.chave] as number) : '–',
          ),
        ])}
      />
    </figure>
  )
}
