import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import type { Box, Photo } from '@/features/nutrition/types/scan';

/** Long side, in pixels, kept for reading. Larger photos are slower and read no better. */
const MAX_SIDE = 2000;

const fitLongSide = (w: number, h: number) => (Math.max(w, h) <= MAX_SIDE ? null : w >= h ? { width: MAX_SIDE } : { height: MAX_SIDE });

async function save(ctx: ReturnType<typeof ImageManipulator.manipulate>): Promise<Photo> {
  const ref = await ctx.renderAsync();
  const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.92 });
  return { uri: out.uri, width: out.width, height: out.height };
}

/** Upright and at most MAX_SIDE: the working copy every later step starts from. */
export function normalizePhoto(uri: string, width: number, height: number): Promise<Photo> {
  const ctx = ImageManipulator.manipulate(uri);
  const size = fitLongSide(width, height);
  return save(size ? ctx.resize(size) : ctx);
}

export function rotatePhoto(photo: Photo, degrees: 90 | -90): Promise<Photo> {
  return save(ImageManipulator.manipulate(photo.uri).rotate(degrees));
}

/** Crops to the box (0-1 of the photo). A full box returns a plain copy. */
export function cropPhoto(photo: Photo, box: Box): Promise<Photo> {
  const full = box.x <= 0.001 && box.y <= 0.001 && box.width >= 0.999 && box.height >= 0.999;
  const ctx = ImageManipulator.manipulate(photo.uri);
  if (full) return save(ctx);
  return save(
    ctx.crop({
      originX: Math.round(box.x * photo.width),
      originY: Math.round(box.y * photo.height),
      width: Math.max(1, Math.round(box.width * photo.width)),
      height: Math.max(1, Math.round(box.height * photo.height)),
    }),
  );
}

/**
 * Deletes the label photos this flow made. Only files inside the app's own cache are touched,
 * so the original in the phone's gallery is never removed.
 */
export function discardPhotos(uris: string[]) {
  const cache = Paths.cache.uri;
  for (const uri of new Set(uris)) {
    if (!uri.startsWith(cache)) continue;
    try {
      const f = new File(uri);
      if (f.exists) f.delete();
    } catch {
      // Already gone; the OS also clears this cache on its own.
    }
  }
}
