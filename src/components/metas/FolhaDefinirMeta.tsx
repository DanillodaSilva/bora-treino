import { useState } from 'react'
import { toast } from 'sonner'
import { Folha } from '@/components/shared/Folha'
import { Stepper } from '@/components/shared/Stepper'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { salvarMeta } from '@/db/evolucao'
import { AJUSTE_MAX } from '@/dominio/corpoNaSerie'
import { dataCompleta, somarDias, somarMeses } from '@/dominio/datas'
import { PASSO_SEGUNDOS, SEGUNDOS_MAX, SEGUNDOS_MIN } from '@/dominio/formatoSerie'
import {
  ANOS_MAXIMOS,
  DIAS_MINIMOS,
  LIMITES_REPS,
  marcaAtual,
  MAX_METAS,
  metaSugerida,
  serieBateMeta,
  seriesFirmes,
  type HistoricoDaMeta,
} from '@/dominio/metas'
import { CARGA_MAX, PLACAS_MAX } from '@/dominio/unidades'
import type { DataISO, Id, MetaCarga, TipoMeta } from '@/tipos'

interface Props {
  aberta: boolean
  aoFechar: () => void
  exercicio: { chave: string; nome: string; linha: string }
  academiaId: Id | null
  meta: MetaCarga | null
  tipo: TipoMeta
  historico: HistoricoDaMeta
  hoje: DataISO
  incrementoKg: number
  ajusteKg: number
}

export function FolhaDefinirMeta(props: Props) {
  return (
    <Folha
      aberta={props.aberta}
      aoFechar={props.aoFechar}
      titulo="Definir meta"
      descricao={props.exercicio.nome}
    >
      {props.aberta && <Formulario {...props} />}
    </Folha>
  )
}

const CAMPO: Record<TipoMeta, { rotulo: string; min: number; max: number }> = {
  carga: { rotulo: 'Carga (kg)', min: 0.5, max: CARGA_MAX },
  placa: { rotulo: 'Placas', min: 1, max: PLACAS_MAX },
  corpo: { rotulo: 'Lastro ou ajuda (kg)', min: -AJUSTE_MAX, max: AJUSTE_MAX },
  tempo: { rotulo: 'Segundos', min: SEGUNDOS_MIN, max: SEGUNDOS_MAX },
}

function Formulario({
  aoFechar,
  exercicio: { chave, nome, linha },
  academiaId,
  meta,
  tipo,
  historico,
  hoje,
  incrementoKg,
  ajusteKg,
}: Props) {
  const [inicial] = useState(() => {
    if (meta?.tipo === tipo) return meta
    const base = { chave: linha, tipo, alvo: tipo === 'corpo' ? ajusteKg : 0, reps: 1 }
    return metaSugerida(tipo, marcaAtual(historico, base, hoje), incrementoKg, ajusteKg)
  })
  const [alvo, setAlvo] = useState<number | null>(inicial.alvo)
  const [reps, setReps] = useState<number | null>(inicial.reps)
  const [ate, setAte] = useState(meta?.ate ?? '')
  const [salvando, setSalvando] = useState(false)

  const campo = CAMPO[tipo]
  const comReps = tipo !== 'tempo'
  const primeira = somarDias(hoje, DIAS_MINIMOS)
  const ultima = somarMeses(hoje, ANOS_MAXIMOS * 12)
  const dataOk = !ate || ate === meta?.ate || (ate >= primeira && ate <= ultima)
  const completa = alvo !== null && (!comReps || reps !== null)
  const jaFez =
    completa &&
    seriesFirmes(historico, linha).some((s) =>
      serieBateMeta(s, { tipo, alvo, reps: comReps ? reps : null }),
    )

  async function salvar() {
    if (!completa || jaFez || !dataOk || salvando) return
    setSalvando(true)
    const nova = { nome, tipo, alvo, reps: comReps ? reps : null, ate: ate || null, academiaId }
    const inicio = marcaAtual(historico, { ...nova, chave: linha }, hoje)
    const resultado = await salvarMeta({ ...nova, chave, inicio })
    aoFechar()
    if (resultado === 'salva') toast.success('Meta salva')
    else toast(`Você já tem ${MAX_METAS} metas. Bata ou apague uma para criar outra.`)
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
      <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2">
        <Stepper
          rotulo={campo.rotulo}
          valor={alvo}
          passo={tipo === 'tempo' ? PASSO_SEGUNDOS : tipo === 'placa' ? 1 : incrementoKg || 2.5}
          min={campo.min}
          max={campo.max}
          decimal={tipo === 'carga' || tipo === 'corpo'}
          aoMudar={setAlvo}
        />
        {comReps && (
          <Stepper
            rotulo="Repetições"
            valor={reps}
            passo={1}
            min={1}
            max={LIMITES_REPS[tipo]}
            aoMudar={setReps}
          />
        )}
      </div>
      {tipo === 'corpo' && (
        <p className="-mt-2 text-label text-muted-foreground">
          Negativo é ajuda do elástico ou da máquina.
        </p>
      )}
      <p role="status" className="-mt-2 text-label text-perigo empty:hidden">
        {jaFez && 'Você já fez isso. Escolha um alvo maior.'}
      </p>
      <label className="flex flex-col gap-1.5">
        <span className="text-label">
          Até quando? <span className="text-muted-foreground">(opcional)</span>
        </span>
        <Input
          type="date"
          name="meta-ate"
          autoComplete="off"
          value={ate}
          min={primeira}
          max={ultima}
          aria-invalid={!dataOk}
          onChange={(e) => setAte(e.target.value)}
          className="h-12 rounded-campo text-body"
        />
        {!dataOk && (
          <span role="alert" className="text-label text-perigo">
            Escolha uma data entre {dataCompleta(primeira)} e {dataCompleta(ultima)}.
          </span>
        )}
      </label>
      <Button type="submit" disabled={!completa || jaFez || !dataOk || salvando}>
        Salvar meta
      </Button>
    </form>
  )
}
