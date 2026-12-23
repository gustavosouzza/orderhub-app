import { useState } from 'react'
import type { ReactElement } from 'react'

/**
 * Ilustrações vetoriais dos itens do cardápio. Ficam no próprio bundle, então o catálogo
 * funciona sem depender de imagens externas (e sem direitos de imagem de terceiros).
 */

const Bun = ({ y, top }: { y: number; top: boolean }) =>
  top ? (
    <g>
      <path d={`M48 ${y}c0-26 23-42 52-42s52 16 52 42z`} fill="#f2a43a" />
      <path d={`M56 ${y - 6}c4-18 22-30 44-30`} stroke="#f8c77a" strokeWidth="5" strokeLinecap="round" fill="none" />
      {[[78, -24], [96, -30], [114, -24], [88, -16], [108, -14], [124, -14]].map(([x, dy]) => (
        <ellipse key={`${x}${dy}`} cx={x} cy={y + dy} rx="3.2" ry="1.8" fill="#fff4dc" />
      ))}
    </g>
  ) : (
    <path d={`M50 ${y}h100c0 12-8 18-18 18H68c-10 0-18-6-18-18z`} fill="#e8952e" />
  )

const Lettuce = ({ y }: { y: number }) => (
  <path
    d={`M44 ${y}c6-6 10 4 16-2s10 4 16-2 10 4 16-2 10 4 16-2 10 4 16-2 10 4 16-2 10 4 16 0v6H44z`}
    fill="#5cb85c"
  />
)

const Cheese = ({ y }: { y: number }) => (
  <path d={`M48 ${y}h104l-10 8-8 10-8-10H78l-8 12-8-12-14-8z`} fill="#ffcc33" />
)

const Patty = ({ y, color = '#6b3a1e' }: { y: number; color?: string }) => (
  <rect x="50" y={y} width="100" height="13" rx="6.5" fill={color} />
)

function Burger({ variant }: { variant: 'classic' | 'bacon' | 'chicken' | 'veggie' }) {
  if (variant === 'bacon') {
    return (
      <g>
        <Bun y={104} top={false} />
        <Patty y={93} />
        <Cheese y={89} />
        <Patty y={77} />
        <path d="M46 76c10-6 18 4 28-2s18 4 28-2 18 4 28-2 14 2 22-2v6c-8 4-12 0-22 2s-18-4-28 2-18-4-28 2-18-4-28 2z" fill="#c0392b" />
        <Cheese y={70} />
        <Bun y={70} top />
      </g>
    )
  }
  const patty = variant === 'chicken' ? '#d98a2b' : variant === 'veggie' ? '#7a9a3a' : '#6b3a1e'
  return (
    <g>
      <Bun y={104} top={false} />
      <Patty y={90} color={patty} />
      {variant === 'chicken' && [60, 74, 88, 102, 116, 130].map((x) => <circle key={x} cx={x} cy={92} r="3" fill="#f0a845" />)}
      {variant !== 'chicken' && <Cheese y={86} />}
      <rect x="58" y="80" width="84" height="6" rx="3" fill="#e74c3c" />
      <Lettuce y={76} />
      <Bun y={76} top />
    </g>
  )
}

function Fries() {
  const sticks = [62, 72, 82, 92, 102, 112, 122, 132]
  return (
    <g>
      {sticks.map((x, i) => (
        <rect key={x} x={x} y={30 + (i % 3) * 8} width="9" height="60" rx="2" fill={i % 2 ? '#ffd35c' : '#ffc533'} transform={`rotate(${(i - 3.5) * 3} ${x} 90)`} />
      ))}
      <path d="M54 70h92l-10 52H64z" fill="#e23b2e" />
      <path d="M54 70h92l-2 10H56z" fill="#c62d22" />
      <circle cx="100" cy="96" r="11" fill="#fff" opacity="0.9" />
      <path d="M95 96l4 4 7-8" stroke="#e23b2e" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  )
}

function OnionRings() {
  return (
    <g>
      <ellipse cx="100" cy="116" rx="58" ry="8" fill="#000" opacity="0.08" />
      {[
        [76, 96],
        [122, 98],
        [99, 72],
      ].map(([cx, cy]) => (
        <g key={`${cx}${cy}`}>
          <circle cx={cx} cy={cy} r="24" fill="#e7a33c" />
          <circle cx={cx} cy={cy} r="12" fill="#fff7e6" />
          <circle cx={cx - 8} cy={cy - 12} r="3" fill="#f6c46c" />
          <circle cx={cx + 12} cy={cy + 4} r="2.5" fill="#f6c46c" />
        </g>
      ))}
    </g>
  )
}

function Coxinhas() {
  const drop = (x: number, y: number, s: number) => (
    <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0-34c10 14 24 30 24 44a24 24 0 0 1-48 0c0-14 14-30 24-44z" fill="#d9822b" />
      <path d="M-12 4a14 14 0 0 0 8 16" stroke="#f0ac55" strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  )
  return (
    <g>
      <ellipse cx="100" cy="118" rx="62" ry="8" fill="#000" opacity="0.08" />
      {drop(70, 96, 0.9)}
      {drop(130, 96, 0.9)}
      {drop(100, 88, 1.05)}
    </g>
  )
}

function Soda() {
  return (
    <g>
      <ellipse cx="100" cy="122" rx="30" ry="6" fill="#000" opacity="0.08" />
      <rect x="74" y="34" width="52" height="88" rx="10" fill="#e23b2e" />
      <rect x="74" y="34" width="52" height="10" rx="5" fill="#c9ccd1" />
      <rect x="74" y="112" width="52" height="10" rx="5" fill="#c9ccd1" />
      <path d="M74 70c18 10 34-10 52 0v14c-18-10-34 10-52 0z" fill="#fff" />
      <rect x="82" y="48" width="6" height="60" rx="3" fill="#fff" opacity="0.25" />
    </g>
  )
}

function Juice() {
  return (
    <g>
      <rect x="104" y="22" width="5" height="44" rx="2.5" fill="#2ecc71" transform="rotate(14 106 44)" />
      <path d="M70 46h60l-7 76H77z" fill="#fff" opacity="0.7" />
      <path d="M72 60h56l-6 62H78z" fill="#ff9f1c" />
      <circle cx="132" cy="50" r="16" fill="#ffb84d" />
      <circle cx="132" cy="50" r="11" fill="#ffd28a" />
      <path d="M132 39v22M121 50h22M124 42l16 16M140 42l-16 16" stroke="#ffb84d" strokeWidth="1.5" />
    </g>
  )
}

function Milkshake() {
  return (
    <g>
      <rect x="108" y="10" width="6" height="50" rx="3" fill="#e74c3c" transform="rotate(12 111 35)" />
      <path d="M72 58h56l-8 66H80z" fill="#7b4a2a" />
      <path d="M72 58h56l-2 10H74z" fill="#5e3520" />
      <path d="M70 58c0-10 8-16 14-14 2-10 12-14 18-10 6-6 18-2 18 8 8 0 12 8 8 16z" fill="#fffaf2" />
      <circle cx="100" cy="34" r="7" fill="#d62839" />
      <path d="M100 27c2-6 6-8 10-8" stroke="#3b7a2a" strokeWidth="2" fill="none" />
    </g>
  )
}

function Brownie() {
  return (
    <g>
      <ellipse cx="100" cy="112" rx="64" ry="10" fill="#fff" />
      <path d="M62 78l38-12 38 12v26l-38 10-38-10z" fill="#5a3220" />
      <path d="M62 78l38-12 38 12-38 10z" fill="#7a4a2e" />
      <circle cx="100" cy="64" r="20" fill="#fff6e0" />
      <path d="M82 70c6 6 12 0 18 6s12 0 18-6" stroke="#fff6e0" strokeWidth="6" fill="none" />
      <path d="M90 52c4-4 10-4 14 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  )
}

function Cake() {
  return (
    <g>
      <ellipse cx="100" cy="112" rx="62" ry="11" fill="#fff" />
      <path d="M68 108c0-34 14-52 32-52s32 18 32 52z" fill="#4a2617" />
      <path d="M78 98c0 10 6 14 6 6 0 8 8 8 8 0 0 10 8 10 8 2" stroke="#2c140b" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M80 70c6-8 14-10 20-10" stroke="#6b3a24" strokeWidth="4" strokeLinecap="round" fill="none" />
      <circle cx="100" cy="52" r="6" fill="#d62839" />
      <path d="M128 92c10-6 16 2 12 10" stroke="#f3e2c7" strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  )
}

type ArtKey = 'burger' | 'bacon' | 'chicken' | 'veggie' | 'fries' | 'rings' | 'coxinha' | 'soda' | 'juice' | 'shake' | 'brownie' | 'cake'

const ART: Record<ArtKey, () => ReactElement> = {
  burger: () => <Burger variant="classic" />,
  bacon: () => <Burger variant="bacon" />,
  chicken: () => <Burger variant="chicken" />,
  veggie: () => <Burger variant="veggie" />,
  fries: Fries,
  rings: OnionRings,
  coxinha: Coxinhas,
  soda: Soda,
  juice: Juice,
  shake: Milkshake,
  brownie: Brownie,
  cake: Cake,
}

const KEYWORDS: [string, ArtKey][] = [
  ['coxinha', 'coxinha'],
  ['bacon', 'bacon'],
  ['crispy', 'chicken'],
  ['frango', 'chicken'],
  ['veggie', 'veggie'],
  ['burger', 'burger'],
  ['batata', 'fries'],
  ['onion', 'rings'],
  ['cebola', 'rings'],
  ['refrigerante', 'soda'],
  ['suco', 'juice'],
  ['milkshake', 'shake'],
  ['brownie', 'brownie'],
  ['petit', 'cake'],
  ['bolo', 'cake'],
]

const CATEGORY_FALLBACK: Record<string, ArtKey> = {
  Lanches: 'burger',
  'Porções': 'fries',
  Bebidas: 'soda',
  Sobremesas: 'brownie',
}

const CATEGORY_BG: Record<string, string> = {
  Lanches: 'from-orange-500/25 to-stone-900',
  'Porções': 'from-amber-500/25 to-stone-900',
  Bebidas: 'from-sky-500/25 to-stone-900',
  Sobremesas: 'from-rose-500/25 to-stone-900',
}

function pickArt(name: string, category: string): ArtKey {
  const normalized = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  return KEYWORDS.find(([word]) => normalized.includes(word))?.[1] ?? CATEGORY_FALLBACK[category] ?? 'burger'
}

export function FoodArt({
  name,
  category,
  imageUrl,
  className = '',
}: {
  name: string
  category: string
  imageUrl?: string | null
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  if (imageUrl && !failed) {
    return (
      <img
        src={imageUrl}
        alt=""
        className={`bg-stone-800 object-cover ${className}`}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    )
  }
  const Art = ART[pickArt(name, category)]
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${CATEGORY_BG[category] ?? 'from-stone-800 to-stone-900'} ${className}`}>
      <svg viewBox="0 0 200 150" className="absolute inset-0 size-full" aria-hidden="true">
        <circle cx="100" cy="80" r="58" fill="#fff" opacity="0.55" />
        <Art />
      </svg>
    </div>
  )
}
