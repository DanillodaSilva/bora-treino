import { useState, type KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'
import { KG_POR_PLACA_MAX } from '@/dominio/unidades'
import { cn } from '@/lib/utils'
import type { ConfigUnidade, Unidade } from '@/tipos'
import { Folha } from './Folha'
import { Stepper } from './Stepper'

const OPCOES: { valor: Unidade; rotulo: string }[] = [
  { valor: 'kg', rotulo: 'Quilos (kg)' },
  { valor: 'placa', rotulo: 'Placas' },
]

export function configFinal(config: ConfigUnidade): ConfigUnidade {
  return {
    unidade: config.unidade,
    kgPorPlaca: config.unidade === 'placa' && config.kgPorPlaca ? config.kgPorPlaca : null,
  }
}

export function CamposUnidade({
  config,
  aoMudar,
}: {
  config: ConfigUnidade
  aoMudar: (config: ConfigUnidade) => void
}) {
  function setas(e: KeyboardEvent<HTMLDivElement>) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    const nova = config.unidade === 'kg' ? 'placa' : 'kg'
    aoMudar({ ...config, unidade: nova })
    e.currentTarget.querySelector<HTMLButtonElement>(`[data-unidade="${nova}"]`)?.focus()
  }

  return (
    <div className="flex flex-col gap-2">
      <span id="rotulo-unidade" className="text-label">
        Carga em
      </span>
      <div
        role="radiogroup"
        aria-labelledby="rotulo-unidade"
        onKeyDown={setas}
        className="grid grid-cols-2 gap-1 rounded-botao bg-card-2 p-1"
      >
        {OPCOES.map(({ valor, rotulo }) => (
          <button
            key={valor}
            type="button"
            role="radio"
            data-unidade={valor}
            aria-checked={config.unidade === valor}
            tabIndex={config.unidade === valor ? 0 : -1}
            onClick={() => aoMudar({ ...config, unidade: valor })}
            className={cn(
              'flex min-h-12 items-center justify-center rounded-campo px-2 text-label transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
              config.unidade === valor
                ? 'bg-card font-semibold text-foreground shadow-sm'
                : 'text-muted-foreground',
            )}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {config.unidade === 'placa' && (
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
    </div>
  )
}

export function FolhaUnidade(props: {
  aberta: boolean
  nome: string
  config: ConfigUnidade
  aoFechar: () => void
  aoSalvar: (config: ConfigUnidade) => Promise<void>
}) {
  return (
    <Folha
      aberta={props.aberta}
      aoFechar={props.aoFechar}
      titulo="Carga em kg ou placas"
      descricao={props.nome}
    >
      {props.aberta && <FormUnidade {...props} />}
    </Folha>
  )
}

function FormUnidade(props: {
  config: ConfigUnidade
  aoFechar: () => void
  aoSalvar: (config: ConfigUnidade) => Promise<void>
}) {
  const [config, setConfig] = useState<ConfigUnidade>(props.config)
  return (
    <form
      className="flex flex-col gap-4 pb-2"
      onSubmit={async (e) => {
        e.preventDefault()
        await props.aoSalvar(configFinal(config))
        props.aoFechar()
      }}
    >
      <CamposUnidade config={config} aoMudar={setConfig} />
      <p className="text-label text-muted-foreground">
        Vale para este exercício em todos os treinos. O que você já anotou não muda.
      </p>
      <Button type="submit">Salvar</Button>
    </form>
  )
}
