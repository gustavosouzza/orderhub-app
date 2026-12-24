import { render, screen } from '@testing-library/react'
import { ErrorBoundary } from './ErrorBoundary'

function Broken(): never {
  throw new Error('falha de teste')
}

it('mostra a tela de erro e se recupera ao mudar de página', () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const { rerender } = render(
    <ErrorBoundary resetKey="/a">
      <Broken />
    </ErrorBoundary>,
  )
  expect(screen.getByRole('alert')).toHaveTextContent('Algo deu errado')

  rerender(
    <ErrorBoundary resetKey="/b">
      <p>Outra página</p>
    </ErrorBoundary>,
  )
  expect(screen.getByText('Outra página')).toBeInTheDocument()
  log.mockRestore()
})
