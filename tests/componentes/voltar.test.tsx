import { act, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Confirmar } from '@/components/shared/Confirmar'
import { decidirVoltar, useInterceptarVoltar } from '@/nativo/voltar'

function ComDialogo({ aoFechar }: { aoFechar: () => void }) {
  const [aberto, setAberto] = useState(true)
  return (
    <Confirmar
      aberto={aberto}
      aoFechar={() => {
        setAberto(false)
        aoFechar()
      }}
      aoConfirmar={vi.fn()}
      titulo="Sair do treino?"
    />
  )
}

function ComInterceptador({ aoInterceptar }: { aoInterceptar: () => void }) {
  useInterceptarVoltar(() => {
    aoInterceptar()
    return true
  })
  return null
}

describe('botão Voltar do Android', () => {
  it('fecha primeiro a folha ou o diálogo aberto', async () => {
    const aoFechar = vi.fn()
    render(<ComDialogo aoFechar={aoFechar} />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    let decisao = ''
    act(() => {
      decisao = decidirVoltar('/sessao/1')
    })
    expect(decisao).toBe('sobreposicao')
    await waitFor(() => expect(aoFechar).toHaveBeenCalled())
  })

  it('depois pergunta à tela que interceptou (a sessão)', () => {
    const aoInterceptar = vi.fn()
    const { unmount } = render(<ComInterceptador aoInterceptar={aoInterceptar} />)
    expect(decidirVoltar('/sessao/1')).toBe('interceptado')
    expect(aoInterceptar).toHaveBeenCalledTimes(1)
    unmount()
    expect(decidirVoltar('/sessao/1')).toBe('voltar')
  })

  it('na raiz minimiza; nas rotas empilhadas volta', () => {
    expect(decidirVoltar('/')).toBe('minimizar')
    expect(decidirVoltar('/perfil')).toBe('minimizar')
    expect(decidirVoltar('/ficha/editar')).toBe('voltar')
  })
})
