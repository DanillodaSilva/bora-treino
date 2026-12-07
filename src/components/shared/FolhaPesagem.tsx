import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { novoId } from '@/db/banco'
import { apagarPesagem, salvarPesagem } from '@/db/repositorios'
import { numeroPeso } from '@/dominio/formatos'
import type { DataISO, Pesagem } from '@/tipos'
import { Folha } from './Folha'

interface Props {
  aberta: boolean
  hoje: DataISO
  pesagem?: Pesagem | null
  aoFechar: () => void
}

function numero(texto: string): number {
  return Number(texto.replace(',', '.'))
}

export function FolhaPesagem({ aberta, hoje, pesagem, aoFechar }: Props) {
  return (
    <Folha
      aberta={aberta}
      aoFechar={aoFechar}
      titulo={pesagem ? 'Editar pesagem' : 'Registrar peso'}
    >
      {aberta && (
        <Formulario
          key={pesagem?.id ?? 'nova'}
          hoje={hoje}
          pesagem={pesagem ?? null}
          aoFechar={aoFechar}
        />
      )}
    </Folha>
  )
}

function Formulario({
  hoje,
  pesagem,
  aoFechar,
}: {
  hoje: DataISO
  pesagem: Pesagem | null
  aoFechar: () => void
}) {
  const [data, setData] = useState(pesagem?.data ?? hoje)
  const [peso, setPeso] = useState(pesagem ? numeroPeso(pesagem.pesoKg) : '')
  const [cintura, setCintura] = useState(pesagem?.cinturaCm ? String(pesagem.cinturaCm) : '')
  const [nota, setNota] = useState(pesagem?.nota ?? '')
  const kg = numero(peso)
  const cm = numero(cintura)
  const pesoOk = peso !== '' && kg >= 30 && kg <= 300
  const cinturaOk = cintura === '' || (cm >= 40 && cm <= 200)
  const dataOk = /^\d{4}-\d{2}-\d{2}$/.test(data) && data <= hoje
  const valido = pesoOk && cinturaOk && dataOk

  async function salvar() {
    if (!valido) return
    const salva = await salvarPesagem({
      id: pesagem?.id ?? novoId(),
      data,
      pesoKg: Math.round(kg * 10) / 10,
      cinturaCm: cintura === '' ? null : Math.round(cm * 10) / 10,
      nota: nota.trim() || null,
    })
    if (pesagem && salva.id !== pesagem.id) await apagarPesagem(pesagem.id)
    toast.success(pesagem ? 'Pesagem atualizada' : 'Peso registrado')
    aoFechar()
  }

  return (
    <form
      className="flex flex-col gap-3 pb-2"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void salvar()
      }}
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-label">Data</span>
        <Input
          type="date"
          value={data}
          max={hoje}
          onChange={(e) => setData(e.target.value)}
          className="h-12 rounded-campo text-body"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-label">Peso (kg)</span>
        <Input
          inputMode="decimal"
          autoComplete="off"
          placeholder="82,4"
          value={peso}
          aria-invalid={peso !== '' && !pesoOk}
          onChange={(e) => setPeso(e.target.value.replace(/[^\d.,]/g, ''))}
          className="h-12 rounded-campo text-heading"
        />
        {peso !== '' && !pesoOk && (
          <span className="text-label text-perigo">Use um peso entre 30 e 300 kg</span>
        )}
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-label">
          Cintura (cm) <span className="text-muted-foreground">· opcional</span>
        </span>
        <Input
          inputMode="decimal"
          autoComplete="off"
          value={cintura}
          aria-invalid={!cinturaOk}
          onChange={(e) => setCintura(e.target.value.replace(/[^\d.,]/g, ''))}
          className="h-12 rounded-campo text-body"
        />
        {!cinturaOk && (
          <span className="text-label text-perigo">Use uma medida entre 40 e 200 cm</span>
        )}
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-label">
          Nota <span className="text-muted-foreground">· opcional</span>
        </span>
        <Input
          value={nota}
          maxLength={120}
          onChange={(e) => setNota(e.target.value)}
          className="h-12 rounded-campo text-body"
        />
      </label>
      <Button type="submit" disabled={!valido}>
        Salvar
      </Button>
    </form>
  )
}
