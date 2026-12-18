import { Pipe, PipeTransform } from '@angular/core';

/**
 * Asks Cloudinary for a resized, auto-format (WebP/AVIF) copy: `url | cdn: 600`.
 * The original photos are 1–5 MB; at card size this serves ~40 KB. Other URLs pass through untouched.
 */
@Pipe({ name: 'cdn', standalone: true })
export class CdnPipe implements PipeTransform {
  /** `fallback` is shown when there is no photo, e.g. `p | oilArt: size`. */
  transform(url: string | null | undefined, width = 600, fallback = ''): string {
    if (!url || !url.trim()) return fallback;
    const mark = '/image/upload/';
    if (!url.includes('res.cloudinary.com') || !url.includes(mark)) return url;
    // Double width for sharp images on high-density phone screens.
    return url.replace(mark, `${mark}f_auto,q_auto,c_limit,w_${Math.round(width * 2)}/`);
  }
}
