import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { registrarSoCardio } from '@/db/repositorios'
import { vibrar } from '@/nativo/vibrar'
import { sincronizarAgora } from '@/nuvem/motor'
import type { Cardio, DataISO } from '@/tipos'
import { CamposCardio } from './CamposCardio'

export function FormSoCardio({ data, aoSalvar }: { data: DataISO; aoSalvar: () => void }) {
  const [cardios, setCardios] = useState<Cardio[]>([])
  const [gravando, setGravando] = useState(false)

  async function salvar() {
    setGravando(true)
    try {
      await registrarSoCardio(data, cardios)
    } catch {
      setGravando(false)
      return void toast.error('Não deu para salvar o cardio. Tente de novo.')
    }
    void sincronizarAgora()
    vibrar.sucesso()
    toast.success('Cardio registrado')
    aoSalvar()
  }

  return (
    <div className="flex flex-col gap-4 pb-2">
      <CamposCardio titulo="Quanto tempo?" cardios={cardios} semNao aoMudar={setCardios} />
      <Button disabled={!cardios.length || gravando} onClick={() => void salvar()}>
        Salvar
      </Button>
    </div>
  )
}
