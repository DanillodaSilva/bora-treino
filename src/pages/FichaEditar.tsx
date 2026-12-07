import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Confirmar } from '@/components/shared/Confirmar'
import { EditorFicha } from '@/components/shared/EditorFicha'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Button } from '@/components/ui/button'
import { useFichaAtiva } from '@/db/consultas'
import { salvarFichaCompleta } from '@/db/repositorios'
import { hojeISO } from '@/dominio/datas'
import {
  esquemaRascunho,
  fichaDoRascunho,
  rascunhoDeFicha,
  rascunhoVazio,
  type RascunhoFicha,
} from '@/importacao/tipos'
import type { Ficha } from '@/tipos'

export default function FichaEditar() {
  const completa = useFichaAtiva()
  if (completa === undefined) return <main className="min-h-dvh bg-background" aria-busy="true" />
  return (
    <Editor
      base={completa?.ficha ?? null}
      inicial={completa ? rascunhoDeFicha(completa) : rascunhoVazio(hojeISO())}
    />
  )
}

function Editor({ base, inicial }: { base: Ficha | null; inicial: RascunhoFicha }) {
  const navigate = useNavigate()
  const [rascunho, setRascunho] = useState(inicial)
  const [mudou, setMudou] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const [salvando, setSalvando] = useState(false)

  function sair() {
    if (history.length > 1) navigate(-1)
    else navigate(base ? '/ficha' : '/', { replace: true })
  }

  async function salvar() {
    const r = esquemaRascunho.safeParse(rascunho)
    if (!r.success) {
      toast.error(r.error.issues[0]?.message ?? 'Confira a ficha')
      return
    }
    setSalvando(true)
    const { ficha, treinos, exercicios } = fichaDoRascunho(rascunho, base, 'manual')
    await salvarFichaCompleta(ficha, treinos, exercicios)
    toast.success('Ficha salva')
    navigate(base ? '/ficha' : '/', { replace: true })
  }

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-10">
      <TopoPilha
        titulo={base ? 'Editar ficha' : 'Montar ficha'}
        aoVoltar={() => (mudou ? setSaindo(true) : sair())}
        acao={
          <Button size="sm" onClick={() => void salvar()} disabled={salvando}>
            Salvar
          </Button>
        }
      />
      <div className="mt-2">
        <EditorFicha
          rascunho={rascunho}
          aoMudar={(r) => {
            setRascunho(r)
            setMudou(true)
          }}
        />
      </div>
      <Confirmar
        aberto={saindo}
        aoFechar={() => setSaindo(false)}
        aoConfirmar={sair}
        titulo="Descartar as alterações?"
        descricao="O que você mudou nesta ficha não será salvo."
        confirmar="Descartar"
        cancelar="Continuar editando"
        perigo
      />
    </main>
  )
}
