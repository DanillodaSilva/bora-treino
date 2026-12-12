import { useUltimaPesagem } from '@/db/consultas'
import { cargaDoCorpo, PCT_MAX, PCT_MIN, pctDoCorpo } from '@/dominio/corpoNaSerie'
import { fmtCarga, fmtPeso } from '@/dominio/formatos'
import { KG, KG_POR_PLACA_MAX, unidadeDaCarga } from '@/dominio/unidades'
import type { ConfigUnidade, Unidade } from '@/tipos'
import { Segmentado } from './Segmentado'
import { Stepper } from './Stepper'

const OPCOES: { valor: Unidade; rotulo: string }[] = [
  { valor: 'kg', rotulo: 'Quilos' },
  { valor: 'placa', rotulo: 'Placas' },
  { valor: 'corpo', rotulo: 'Peso do corpo' },
]

export const PESO_MIN = 25
export const PESO_MAX = 350

export function configFinal(config: ConfigUnidade, nome: string, tempo = false): ConfigUnidade {
  const { unidade, kgPorPlaca, pctCorpo } = unidadeDaCarga(config, tempo)
  if (unidade === 'corpo') {
    return { unidade, kgPorPlaca: null, pctCorpo: pctCorpo ?? pctDoCorpo(nome) }
  }
  return unidade === 'placa' ? { unidade, kgPorPlaca: kgPorPlaca || null } : KG
}

interface Props {
  config: ConfigUnidade
  nome: string
  tempo?: boolean
  pesoHojeKg?: number | null
  aoMudarPeso?: (kg: number | null) => void
  aoMudar: (config: ConfigUnidade) => void
}

export function CamposUnidade({
  config,
  nome,
  tempo = false,
  pesoHojeKg = null,
  aoMudarPeso,
  aoMudar,
}: Props) {
  const { unidade } = unidadeDaCarga(config, tempo)
  return (
    <div className="flex flex-col gap-2">
      <span className="text-label" aria-hidden>
        Carga em
      </span>
      <Segmentado
        rotulo="Carga em"
        opcoes={tempo ? OPCOES.filter((o) => o.valor !== 'corpo') : OPCOES}
        valor={unidade}
        aoMudar={(nova) => aoMudar({ ...config, unidade: nova })}
      />
      {unidade === 'placa' && (
        <>
          <Stepper
            rotulo="Cada placa (kg, opcional)"
            valor={config.kgPorPlaca}
            aoMudar={(kgPorPlaca) => aoMudar({ ...config, kgPorPlaca })}
            passo={0.5}
            min={0}
            max={KG_POR_PLACA_MAX}
            decimal
            inicial={5}
          />
          <p className="text-label text-muted-foreground">
            {config.kgPorPlaca
              ? 'Com o peso da placa, este exercício entra no volume e nos recordes.'
              : 'Sem o peso da placa, o gráfico deste exercício fica em placas e ele não entra na soma de kg.'}
          </p>
        </>
      )}
      {unidade === 'corpo' && (
        <CamposCorpo
          pctCorpo={config.pctCorpo ?? pctDoCorpo(nome)}
          aoMudarPct={(pctCorpo) => aoMudar({ ...config, pctCorpo })}
          pesoHojeKg={pesoHojeKg}
          aoMudarPeso={aoMudarPeso}
        />
      )}
    </div>
  )
}

function CamposCorpo({
  pctCorpo,
  aoMudarPct,
  pesoHojeKg,
  aoMudarPeso,
}: {
  pctCorpo: number
  aoMudarPct: (pct: number) => void
  pesoHojeKg: number | null
  aoMudarPeso?: (kg: number | null) => void
}) {
  const pesagem = useUltimaPesagem()
  const peso = pesagem?.pesoKg ?? pesoHojeKg
  const conta = cargaDoCorpo(peso, pctCorpo, 0).corpoKg
  const frases = [
    pesagem && `Usa a sua última pesagem: ${fmtPeso(pesagem.pesoKg)}.`,
    conta !== null && `Este exercício conta ${fmtCarga(conta)} por repetição.`,
  ].filter(Boolean)
  return (
    <>
      <Stepper
        rotulo="Quanto do seu peso (%)"
        valor={pctCorpo}
        aoMudar={(v) => v !== null && aoMudarPct(v)}
        passo={5}
        min={PCT_MIN}
        max={PCT_MAX}
      />
      {pesagem === null && aoMudarPeso && (
        <Stepper
          rotulo="Seu peso hoje (kg)"
          valor={pesoHojeKg}
          aoMudar={aoMudarPeso}
          passo={0.5}
          min={PESO_MIN}
          max={PESO_MAX}
          decimal
          inicial={70}
        />
      )}
      {frases.length > 0 && (
        <p className="tabular text-label text-muted-foreground">{frases.join(' ')}</p>
      )}
    </>
  )
}
