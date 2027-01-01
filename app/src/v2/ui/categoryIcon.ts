import type { CATEGORY_ICON_NAMES } from '@/lib/categoryIconNames'
import type { IconName } from './iconNames'

/**
 * O banco guarda nomes do Lucide (`Category.icon`), que a v1 continua lendo. A v2 só traduz na
 * exibição; ao salvar uma categoria, grava o nome do Lucide (design/v2/DESIGN.md §7.11).
 */
const CATEGORY_ICONS: Record<(typeof CATEGORY_ICON_NAMES)[number], IconName> = {
  utensils: 'restaurant',
  'shopping-cart': 'shopping_cart',
  car: 'directions_car',
  home: 'home',
  heart: 'favorite',
  plane: 'flight',
  'graduation-cap': 'school',
  tv: 'tv',
  wrench: 'build',
  briefcase: 'work',
  gift: 'redeem',
  tag: 'sell',
}

export function categoryIconName(saved: string): IconName {
  return Object.hasOwn(CATEGORY_ICONS, saved)
    ? CATEGORY_ICONS[saved as keyof typeof CATEGORY_ICONS]
    : 'sell'
}
