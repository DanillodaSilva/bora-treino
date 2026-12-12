import { useState } from 'react'
import { Folha } from '@/components/shared/Folha'
import { Stepper } from '@/components/shared/Stepper'
import { Button } from '@/components/ui/button'
import { definirMetaSeries } from '@/db/repositorios'
import {
  limitarMeta,
  META_MAX,
  META_MIN,
  META_MIN_MAX,
  META_PADRAO,
  metaDeSeries,
} from '@/dominio/musculos'
import type { MetaSeries, Perfil } from '@/tipos'

interface Props {
  aberta: boolean
  aoFechar: () => void
  perfil: Pick<Perfil, 'metaSeries' | 'experiencia'>
}

export function FolhaMeta(props: Props) {
  return (
    <Folha
      aberta={props.aberta}
      aoFechar={props.aoFechar}
      titulo="Meta de séries"
      descricao="Por músculo, por semana"
    >
      {props.aberta && <FormMeta {...props} />}
    </Folha>
  )
}

function FormMeta({ perfil, aoFechar }: Props) {
  const [meta, setMeta] = useState<MetaSeries>(metaDeSeries(perfil))
  const padrao = META_PADRAO[perfil.experiencia]

  async function salvar(nova: MetaSeries | null) {
    await definirMetaSeries(nova)
    aoFechar()
  }

  return (
    <form
      className="flex flex-col gap-4 pb-2"
      onSubmit={(e) => {
        e.preventDefault()
        void salvar(limitarMeta(meta))
      }}
    >
      <Stepper
        rotulo="Mínimo"
        valor={meta.min}
        aoMudar={(min) => setMeta((m) => limitarMeta({ ...m, min: min ?? META_MIN }))}
        passo={1}
        min={META_MIN}
        max={META_MIN_MAX}
      />
      <Stepper
        rotulo="Máximo"
        valor={meta.max}
        aoMudar={(max) => setMeta((m) => limitarMeta({ ...m, max: max ?? m.min }))}
        passo={1}
        min={meta.min}
        max={META_MAX}
      />
      <Button type="submit">Salvar</Button>
      <Button variant="ghost" onClick={() => void salvar(null)}>
        Voltar ao padrão ({padrao.min} a {padrao.max})
      </Button>
    </form>
  )
}
