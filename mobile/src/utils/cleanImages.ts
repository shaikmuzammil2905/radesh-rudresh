import { Product } from '../types';
import { resolveImageUrl } from '../config/api';

export const CLEAN_CATEGORY_IMAGES: Record<string, string> = {
  Marble: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=400&q=80',
  Granite: 'https://images.unsplash.com/photo-1599619351208-3e6c839d6828?auto=format&fit=crop&w=400&q=80',
  Tiles: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=400&q=80',
  'Natural Stone': 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80',
  Quartz: 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=400&q=80',
};

export const HERO_BANNER_IMAGE =
  'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1400&q=80';

const CLEAN_SLAB_PHOTOS = {
  blackMarble:
    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80',
  whiteMarble:
    'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?auto=format&fit=crop&w=800&q=80',
  blackGalaxy:
    'https://images.unsplash.com/photo-1599619351208-3e6c839d6828?auto=format&fit=crop&w=800&q=80',
  statuario:
    'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=800&q=80',
  crema:
    'https://images.unsplash.com/photo-1615529182904-14819c35db37?auto=format&fit=crop&w=800&q=80',
  tiles:
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
  naturalStone:
    'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
};

/**
 * Replaces legacy promotional banner PNGs (which have baked-in text like "Italian White Marble ₹320")
 * with clean, text-free material slab/tile photography while preserving real uploaded S3/custom photos.
 */
export function getCleanProductImage(product: Product, apiBaseUrl: string): string {
  const raw = (product.image || '').trim();
  const isLegacyPromoBanner =
    !raw ||
    raw.includes('_grand.png') ||
    raw.includes('prod_italian_white') ||
    raw.includes('prod_black_galaxy') ||
    raw.includes('prod_crema_marfil') ||
    raw.includes('prod_statuario');

  if (!isLegacyPromoBanner) {
    return resolveImageUrl(raw, apiBaseUrl);
  }

  const lower = `${product.name} ${product.category}`.toLowerCase();
  if (lower.includes('black') && lower.includes('marble')) return CLEAN_SLAB_PHOTOS.blackMarble;
  if (lower.includes('galaxy') || product.category === 'Granite') return CLEAN_SLAB_PHOTOS.blackGalaxy;
  if (lower.includes('statuario')) return CLEAN_SLAB_PHOTOS.statuario;
  if (lower.includes('crema') || lower.includes('travertine') || lower.includes('beige')) {
    return CLEAN_SLAB_PHOTOS.crema;
  }
  if (product.category === 'Tiles') return CLEAN_SLAB_PHOTOS.tiles;
  if (product.category === 'Natural Stone') return CLEAN_SLAB_PHOTOS.naturalStone;
  return CLEAN_SLAB_PHOTOS.whiteMarble;
}
