import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StarInput, Stars } from './StarRating.tsx'

function Controlled({ onChange }: { onChange: (value: number) => void }) {
  const [value, setValue] = useState(0)
  return (
    <StarInput
      value={value}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
    />
  )
}

describe('StarRating', () => {
  it('mostra a nota com uma casa decimal para leitores de tela', () => {
    render(<Stars value={4.25} />)

    expect(screen.getByRole('img', { name: 'Nota 4,3 de 5' })).toBeInTheDocument()
  })

  it('escolhe a nota clicando na estrela e mostra o rótulo', async () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    expect(screen.getByText('Toque nas estrelas')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: '4 estrelas: Bom' }))

    expect(onChange).toHaveBeenCalledWith(4)
    expect(screen.getByRole('radio', { name: '4 estrelas: Bom' })).toBeChecked()
    expect(screen.getByText('Bom')).toBeInTheDocument()
  })

  it('funciona com o teclado', async () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    await userEvent.click(screen.getByRole('radio', { name: '1 estrela: Péssimo' }))
    await userEvent.keyboard('{ArrowRight}')

    expect(onChange).toHaveBeenLastCalledWith(2)
  })
})
