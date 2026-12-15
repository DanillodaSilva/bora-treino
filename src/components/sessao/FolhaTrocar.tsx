import { Check } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ultimaVezDaChave } from '@/db/repositorios'
import { equivalentes, NOMES_EQUIPAMENTO, type ExercicioCatalogo } from '@/dominio/equivalentes'
import { fmtInteiro, numeroCarga } from '@/dominio/formatos'
import { formatoDaSerie } from '@/dominio/formatoSerie'
import { textoUltima } from '@/dominio/progressao'
import { cn } from '@/lib/utils'

interface Props {
  aberta: boolean
  nome: string
  sessaoId?: string
  temFicha: boolean
  aoFechar: () => void
  aoEscolher: (nome: string, naFicha: boolean) => void
}

function UltimaVez({ chave, sessaoId }: { chave: string; sessaoId?: string }) {
  const ultima = useLiveQuery(() => ultimaVezDaChave(chave, sessaoId), [chave, sessaoId])
  if (!ultima) return null
  const emCarga = formatoDaSerie(ultima) === 'carga'
  if (emCarga && ultima.cargaKg === null) return null
  const reps = ultima.reps === null ? '' : ` × ${fmtInteiro(ultima.reps)}`
  const texto = emCarga ? `${numeroCarga(ultima.cargaKg ?? 0)} kg${reps}` : textoUltima([ultima])
  return <span className="tabular text-micro text-muted-foreground">Última vez: {texto}</span>
}

function Lista({
  titulo,
  itens,
  sessaoId,
  aoEscolher,
}: {
  titulo: string
  itens: ExercicioCatalogo[]
  sessaoId?: string
  aoEscolher: (nome: string) => void
}) {
  if (!itens.length) return null
  const id = `trocar-${titulo.toLowerCase().replace(/\s+/g, '-')}`
  return (
    <section aria-labelledby={id} className="flex flex-col">
      <h3 id={id} className="px-1 pt-2 pb-1 text-label text-muted-foreground">
        {titulo}
      </h3>
      <ul className="flex flex-col">
        {itens.map((e) => (
          <li key={e.chave}>
            <button
              type="button"
              onClick={() => aoEscolher(e.nome)}
              className="flex min-h-14 w-full flex-col items-start justify-center gap-0.5 rounded-campo px-2 py-2 text-left active:bg-muted"
            >
              <span className="text-body font-medium">{e.nome}</span>
              <span className="flex flex-wrap items-center gap-x-2 text-micro text-muted-foreground">
                <span>{NOMES_EQUIPAMENTO[e.equipamento]}</span>
                <UltimaVez chave={e.chave} sessaoId={sessaoId} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function FolhaTrocar({ aberta, nome, sessaoId, temFicha, aoFechar, aoEscolher }: Props) {
  const [outro, setOutro] = useState('')
  const [naFicha, setNaFicha] = useState(false)
  const opcoes = useMemo(() => equivalentes(nome), [nome])

  function limpar() {
    setOutro('')
    setNaFicha(false)
  }

  function escolher(escolhido: string) {
    aoEscolher(escolhido, temFicha && naFicha)
    limpar()
  }

  function fechar() {
    limpar()
    aoFechar()
  }

  return (
    <Folha aberta={aberta} aoFechar={fechar} titulo="Trocar exercício" descricao={nome}>
      <div className="flex flex-col gap-2 pb-2">
        {temFicha && (
          <button
            type="button"
            role="checkbox"
            aria-checked={naFicha}
            onClick={() => setNaFicha((v) => !v)}
            className="flex min-h-12 items-center gap-3 px-1 text-left text-body"
          >
            <span
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors',
                naFicha ? 'border-primary bg-primary' : 'border-input',
              )}
            >
              {naFicha && <Check className="size-4 text-primary-foreground" strokeWidth={3} />}
            </span>
            Trocar também na ficha
          </button>
        )}
        <Lista
          titulo="Parecidos"
          itens={opcoes.parecidos}
          sessaoId={sessaoId}
          aoEscolher={escolher}
        />
        <Lista
          titulo="Mesmo músculo"
          itens={opcoes.mesmoMusculo}
          sessaoId={sessaoId}
          aoEscolher={escolher}
        />
        <form
          className="flex flex-col gap-1.5 pt-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (outro.trim().length >= 2) escolher(outro.trim())
          }}
        >
          <label htmlFor="trocar-outro" className="px-1 text-label">
            Outro nome
          </label>
          <div className="flex gap-2">
            <Input
              id="trocar-outro"
              name="outro"
              enterKeyHint="done"
              value={outro}
              maxLength={60}
              autoComplete="off"
              onChange={(e) => setOutro(e.target.value)}
              className="h-12 flex-1 rounded-campo text-body"
            />
            <Button type="submit" size="lg" disabled={outro.trim().length < 2}>
              Usar
            </Button>
          </div>
        </form>
      </div>
    </Folha>
  )
}
