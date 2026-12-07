import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { Stepper } from '@/components/shared/Stepper'

function Controlado(props: { inicial: number | null; passo: number; min: number; max: number }) {
  const [valor, setValor] = useState<number | null>(props.inicial)
  return (
    <Stepper
      rotulo="Carga (kg)"
      valor={valor}
      aoMudar={setValor}
      passo={props.passo}
      min={props.min}
      max={props.max}
      decimal
    />
  )
}

describe('Stepper', () => {
  it('soma e subtrai o incremento', async () => {
    const user = userEvent.setup()
    render(<Controlado inicial={40} passo={2.5} min={0} max={500} />)
    await user.click(screen.getByRole('button', { name: 'Aumentar carga (kg)' }))
    expect(screen.getByLabelText('Carga (kg)')).toHaveValue('42,5')
    await user.click(screen.getByRole('button', { name: 'Diminuir carga (kg)' }))
    await user.click(screen.getByRole('button', { name: 'Diminuir carga (kg)' }))
    expect(screen.getByLabelText('Carga (kg)')).toHaveValue('37,5')
  })

  it('respeita os limites', async () => {
    const user = userEvent.setup()
    render(<Controlado inicial={1} passo={2.5} min={0} max={3} />)
    await user.click(screen.getByRole('button', { name: 'Diminuir carga (kg)' }))
    expect(screen.getByLabelText('Carga (kg)')).toHaveValue('0')
    expect(screen.getByRole('button', { name: 'Diminuir carga (kg)' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Aumentar carga (kg)' }))
    await user.click(screen.getByRole('button', { name: 'Aumentar carga (kg)' }))
    expect(screen.getByLabelText('Carga (kg)')).toHaveValue('3')
    expect(screen.getByRole('button', { name: 'Aumentar carga (kg)' })).toBeDisabled()
  })

  it('aceita digitar com vírgula e limita o valor', async () => {
    const user = userEvent.setup()
    render(<Controlado inicial={40} passo={2.5} min={0} max={500} />)
    const campo = screen.getByLabelText('Carga (kg)')
    await user.click(campo)
    await user.clear(campo)
    await user.type(campo, '612,5{Enter}')
    expect(screen.getByLabelText('Carga (kg)')).toHaveValue('500')
  })
})
