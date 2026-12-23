import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AdminReviewsPage } from './AdminReviewsPage.tsx'
import { mockFetch, renderWithProviders } from '../../test/renderWithProviders'

const review = (id: number, rating: number, comment: string | null) => ({
  id,
  orderId: 100 + id,
  orderTotal: 54.8,
  rating,
  comment,
  createdAt: '2026-12-20T12:00:00Z',
  customerName: 'Cliente Demo',
  customerEmail: 'cliente@orderhub.dev',
})

const page = (content: unknown[]) => ({ content, page: 0, size: 8, totalElements: content.length, totalPages: 1 })

describe('AdminReviewsPage', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('mostra a média, a distribuição e filtra por nota', async () => {
    const fetch = mockFetch((url) => {
      if (url.includes('/summary')) {
        return { status: 200, body: { totalReviews: 3, averageRating: 3.7, countByRating: { 5: 1, 4: 1, 3: 0, 2: 1, 1: 0 } } }
      }
      if (url.includes('rating=5')) return { status: 200, body: page([review(1, 5, 'Perfeito')]) }
      return { status: 200, body: page([review(1, 5, 'Perfeito'), review(2, 4, null), review(3, 2, 'Demorou')]) }
    })
    renderWithProviders(<AdminReviewsPage />)

    expect(await screen.findByText('3,7')).toBeInTheDocument()
    expect(screen.getByText('3 avaliações')).toBeInTheDocument()
    expect(await screen.findByText('“Demorou”')).toBeInTheDocument()
    expect(screen.getByText('Sem comentário')).toBeInTheDocument()

    const five = screen.getAllByRole('button').find((button) => button.textContent?.startsWith('5'))!
    await userEvent.click(five)

    expect(five).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByText('Mostrar todas as notas')).toBeInTheDocument()
    expect(fetch.mock.calls.some(([url]) => String(url).includes('rating=5'))).toBe(true)
  })
})
