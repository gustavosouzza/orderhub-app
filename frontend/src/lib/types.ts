export type Role = 'CUSTOMER' | 'ADMIN'

export type OrderStatus = 'PENDING_PAYMENT' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'EXPIRED'

export interface User {
  id: number
  name: string
  email: string
  role: Role
  createdAt: string
}

export interface TokenResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
  user: User
}

export interface Page<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface Category {
  id: number
  name: string
}

export interface Product {
  id: number
  name: string
  description: string | null
  price: number
  stock: number
  imageUrl: string | null
  active: boolean
  category: Category
}

export interface ProductInput {
  name: string
  description: string
  price: number
  stock: number
  imageUrl: string
  categoryId: number
}

export interface CustomerSummary {
  id: number
  name: string
  email: string
}

export interface OrderItem {
  productId: number
  productName: string
  unitPrice: number
  quantity: number
  subtotal: number
  imageUrl: string | null
}

export interface StatusChange {
  from: OrderStatus | null
  to: OrderStatus
  changedBy: string
  changedAt: string
}

export interface OrderSummary {
  id: number
  status: OrderStatus
  total: number
  itemCount: number
  createdAt: string
  customer: CustomerSummary
}

export interface Order {
  id: number
  status: OrderStatus
  total: number
  createdAt: string
  updatedAt: string
  expiresAt: string
  customer: CustomerSummary
  items: OrderItem[]
  history: StatusChange[]
}

export interface CheckoutResponse {
  orderId: number
  provider: string
  checkoutUrl: string
  expiresAt: string
}

export interface DashboardSummary {
  totalOrders: number
  ordersByStatus: Record<OrderStatus, number>
  revenue: number
  averageTicket: number
  awaitingDispatch: number
}

export interface Review {
  id: number
  orderId: number
  rating: number
  comment: string | null
  createdAt: string
  customerName: string
}

export interface AdminReview {
  id: number
  orderId: number
  orderTotal: number
  rating: number
  comment: string | null
  createdAt: string
  customerName: string
  customerEmail: string
}

export interface ReviewSummary {
  totalReviews: number
  averageRating: number
  /** Quantidade de avaliações por nota, de 5 a 1. */
  countByRating: Record<string, number>
}
