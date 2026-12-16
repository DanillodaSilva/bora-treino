import { useLiveQuery } from 'dexie-react-hooks'
import { Check } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { ChaveCargaPorAcademia } from '@/components/academias/ChaveCargaPorAcademia'
import { CamposUnidade, configFinal } from '@/components/shared/CamposUnidade'
import { Folha } from '@/components/shared/Folha'
import { Segmentado } from '@/components/shared/Segmentado'
import { Button } from '@/components/ui/button'
import {
  diferencaDasAntigas,
  seriesFeitasDaChave,
  type DiferencaDasAntigas,
} from '@/db/comoRegistrar'
import { useUltimaPesagem } from '@/db/consultas'
import { antigasEmRepeticoes, antigasSemCorpo, type EscolhaRegistro } from '@/dominio/comoRegistrar'
import { fmtCarga, fmtInteiro, fmtVariacao } from '@/dominio/formatos'
import { cn } from '@/lib/utils'
import type { ConfigUnidade, TipoSerie } from '@/tipos'

interface Props {
  aberta: boolean
  nome: string
  chave: string
  config: ConfigUnidade
  tempo: boolean
  aoFechar: () => void
  aoSalvar: (escolha: EscolhaRegistro) => Promise<void>
}

export function FolhaRegistro(props: Props) {
  return (
    <Folha
      aberta={props.aberta}
      aoFechar={props.aoFechar}
      titulo="Como registrar"
      descricao={props.nome}
    >
      {props.aberta && <Formulario {...props} />}
    </Folha>
  )
}

const CONTAR: { valor: TipoSerie; rotulo: string }[] = [
  { valor: 'reps', rotulo: 'Repetições' },
  { valor: 'tempo', rotulo: 'Tempo' },
]

const ANOTADO: { valor: 'lastro' | 'peso'; rotulo: string }[] = [
  { valor: 'lastro', rotulo: 'Lastro' },
  { valor: 'peso', rotulo: 'O meu peso' },
]

function Formulario({ nome, chave, aoFechar, aoSalvar, ...inicial }: Props) {
  const [tempo, setTempo] = useState(inicial.tempo)
  const [config, setConfig] = useState(inicial.config)
  const [pesoHojeKg, setPesoHojeKg] = useState<number | null>(null)
  const [marcada, setMarcada] = useState(false)
  const [anotado, setAnotado] = useState<'lastro' | 'peso' | null>(null)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const pesagem = useUltimaPesagem()
  const feitas = useLiveQuery(() => seriesFeitasDaChave(chave), [chave])

  const final = configFinal(config, nome, tempo)
  const corpo = final.unidade === 'corpo'
  const antigas = !feitas
    ? []
    : tempo
      ? antigasEmRepeticoes(feitas)
      : corpo
        ? antigasSemCorpo(feitas)
        : []
  const comCarga = corpo ? antigas.findLast((s) => (s.cargaKg ?? 0) > 0) : undefined
  const recalcular = marcada && antigas.length > 0
  const faltaPeso = corpo && pesagem === null && pesoHojeKg === null

  const escolha: EscolhaRegistro = {
    tempo,
    config: final,
    pesoHojeKg: corpo && pesagem === null ? pesoHojeKg : null,
    antigas: recalcular && corpo ? (comCarga ? anotado : 'peso') : null,
    repsEramSegundos: recalcular && tempo,
  }
  const pronta = recalcular && (tempo || (escolha.antigas !== null && !faltaPeso))

  async function salvar() {
    if (faltaPeso && recalcular) return setErro('Diga o seu peso hoje para recalcular.')
    if (recalcular && corpo && !escolha.antigas) return setErro('Escolha o que era a carga.')
    setSalvando(true)
    await aoSalvar(escolha)
    aoFechar()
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
      <div className="flex flex-col gap-2">
        <span className="text-label" aria-hidden>
          Contar
        </span>
        <Segmentado
          rotulo="Contar"
          opcoes={CONTAR}
          valor={tempo ? 'tempo' : 'reps'}
          aoMudar={(v) => {
            setTempo(v === 'tempo')
            setMarcada(false)
            setErro('')
          }}
        />
      </div>
      <CamposUnidade
        config={config}
        nome={nome}
        tempo={tempo}
        pesoHojeKg={pesoHojeKg}
        aoMudarPeso={(kg) => {
          setPesoHojeKg(kg)
          setErro('')
        }}
        aoMudar={(nova) => {
          if (nova.unidade !== config.unidade) setMarcada(false)
          setConfig(nova)
          setErro('')
        }}
      />
      {antigas.length > 0 && (
        <div className="flex flex-col gap-2 rounded-campo bg-card-2 p-3">
          <Caixa
            marcada={marcada}
            texto={textoDaCaixa(tempo, antigas.length)}
            aoMudar={(v) => {
              setMarcada(v)
              setErro('')
            }}
          />
          {recalcular && comCarga && (
            <>
              <p className="text-label">
                Nessas séries você anotou carga (ex.: {fmtCarga(comCarga.cargaKg ?? 0)}). O que era?
              </p>
              <Escolha
                valor={anotado}
                aoMudar={(v) => {
                  setAnotado(v)
                  setErro('')
                }}
              />
            </>
          )}
          {pronta && <Diferenca chave={chave} escolha={escolha} />}
        </div>
      )}
      <ChaveCargaPorAcademia chave={chave} />
      <p className="text-label text-muted-foreground">
        Vale para este exercício em todos os treinos. O que você já anotou não muda
        {antigas.length > 0 ? ', a não ser que você marque a caixa.' : '.'}
      </p>
      {erro && (
        <p role="alert" className="text-label text-perigo">
          {erro}
        </p>
      )}
      <Button type="submit" disabled={salvando || !feitas}>
        Salvar
      </Button>
    </form>
  )
}

function textoDaCaixa(tempo: boolean, n: number): string {
  const series = n === 1 ? '1 série' : `${fmtInteiro(n)} séries`
  if (tempo) return `As repetições antigas eram segundos (${series})`
  return `Recalcular ${series} ${n === 1 ? 'antiga' : 'antigas'}`
}

function Caixa({
  marcada,
  texto,
  aoMudar,
}: {
  marcada: boolean
  texto: string
  aoMudar: (marcada: boolean) => void
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={marcada}
      onClick={() => aoMudar(!marcada)}
      className="flex min-h-12 items-center gap-3 rounded-campo text-left text-body outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        className={cn(
          'flex size-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors',
          marcada ? 'border-primary bg-primary' : 'border-input',
        )}
        aria-hidden
      >
        {marcada && <Check className="size-4 text-primary-foreground" strokeWidth={3} />}
      </span>
      {texto}
    </button>
  )
}

function Escolha({
  valor,
  aoMudar,
}: {
  valor: 'lastro' | 'peso' | null
  aoMudar: (valor: 'lastro' | 'peso') => void
}) {
  const grupo = useId()
  return (
    <div role="radiogroup" aria-label="O que era a carga" className="grid grid-cols-2 gap-2">
      {ANOTADO.map((o) => (
        <label
          key={o.valor}
          className={cn(
            'flex min-h-12 items-center justify-center rounded-campo border px-2 text-label transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring',
            valor === o.valor
              ? 'border-primary bg-primary/14 font-semibold text-foreground'
              : 'border-input bg-card text-muted-foreground',
          )}
        >
          <input
            type="radio"
            name={grupo}
            className="sr-only"
            checked={valor === o.valor}
            onChange={() => aoMudar(o.valor)}
          />
          {o.rotulo}
        </label>
      ))}
    </div>
  )
}

function Diferenca({ chave, escolha }: { chave: string; escolha: EscolhaRegistro }) {
  const assinatura = JSON.stringify(escolha)
  const [lida, setLida] = useState<{ de: string; valor: DiferencaDasAntigas } | null>(null)
  useEffect(() => {
    let vivo = true
    void diferencaDasAntigas(chave, JSON.parse(assinatura) as EscolhaRegistro).then((valor) => {
      if (vivo) setLida({ de: assinatura, valor })
    })
    return () => {
      vivo = false
    }
  }, [chave, assinatura])
  if (lida?.de !== assinatura) {
    return <p className="text-label text-muted-foreground">Calculando…</p>
  }
  const { volumeKg, xp, moedas } = lida.valor
  return (
    <ul className="tabular flex flex-col gap-0.5 text-label" aria-live="polite">
      <li>Volume total: {comSinal(volumeKg)} kg</li>
      {xp !== 0 && <li>XP: {comSinal(xp)}</li>}
      {moedas !== 0 && <li>Moedas: {comSinal(moedas)}</li>}
    </ul>
  )
}

function comSinal(n: number): string {
  return fmtVariacao(n, 0)
}
