import type { Product, Settings, Variant } from './types'

// Sample catalogue for local work and the preview. Prices, stock and fees are placeholders.
// Node runs this file directly in scripts/migrate.mjs, so it may only import types.

const PRO = ['iPhone 18 Pro Max', 'iPhone 18 Pro', 'iPhone 17 Pro Max', 'iPhone 17 Pro']
const RECENT = [...PRO, 'iPhone Air', 'iPhone 17', 'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16', 'iPhone 15']
export const DEVICES = [
  'iPhone 18 Pro Max', 'iPhone 18 Pro', 'iPhone Duo', 'iPhone Air', 'iPhone 17 Pro Max', 'iPhone 17 Pro', 'iPhone 17', 'iPhone 17e',
  'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16 Plus', 'iPhone 16', 'iPhone 16e', 'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15 Plus', 'iPhone 15',
  'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14 Plus', 'iPhone 14', 'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13', 'iPhone 12 Pro Max', 'iPhone 12', 'iPhone 11',
]

const C: Record<string, string> = {
  Black: '#2b2d2f', Silver: '#dfe1e2', Glacier: '#a9c3d1', Burgundy: '#6b2434', White: '#f1f1ee', 'Mist Blue': '#9db3cd', Sage: '#a3b08c',
  Lavender: '#cfc3dc', 'Sky Blue': '#bcd3e0', 'Light Gold': '#e6d8bd', 'Space Black': '#2a2a2c', 'Cloud White': '#f3f3f1', Pink: '#eeb1c3', Teal: '#9ccfc8',
  Ultramarine: '#8894e0', 'Natural Titanium': '#b3aba1', Clear: '#e9eeee', Lime: '#b5d33d', Navy: '#2c3c57', Sand: '#d3c2a5', Clay: '#b5654a', Graphite: '#4b4e50', '': '#e9eaeb',
}

let pn = 0
let vn = 0
const id = (kind: number, n: number) => `00000000-0000-4000-8${kind}00-${String(n).padStart(12, '0')}`
const usd = (n: number) => Math.round(n * 100)

/** [color, option, price, stock, compareAt?] */
type V = [string, string, number, number, number?]
type Extra = Partial<Omit<Product, 'variants'>> & { vs: V[] }

function make(name: string, category: string, art: string, description: string, x: Extra): Product {
  const n = ++pn
  const { vs, ...rest } = x
  const variants: Variant[] = vs.map(([color, option, price, stock, was]) => ({
    id: id(2, ++vn), color, hex: C[color] ?? C[''], option, price: usd(price), compareAt: was ? usd(was) : null, cost: usd(price * 0.82), stock,
  }))
  return {
    id: id(1, n), slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name, category, art, description, variants,
    brand: '', specs: [], fits: [], condition: 'new', battery: null, warrantyMonths: 0, optionLabel: 'Size', mode: 'stock', published: true, featured: false,
    images: [], sold: 0, rating: { avg: 0, count: 0 }, createdAt: new Date(Date.UTC(2026, 8, 10) + n * 864e5).toISOString(), ...rest,
  }
}
const grid = (colors: string[], options: string[], price: number, stock: (i: number) => number, was?: number): V[] =>
  options.flatMap((o, j) => colors.map((c, i): V => [c, o, price, stock(i + j * colors.length), was]))
const some = (i: number) => [6, 3, 9, 0, 12, 5, 2, 8][i % 8]

const apple = { brand: 'Apple', optionLabel: 'Storage', warrantyMonths: 12 }

export const sampleProducts: Product[] = [
  make('iPhone 18 Pro Max', 'iphones', 'phone-pro', 'The largest iPhone 18, with the longest battery life of the range.', {
    ...apple, featured: true, sold: 31, specs: [{ k: 'Screen', v: '6.9 inch' }, { k: 'Video playback', v: 'Up to 45 hours, eSIM model' }, { k: 'Charging', v: 'USB-C and magnetic wireless' }],
    vs: [['Burgundy', '256GB', 1349, 4], ['Glacier', '256GB', 1349, 2], ['Silver', '256GB', 1349, 5], ['Black', '256GB', 1349, 0], ['Burgundy', '512GB', 1549, 2], ['Glacier', '512GB', 1549, 1], ['Silver', '512GB', 1549, 0], ['Black', '512GB', 1549, 3], ['Black', '1TB', 1949, 1], ['Silver', '1TB', 1949, 1]],
  }),
  make('iPhone 18 Pro', 'iphones', 'phone-pro', 'The Pro cameras in the smaller size.', {
    ...apple, featured: true, sold: 27, specs: [{ k: 'Screen', v: '6.3 inch' }, { k: 'Video playback', v: 'Up to 36 hours, eSIM model' }, { k: 'Charging', v: 'USB-C and magnetic wireless' }],
    vs: [['Glacier', '256GB', 1249, 5], ['Burgundy', '256GB', 1249, 3], ['Black', '256GB', 1249, 6], ['Silver', '256GB', 1249, 2], ['Glacier', '512GB', 1449, 1], ['Black', '512GB', 1449, 2]],
  }),
  make('iPhone Duo', 'iphones', 'phone-duo', 'Folds shut to a 5.4 inch screen and opens to 7.6 inches.', {
    ...apple, mode: 'ask', sold: 2, specs: [{ k: 'Screen, open', v: '7.6 inch' }, { k: 'Screen, closed', v: '5.4 inch' }], vs: [['', '256GB', 2099, 1], ['', '512GB', 2299, 1]],
  }),
  make('iPhone Air', 'iphones', 'phone-air', 'The thin one, with a 6.5 inch screen.', {
    ...apple, featured: true, sold: 9, specs: [{ k: 'Screen', v: '6.5 inch' }, { k: 'Video playback', v: 'Up to 27 hours' }], vs: [['Sky Blue', '256GB', 1099, 3, 1149], ['Light Gold', '256GB', 1099, 2, 1149], ['Cloud White', '256GB', 1099, 2, 1149], ['Space Black', '512GB', 1299, 1]],
  }),
  make('iPhone 17', 'iphones', 'phone-dual', 'The everyday iPhone, with a 6.3 inch screen.', {
    ...apple, featured: true, sold: 44, specs: [{ k: 'Screen', v: '6.3 inch' }, { k: 'Video playback', v: 'Up to 30 hours' }], vs: [['Lavender', '256GB', 919, 4], ['Sage', '256GB', 919, 6], ['Mist Blue', '256GB', 919, 3], ['White', '256GB', 919, 2], ['Black', '256GB', 919, 7], ['Sage', '512GB', 1119, 1], ['Black', '512GB', 1119, 2]],
  }),
  make('iPhone 16', 'iphones', 'phone-dual', 'Still sold new, and the lowest price here for a new iPhone.', {
    ...apple, sold: 38, specs: [{ k: 'Screen', v: '6.1 inch' }, { k: 'Video playback', v: 'Up to 22 hours' }], vs: [['Ultramarine', '128GB', 729, 5, 799], ['Teal', '128GB', 729, 4, 799], ['Pink', '128GB', 729, 1, 799], ['Black', '128GB', 729, 6, 799]],
  }),
  make('iPhone 15 Pro, pre-owned', 'iphones', 'phone-trio', 'Checked and reset in the shop. Light marks on the frame, none on the screen.', {
    ...apple, condition: 'used', battery: 91, warrantyMonths: 3, sold: 12, fits: [], specs: [{ k: 'Screen', v: '6.1 inch' }, { k: 'Parts', v: 'All original' }], vs: [['Natural Titanium', '256GB', 579, 1], ['Black', '128GB', 529, 1]],
  }),
  make('Silicone case with magnets', 'cases', 'case', 'Soft inside, grippy outside. The ring holds magnetic chargers and wallets.', {
    optionLabel: 'Model', fits: [...PRO, 'iPhone 17'], featured: true, sold: 88, vs: grid(['Lime', 'Navy', 'Clay', 'Black'], [...PRO, 'iPhone 17'], 18, some),
  }),
  make('Clear case with magnets', 'cases', 'case-clear', 'Shows the colour of the phone. Raised edge around the screen and cameras.', {
    optionLabel: 'Model', fits: RECENT, featured: true, sold: 121, vs: grid(['Clear'], RECENT, 15, (i) => [14, 11, 6, 0, 5, 9, 3, 7, 12, 4][i]),
  }),
  make('Rugged case with stand', 'cases', 'case', 'Thick corners, and the camera ring folds out into a stand.', {
    optionLabel: 'Model', fits: ['iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 15 Pro Max', 'iPhone 14 Pro Max'], sold: 40, vs: grid(['Graphite', 'Sand'], ['iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 15 Pro Max', 'iPhone 14 Pro Max'], 16, some, 22),
  }),
  make('Tempered glass, two pack', 'protection', 'glass', 'Two sheets with a frame that lines them up for you.', {
    optionLabel: 'Model', fits: [...RECENT, 'iPhone 14 Pro Max', 'iPhone 14', 'iPhone 13', 'iPhone 12'], featured: true, sold: 164, vs: grid([''], [...RECENT, 'iPhone 14 Pro Max', 'iPhone 14', 'iPhone 13', 'iPhone 12'], 10, (i) => 20 - i),
  }),
  make('Privacy glass', 'protection', 'glass-dark', 'The screen goes dark for anyone looking from the side.', {
    optionLabel: 'Model', fits: RECENT.slice(0, 8), sold: 52, vs: grid([''], RECENT.slice(0, 8), 12, some),
  }),
  make('Camera lens protector', 'protection', 'lens', 'One ring of glass per lens. Does not touch the flash.', {
    optionLabel: 'Model', fits: PRO, sold: 33, vs: grid(['Black', 'Silver'], PRO, 8, some),
  }),
  make('USB-C charger, 40W', 'charging', 'brick', 'Fast charging for one phone, in a plug that stays small.', { featured: true, sold: 97, warrantyMonths: 12, vs: [['White', '', 22, 18], ['Black', '', 22, 9]] }),
  make('Magnetic wireless charger', 'charging', 'puck', 'Snaps to the back of iPhone 12 and later.', { featured: true, sold: 76, warrantyMonths: 12, optionLabel: 'Cable', vs: [['White', '1 m', 25, 12, 32], ['White', '2 m', 29, 4, 36]] }),
  make('3-in-1 charging stand', 'charging', 'stand', 'Phone, watch and earbuds charge together from one plug.', { sold: 29, warrantyMonths: 12, vs: [['Black', '', 59, 5, 79], ['White', '', 59, 0, 79]] }),
  make('Braided USB-C cable', 'charging', 'cable', 'For iPhone 15 and later. Rated for 60W.', { optionLabel: 'Length', sold: 143, warrantyMonths: 6, vs: [['Black', '1 m', 9, 30], ['Black', '2 m', 12, 22], ['Lime', '1 m', 9, 14], ['Lime', '2 m', 12, 3]] }),
  make('Magnetic power bank, 10,000 mAh', 'charging', 'bank', 'Sticks to the phone and charges it in your pocket.', { featured: true, sold: 61, warrantyMonths: 12, vs: [['Graphite', '', 39, 8, 49], ['Lavender', '', 39, 5, 49], ['Lime', '', 39, 2, 49]] }),
  make('Car charger, two ports', 'charging', 'car', 'USB-C and USB-A, with both ports usable at once.', { sold: 35, warrantyMonths: 6, vs: [['Black', '', 14, 16]] }),
  make('AirPods Pro 3', 'audio', 'buds', 'In-ear, with noise cancelling.', { brand: 'Apple', featured: true, sold: 58, warrantyMonths: 12, vs: [['White', '', 259, 7]] }),
  make('AirPods 5', 'audio', 'buds', 'The open-fit pair, without ear tips.', { brand: 'Apple', sold: 24, warrantyMonths: 12, vs: [['White', '', 169, 0]] }),
  make('Over-ear headphones', 'audio', 'headphones', 'Folds flat. Works over Bluetooth or the cable in the box.', { sold: 19, warrantyMonths: 12, vs: [['Sand', '', 69, 4, 89], ['Graphite', '', 69, 6, 89]] }),
  make('Pocket speaker', 'audio', 'speaker', 'Splash resistant, with a loop to hang it from a bag.', { sold: 26, warrantyMonths: 12, vs: [['Clay', '', 34, 7], ['Navy', '', 34, 5]] }),
  make('Apple Watch Series 12', 'watches', 'watch', 'Reads heart rate and sleep, and takes calls from the wrist.', { brand: 'Apple', optionLabel: 'Case', sold: 17, warrantyMonths: 12, vs: [['Black', '42 mm', 429, 3], ['Silver', '42 mm', 429, 2], ['Black', '46 mm', 459, 1]] }),
  make('Apple Watch Ultra 4', 'watches', 'watch', 'The large, tough one, with two days between charges.', { brand: 'Apple', mode: 'preorder', sold: 0, warrantyMonths: 12, vs: [['Natural Titanium', '', 849, 0]] }),
  make('Magnetic car mount', 'travel', 'mount', 'Clips to the vent and holds the phone in either direction.', { sold: 47, warrantyMonths: 6, vs: [['Black', '', 19, 13]] }),
]

export const emptySettings: Settings = {
  store: { whatsapp: '', phone: '', email: '', address: '', mapsUrl: '', hours: '', instagram: '', facebook: '', tiktok: '' },
  announcement: '',
  zones: [{ id: 'lebanon', name: 'Anywhere in Lebanon', fee: null, eta: '' }],
  freeOver: 0,
  payments: { cod: true, whish: false, whishNumber: '' },
  categories: [
    { slug: 'iphones', name: 'iPhones', art: 'phone-pro' }, { slug: 'cases', name: 'Cases', art: 'case' }, { slug: 'protection', name: 'Screen protection', art: 'glass' },
    { slug: 'charging', name: 'Charging', art: 'puck' }, { slug: 'audio', name: 'Audio', art: 'buds' }, { slug: 'watches', name: 'Watches', art: 'watch' }, { slug: 'travel', name: 'Car and travel', art: 'mount' },
  ],
  devices: DEVICES,
  repairs: [
    { name: 'Cracked screen', from: null, time: '' }, { name: 'Weak battery', from: null, time: '' }, { name: 'Broken back glass', from: null, time: '' },
    { name: 'Charging port', from: null, time: '' }, { name: 'Camera', from: null, time: '' }, { name: 'Something else', from: null, time: '' },
  ],
  policies: { warranty: '', returns: '', delivery: '' },
  faq: [
    { q: 'Do I pay before the phone arrives?', a: 'No. Choose cash on delivery and pay when the order reaches you.' },
    { q: 'Do I need an account to order?', a: 'No. Your name, phone number and address are enough. An account keeps your orders in one place.' },
    { q: 'How do I know a case fits?', a: 'Choose your iPhone at the top of the shop. You will then only see what fits it.' },
  ],
  pixelId: '',
}

export const sampleSettings: Settings = {
  ...emptySettings,
  announcement: 'Sample shop: prices, stock and delivery fees are placeholders.',
  zones: [
    { id: 'pickup', name: 'Pick up from the shop', fee: 0, eta: 'Same day' }, { id: 'beirut', name: 'Beirut', fee: 300, eta: '1 to 2 days' },
    { id: 'mount', name: 'Mount Lebanon', fee: 400, eta: '1 to 2 days' }, { id: 'north', name: 'North and Akkar', fee: 500, eta: '2 to 3 days' },
    { id: 'south', name: 'South and Nabatieh', fee: 500, eta: '2 to 3 days' }, { id: 'bekaa', name: 'Bekaa and Baalbek', fee: 500, eta: '2 to 3 days' },
  ],
  freeOver: 10000,
}
