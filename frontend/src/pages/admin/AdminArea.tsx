import { Navigate, Route, Routes } from 'react-router'
import { NotFoundPage } from '../CheckoutResultPage'
import { AdminLayout } from './AdminLayout'
import { AdminOrdersPage } from './AdminOrdersPage'
import { AdminProductsPage } from './AdminProductsPage'
import { AdminReviewsPage } from './AdminReviewsPage'

/** Todo o painel em um arquivo à parte: só quem abre o admin baixa este código. */
export default function AdminArea() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<Navigate to="orders" replace />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="products" element={<AdminProductsPage />} />
        <Route path="reviews" element={<AdminReviewsPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
