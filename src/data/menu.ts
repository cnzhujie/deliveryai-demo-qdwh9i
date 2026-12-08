import hotpot from '@/assets/hotpot.jpg'
import vegetables from '@/assets/vegetables.jpg'
import beef from '@/assets/beef.jpg'
import broth from '@/assets/broth.jpg'
import type { Product } from '@/types'

export const categories = ['menu.cat.recommend', 'menu.cat.broth', 'menu.cat.meat', 'menu.cat.seafood', 'menu.cat.veggie', 'menu.cat.staple']

export const tableAreas: Record<string, string> = {
  'A08': 'bind.area.hall',
  'B12': 'bind.area.booth',
  'C06': 'bind.area.room',
  'D03': 'bind.area.window',
}

export const products: Product[] = [
  {
    id: 'p1', name: 'menu.p1.name', category: 'menu.cat.broth', price: 68,
    description: 'menu.p1.desc', image: hotpot, badge: 'menu.badge.popular',
    options: { flavor: ['menu.option.tomato_beef', 'menu.option.mushroom_beef'], spicy: ['menu.option.mild', 'menu.option.medium', 'menu.option.heavy', 'menu.option.super_spicy'] },
  },
  {
    id: 'p2', name: 'menu.p2.name', category: 'menu.cat.broth', price: 59,
    description: 'menu.p2.desc', image: broth, badge: 'menu.badge.signature',
    options: { spicy: ['menu.option.mild', 'menu.option.medium', 'menu.option.heavy', 'menu.option.super_spicy'] },
  },
  {
    id: 'p3', name: 'menu.p3.name', category: 'menu.cat.meat', price: 42,
    description: 'menu.p3.desc', image: beef, badge: 'menu.badge.chef', orderedCount: 1,
    options: { portion: ['menu.option.half', 'menu.option.full'], flavor: ['menu.option.original', 'menu.option.spicy_marinate'] },
  },
  {
    id: 'p4', name: 'menu.p4.name', category: 'menu.cat.meat', price: 48,
    description: 'menu.p4.desc', image: beef,
    options: { portion: ['menu.option.half', 'menu.option.full'] },
  },
  {
    id: 'p5', name: 'menu.p5.name', category: 'menu.cat.seafood', price: 39,
    description: 'menu.p5.desc', image: hotpot, badge: 'menu.badge.new', orderedCount: 2,
    options: { portion: ['menu.option.half', 'menu.option.full'] },
  },
  {
    id: 'p6', name: 'menu.p6.name', category: 'menu.cat.seafood', price: 46,
    description: 'menu.p6.desc', image: hotpot,
    options: { portion: ['menu.option.half', 'menu.option.full'] },
  },
  {
    id: 'p7', name: 'menu.p7.name', category: 'menu.cat.veggie', price: 28,
    description: 'menu.p7.desc', image: vegetables, orderedCount: 1,
    options: { portion: ['menu.option.half', 'menu.option.full'] },
  },
  {
    id: 'p8', name: 'menu.p8.name', category: 'menu.cat.veggie', price: 32,
    description: 'menu.p8.desc', image: vegetables,
    options: { portion: ['menu.option.half', 'menu.option.full'] },
  },
  {
    id: 'p9', name: 'menu.p9.name', category: 'menu.cat.staple', price: 16,
    description: 'menu.p9.desc', image: broth,
    options: { portion: ['menu.option.half', 'menu.option.full'] },
  },
  {
    id: 'p10', name: 'menu.p10.name', category: 'menu.cat.staple', price: 18,
    description: 'menu.p10.desc', image: vegetables,
    options: { flavor: ['menu.option.less_ice', 'menu.option.normal_ice', 'menu.option.no_ice'] },
  },
]

export const getProduct = (id: string) => products.find((product) => product.id === id)

// 首页「今日推荐」选品：营销标识优先级（人气 No.1 > 招牌 > 主厨推荐 > 新品）。
export const RECOMMEND_BADGE_PRIORITY: readonly string[] = [
  'menu.badge.popular',
  'menu.badge.signature',
  'menu.badge.chef',
  'menu.badge.new',
]

/**
 * 按营销标识优先级取推荐菜；不足时按 orderedCount 降序、再按菜单原始顺序补齐。
 * 纯函数：不修改 products 与 Product 对象，不足时返回实际数量，不填充占位。
 */
export function getRecommendedProducts(limit = 3): Product[] {
  if (limit <= 0) return []

  const ranked = products.map((product, index) => ({ product, index }))
  const prioritized = ranked
    .filter(({ product }) => !!product.badge && RECOMMEND_BADGE_PRIORITY.includes(product.badge))
    .sort((a, b) => {
      const priorityA = RECOMMEND_BADGE_PRIORITY.indexOf(a.product.badge as string)
      const priorityB = RECOMMEND_BADGE_PRIORITY.indexOf(b.product.badge as string)
      return priorityA - priorityB || a.index - b.index
    })
    .slice(0, limit)

  if (prioritized.length >= limit) return prioritized.map(({ product }) => product)

  const picked = new Set(prioritized.map(({ product }) => product.id))
  const fillers = ranked
    .filter(({ product }) => !picked.has(product.id))
    .sort((a, b) => (b.product.orderedCount ?? 0) - (a.product.orderedCount ?? 0) || a.index - b.index)
    .slice(0, limit - prioritized.length)

  return [...prioritized, ...fillers].map(({ product }) => product)
}

// 模块级派生结果：当前静态数据下为 p1 人气 No.1、p2 招牌、p3 主厨推荐。
export const recommendedProducts = getRecommendedProducts()
