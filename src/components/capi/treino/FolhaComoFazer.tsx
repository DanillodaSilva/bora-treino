import { CirclePlay } from 'lucide-react'
import { useId, useState } from 'react'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { noCatalogo } from '@/dominio/equivalentes'
import { NOMES_GRUPO } from '@/dominio/grupos'
import { CapiTreino } from './CapiTreino'
import { guiaDoExercicio, type Guia } from './guias'

const lista = new Intl.ListFormat('pt-BR', { type: 'conjunction' })

function textoTrabalha({ nome, tambem }: Guia): string {
  const item = noCatalogo(nome)
  const principal = `Trabalha: ${item ? NOMES_GRUPO[item.grupo] : ''}`
  return tambem.length ? `${principal} · também ${lista.format(tambem)}` : principal
}

export function FolhaComoFazer({ nome, aoFechar }: { nome: string | null; aoFechar: () => void }) {
  const guia = nome ? guiaDoExercicio(nome) : null
  const [ultimo, setUltimo] = useState(guia)
  if (guia && guia !== ultimo) setUltimo(guia)
  return (
    <Folha aberta={!!guia} aoFechar={aoFechar} titulo={ultimo?.nome ?? ''}>
      {ultimo && <ComoFazer guia={ultimo} />}
    </Folha>
  )
}

function ComoFazer({ guia }: { guia: Guia }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-4 pb-4">
      <p className="text-body text-muted-foreground">{textoTrabalha(guia)}</p>
      <CapiTreino guia={guia} />
      <section aria-labelledby={`${id}dicas`}>
        <h3 id={`${id}dicas`} className="text-heading">
          Como fazer
        </h3>
        <ol className="mt-2 flex flex-col gap-2">
          {guia.dicas.map((dica, i) => (
            <li key={dica} className="flex items-baseline gap-3 text-body">
              <span className="tabular w-4 shrink-0 text-heading text-accent-text" aria-hidden>
                {i + 1}
              </span>
              {dica}
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby={`${id}erro`} className="rounded-botao bg-card-2 p-3">
        <h3 id={`${id}erro`} className="text-label font-semibold">
          Erro comum
        </h3>
        <p className="text-body">{guia.erro}</p>
      </section>
      <p className="text-label text-muted-foreground">
        Guia rápido. Peça para um professor conferir a sua execução.
      </p>
    </div>
  )
}

export function BotaoComoFazer({ nome, aoAbrir }: { nome: string; aoAbrir: () => void }) {
  if (!guiaDoExercicio(nome)) return null
  return (
    <Button
      variant="ghost"
      size="icon"
      className="shrink-0 text-muted-foreground"
      aria-label={`Como fazer ${nome}`}
      onClick={aoAbrir}
    >
      <CirclePlay aria-hidden />
    </Button>
  )
}
