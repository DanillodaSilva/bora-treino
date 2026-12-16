import { useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NOME_ACADEMIA } from '@/dominio/academias'

interface Props {
  rotulo: string
  acao: string
  inicial?: string
  aoSalvar: (nome: string) => Promise<string | null>
}

export function CampoAcademia({ rotulo, acao, inicial = '', aoSalvar }: Props) {
  const id = useId()
  const campo = useRef<HTMLInputElement>(null)
  const [nome, setNome] = useState(inicial)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  async function salvar() {
    if (salvando) return
    setSalvando(true)
    const problema = await aoSalvar(nome)
    setErro(problema)
    if (problema) campo.current?.focus()
    else setNome(inicial)
    setSalvando(false)
  }

  return (
    <form
      className="flex flex-col gap-1.5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void salvar()
      }}
    >
      <label htmlFor={id} className="text-label">
        {rotulo}
      </label>
      <div className="flex gap-2">
        <Input
          ref={campo}
          id={id}
          name="academia"
          value={nome}
          maxLength={NOME_ACADEMIA.max}
          autoComplete="off"
          placeholder="Ex.: Smart Fit"
          aria-invalid={!!erro}
          aria-describedby={erro ? `${id}-erro` : undefined}
          onChange={(e) => {
            setNome(e.target.value)
            setErro(null)
          }}
          className="h-12 min-w-0 flex-1 rounded-campo text-body"
        />
        <Button type="submit" variant="secondary" disabled={salvando} className="shrink-0">
          {acao}
        </Button>
      </div>
      {erro && (
        <p id={`${id}-erro`} role="alert" className="text-label text-perigo">
          {erro}
        </p>
      )}
    </form>
  )
}
