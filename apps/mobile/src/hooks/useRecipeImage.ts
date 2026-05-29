/**
 * useRecipeImage — resolves an image URL for any recipe/activity/festival.
 * Provider is controlled by EXPO_PUBLIC_IMAGE_PROVIDER env var.
 * Never call image providers directly from screen components — use this hook.
 */

import { useQuery } from '@tanstack/react-query';

type ImageProvider = 'unsplash' | 'pexels' | 'supabase' | 'ai';
type ImageCategory = 'meal' | 'activity' | 'festival' | 'decor';

export interface RecipeImageResult {
  uri: string;
  credit?: string;      // Unsplash requires photographer attribution
  blurhash?: string;
}

// Primary search query per category
const UNSPLASH_PRIMARY_QUERIES: Record<ImageCategory, (name: string) => string> = {
  meal:     (name) => `${name} Indian food photography`,
  activity: (name) => `${name} children activity`,
  festival: (name) => `${name} Indian celebration`,
  decor:    (name) => `${name} Indian home decoration`,
};

// Specific decor queries — more precise than generic append
const DECOR_SPECIFIC_QUERIES: Record<string, string> = {
  'Marigold Toran':  'marigold flower decoration Indian home',
  'Fairy Lights':    'fairy lights warm glow home decoration',
  'Diya Clusters':   'clay diya oil lamp Indian festival',
  'Floor Rangoli':   'rangoli design colorful floor art',
  'Paper Lanterns':  'paper lantern decoration craft',
  'Chalk Rangoli':   'chalk rangoli drawing colorful',
};

// Fallback queries tried when primary returns zero results
const UNSPLASH_FALLBACK_QUERIES: Record<ImageCategory, string[]> = {
  meal:     ['Indian food curry photography', 'Indian cuisine dish'],
  activity: ['children craft activity indoor', 'kids art project creative'],
  festival: ['Indian festival celebration colorful'],
  decor:    ['Indian home decor traditional', 'festival decoration'],
};

// Log Unsplash key presence once per app session (dev only)
let _keyLogged = false;

class UnsplashRateLimitError extends Error {
  constructor(status: number) {
    super(`Unsplash rate limited: ${status}`);
  }
}

async function unsplashSearch(query: string, accessKey: string, width = 520): Promise<RecipeImageResult | null> {
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=3&orientation=squarish`;
  const res = await fetch(url, { headers: { Authorization: `Client-ID ${accessKey}` } });

  if (res.status === 403 || res.status === 429) throw new UnsplashRateLimitError(res.status);
  if (!res.ok) throw new Error(`Unsplash error: ${res.status}`);

  const json = await res.json() as {
    results: Array<{ urls: { regular: string }; user: { name: string }; blur_hash?: string }>;
  };
  const photo = json.results[0];
  if (!photo) return null;

  return {
    uri: `${photo.urls.regular}&w=${width}&q=85`,
    credit: photo.user.name,
    blurhash: photo.blur_hash,
  };
}

async function fetchUnsplashImage(name: string, category: ImageCategory, width = 520): Promise<RecipeImageResult> {
  const accessKey = process.env['EXPO_PUBLIC_UNSPLASH_ACCESS_KEY'];

  if (__DEV__ && !_keyLogged) {
    _keyLogged = true;
    console.log('[useRecipeImage] Unsplash key present:', !!accessKey);
  }

  if (!accessKey) throw new Error('EXPO_PUBLIC_UNSPLASH_ACCESS_KEY not set');

  // For decor, check specific query map before falling back to generic
  const primaryQuery = category === 'decor' && DECOR_SPECIFIC_QUERIES[name]
    ? DECOR_SPECIFIC_QUERIES[name]!
    : UNSPLASH_PRIMARY_QUERIES[category](name);

  const result = await unsplashSearch(primaryQuery, accessKey, width);
  if (result) return result;

  // Primary returned 0 results — try fallbacks
  for (const fallback of UNSPLASH_FALLBACK_QUERIES[category]) {
    const fallbackResult = await unsplashSearch(fallback, accessKey, width);
    if (fallbackResult) return fallbackResult;
  }

  throw new Error('No image found');
}

async function fetchSupabaseImage(name: string): Promise<RecipeImageResult> {
  const baseUrl = process.env['EXPO_PUBLIC_SUPABASE_URL'];
  const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  return {
    uri: `${baseUrl}/storage/v1/object/public/recipe-images/${slug}.webp`,
  };
}

export function useRecipeImage(name: string, category: ImageCategory, width?: number) {
  const provider = (process.env['EXPO_PUBLIC_IMAGE_PROVIDER'] ?? 'unsplash') as ImageProvider;

  return useQuery<RecipeImageResult, Error>({
    queryKey: ['recipeImage', provider, name, category, width],
    queryFn: async () => {
      switch (provider) {
        case 'unsplash':
          return fetchUnsplashImage(name, category, width);
        case 'supabase':
          return fetchSupabaseImage(name);
        default:
          return fetchUnsplashImage(name, category, width);
      }
    },
    staleTime: 1000 * 60 * 60 * 4, // 4 hours — align with API cache TTL
    retry: (failureCount, error) => {
      // Don't retry rate limit errors — we'd just hit the limit again
      if (error instanceof UnsplashRateLimitError) return false;
      return failureCount < 1;
    },
    retryDelay: 2000,
  });
}
