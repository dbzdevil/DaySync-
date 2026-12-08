import { buildFreePhotoSearchQuery } from './taskVisuals';

export interface FreePhotoResult {
  imageUrl: string;
  pageTitle: string;
  source: 'wikipedia';
}

interface WikiSearchPage {
  title?: string;
  index?: number;
  thumbnail?: {
    source?: string;
    width?: number;
    height?: number;
  };
}

/**
 * Fetches a free, keyless editorial thumbnail from Wikipedia's public CORS API.
 * Never requires an API key. Returns null cleanly if offline or no photo exists.
 */
export async function fetchFreeWikipediaPhoto(
  rawQuery: string,
  signal?: AbortSignal
): Promise<FreePhotoResult | null> {
  const query = buildFreePhotoSearchQuery(rawQuery);
  if (!query) return null;

  const url =
    'https://en.wikipedia.org/w/api.php' +
    `?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}` +
    '&gsrlimit=5&prop=pageimages&piprop=thumbnail&pithumbsize=960&format=json&origin=*';

  try {
    const response = await fetch(url, {
      method: 'GET',
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return null;

    const data = (await response.json()) as {
      query?: { pages?: Record<string, WikiSearchPage> };
    };
    const pages = Object.values(data.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 99) - (b.index ?? 99)
    );

    for (const page of pages) {
      const src = page.thumbnail?.source;
      if (src && !src.toLowerCase().endsWith('.svg')) {
        return {
          imageUrl: src,
          pageTitle: page.title ?? query,
          source: 'wikipedia',
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Compresses an uploaded image file client-side to a crisp 16:9-friendly JPEG data URL
 * so custom task covers persist smoothly in localStorage without bloating quota.
 */
export async function compressUploadedImage(file: File, maxWidth = 840): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose a valid image file (JPG, PNG, or WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the selected image.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } catch {
          resolve(String(reader.result));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
