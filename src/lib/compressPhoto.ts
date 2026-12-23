import imageCompression from 'browser-image-compression';

// Rules cap dataUrl at 400k chars; these limits keep a typical photo around 100-120 KB.
export async function compressToDataUrl(file: File): Promise<string> {
  const out = await imageCompression(file, {
    maxWidthOrHeight: 1080, fileType: 'image/webp', initialQuality: 0.72, maxSizeMB: 0.15, useWebWorker: true,
  });
  const url = await imageCompression.getDataUrlFromFile(out);
  // Some older browsers silently fall back to PNG/JPEG when they can't encode WebP.
  if (!url.startsWith('data:image/webp;base64,')) throw new Error("This browser couldn't convert that photo to WebP.");
  if (url.length >= 400_000) throw new Error('That photo is still too big after compressing. Try a different one.');
  return url;
}
