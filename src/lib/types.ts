/** All money is integer US cents. */
export type Variant = {
  id: string
  color: string
  hex: string
  option: string
  price: number
  compareAt: number | null
  /** Staff only. Removed before a product reaches a customer. */
  cost?: number | null
  stock: number
}

export type SaleMode = 'stock' | 'preorder' | 'ask'

export type Product = {
  id: string
  slug: string
  name: string
  brand: string
  category: string
  description: string
  specs: { k: string; v: string }[]
  /** iPhone models this fits. Empty means it works with any iPhone. */
  fits: string[]
  condition: 'new' | 'used'
  battery: number | null
  warrantyMonths: number
  optionLabel: string
  mode: SaleMode
  published: boolean
  featured: boolean
  /** Name of the drawing shown until a photo is uploaded. */
  art: string
  images: { url: string; color?: string }[]
  variants: Variant[]
  sold: number
  rating: { avg: number; count: number }
  createdAt: string
}

export type Zone = { id: string; name: string; fee: number | null; eta: string }

export type Settings = {
  store: {
    whatsapp: string; phone: string; email: string; address: string; mapsUrl: string; hours: string
    instagram: string; facebook: string; tiktok: string
  }
  announcement: string
  zones: Zone[]
  /** Free delivery from this subtotal. 0 turns it off. */
  freeOver: number
  payments: { cod: boolean; whish: boolean; whishNumber: string }
  categories: { slug: string; name: string; art: string }[]
  devices: string[]
  repairs: { name: string; from: number | null; time: string }[]
  policies: { warranty: string; returns: string; delivery: string }
  faq: { q: string; a: string }[]
  pixelId: string
}

export const ORDER_STATUSES = ['new', 'confirmed', 'out', 'delivered', 'cancelled'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export const STATUS_LABEL: Record<OrderStatus, string> = {
  new: 'Received', confirmed: 'Confirmed', out: 'On the way', delivered: 'Delivered', cancelled: 'Cancelled',
}

export type OrderItem = {
  productId: string; variantId: string; slug: string; name: string; label: string
  art: string; hex: string; image: string | null; qty: number; unit: number
}

export type Order = {
  id: string
  number: string
  key: string
  status: OrderStatus
  history: { status: OrderStatus; at: string }[]
  name: string; phone: string; zone: string; address: string; notes: string
  payment: 'cod' | 'whish'
  paid: boolean
  subtotal: number; discount: number
  /** null means the shop confirms the fee with the customer. */
  delivery: number | null
  total: number
  promo: string | null
  items: OrderItem[]
  createdAt: string
}

export type Promo = {
  code: string; kind: 'percent' | 'fixed'; value: number; min: number
  expiresAt: string | null; maxUses: number | null; uses: number; active: boolean
}

export const REQUEST_KINDS = ['repair', 'tradein', 'preorder', 'price', 'restock', 'message'] as const
export type RequestKind = (typeof REQUEST_KINDS)[number]
export type RequestStatus = 'new' | 'contacted' | 'done'
export type ShopRequest = {
  id: string; kind: RequestKind; status: RequestStatus; name: string; phone: string
  data: Record<string, string>; createdAt: string
}

export type Review = {
  id: string; productId: string; productName: string; name: string; rating: number; body: string
  status: 'pending' | 'approved' | 'rejected'; createdAt: string
}

export type User = { id: string; email: string; name: string; phone: string; role: 'customer' | 'staff' | 'owner' }

export type CartLine = {
  variantId: string; productId: string; slug: string; name: string; label: string
  art: string; hex: string; image: string | null; price: number; qty: number; max: number
}

export type Quote = {
  lines: { variantId: string; qty: number; unit: number; available: number; name: string; label: string }[]
  subtotal: number; discount: number; delivery: number | null; total: number
  promo: string | null; promoError: string | null; problems: string[]
}

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string }
