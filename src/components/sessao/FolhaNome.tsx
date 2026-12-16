import { useState } from 'react'
import { Folha } from '@/components/shared/Folha'
import { Stepper } from '@/components/shared/Stepper'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { buscarNoCatalogo } from '@/dominio/equivalentes'
import { NOMES_GRUPO } from '@/dominio/grupos'

export function FolhaNome(props: {
  aberta: boolean
  titulo: string
  descricao: string
  acao: string
  comSeries?: boolean
  comCatalogo?: boolean
  aoFechar: () => void
  aoSalvar: (nome: string, series: number) => Promise<void>
}) {
  const [nome, setNome] = useState('')
  const [series, setSeries] = useState<number | null>(3)
  const valido = nome.trim().length >= 2
  const achados = props.comCatalogo ? buscarNoCatalogo(nome) : []
  return (
    <Folha
      aberta={props.aberta}
      aoFechar={props.aoFechar}
      titulo={props.titulo}
      descricao={props.descricao}
    >
      <form
        className="flex flex-col gap-3 pb-2"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!valido) return
          await props.aoSalvar(nome.trim(), series ?? 3)
          setNome('')
          setSeries(3)
          props.aoFechar()
        }}
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-label">Nome do exercício</span>
          <Input
            value={nome}
            maxLength={60}
            autoComplete="off"
            placeholder="Ex.: Rosca martelo"
            onChange={(e) => setNome(e.target.value)}
            className="h-12 rounded-campo text-body"
          />
        </label>
        {achados.length > 0 && (
          <ul aria-label="Do catálogo" className="flex flex-col">
            {achados.map((e) => (
              <li key={e.chave}>
                <button
                  type="button"
                  onClick={() => setNome(e.nome)}
                  className="flex min-h-12 w-full flex-col items-start justify-center rounded-campo px-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-muted"
                >
                  <span className="text-body font-medium">{e.nome}</span>
                  <span className="text-micro text-muted-foreground">{NOMES_GRUPO[e.grupo]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {props.comSeries && (
          <Stepper rotulo="Séries" valor={series} aoMudar={setSeries} passo={1} min={1} max={10} />
        )}
        <Button type="submit" disabled={!valido}>
          {props.acao}
        </Button>
      </form>
    </Folha>
  )
}
