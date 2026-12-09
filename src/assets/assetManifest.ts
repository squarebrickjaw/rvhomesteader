import type { NeighborId } from '../sim/types';

/**
 * ============================================================================
 * PAID ART & RESKIN ASSET MANIFEST
 * ============================================================================
 * Drop custom PNG/WebP/SVG files into `public/assets/...` and paste their paths
 * below (e.g. `'/assets/rv_exterior.png'`) to reskin any canvas prop or portrait.
 *
 * When a slot is `null` (or fails to load), the renderer automatically falls
 * back to the built-in Mojave Solarpunk vector/canvas art. Hitboxes in
 * `src/sim/worldGeometry.ts` never change when swapping artwork.
 */

export interface AssetManifest {
  portraits: Record<NeighborId, string | null>;
  avatar: {
    standingSprite: string | null;
  };
  structures: {
    rvExterior: string | null;
    mailbox: string | null;
    waterStation: string | null;
    powerPedestal: string | null;
    solarPanel: string | null;
    windTurbine: string | null;
    gardenPergola: string | null;
    joshuaTree: string | null;
    rvInteriorBackdrop: string | null;
  };
  sky: {
    backdropOverlay: string | null;
  };
}

export const ASSET_MANIFEST: AssetManifest = {
  portraits: {
    ELENA: null,
    KOJI: null,
    MATEO: null,
    SAMIRA: null,
  },
  avatar: {
    standingSprite: null,
  },
  structures: {
    rvExterior: null,
    mailbox: null,
    waterStation: null,
    powerPedestal: null,
    solarPanel: null,
    windTurbine: null,
    gardenPergola: null,
    joshuaTree: null,
    rvInteriorBackdrop: null,
  },
  sky: {
    backdropOverlay: null,
  },
};

const imageCache = new Map<string, HTMLImageElement | 'FAILED'>();

/**
 * Lazily preloads and caches optional paid art URLs for HTML5 Canvas painters.
 * Returns a ready `HTMLImageElement` once decoded, or `null` while loading / unset.
 */
export function loadManifestImage(url: string | null): HTMLImageElement | null {
  if (!url || typeof Image === 'undefined') return null;

  const cached = imageCache.get(url);
  if (cached === 'FAILED') return null;
  if (cached) {
    return cached.complete && cached.naturalWidth > 0 ? cached : null;
  }

  const img = new Image();
  img.decoding = 'async';
  img.onerror = () => {
    imageCache.set(url, 'FAILED');
  };
  img.src = url;
  imageCache.set(url, img);
  return null;
}
