export interface CuisineMeta {
  key: string;
  label: string;
  emoji: string;
  description: string;
}

export const CUISINES: CuisineMeta[] = [
  { key: 'indian',       label: 'Indian',        emoji: '🪔', description: 'North & South Indian family classics' },
  { key: 'south_indian', label: 'South Indian',   emoji: '🍚', description: 'Idli, dosa, sambar and rice dishes' },
  { key: 'italian',      label: 'Italian',        emoji: '🍝', description: 'Pasta, pizza, risotto' },
  { key: 'chinese',      label: 'Chinese',        emoji: '🥢', description: 'Stir-fries, fried rice, noodles' },
  { key: 'mediterranean',label: 'Mediterranean',  emoji: '🫒', description: 'Fresh, light and healthy' },
  { key: 'thai',         label: 'Thai',           emoji: '🌿', description: 'Curries, stir-fries, noodle soups' },
  { key: 'mexican',      label: 'Mexican',        emoji: '🌮', description: 'Tacos, burritos, bowls' },
  { key: 'japanese',     label: 'Japanese',       emoji: '🍱', description: 'Sushi, ramen, teriyaki' },
] as const

export const CUISINE_KEYS = CUISINES.map((c) => c.key) as string[]

export const DEFAULT_CUISINES = ['indian'] as const
