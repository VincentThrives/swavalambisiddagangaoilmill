import { Pipe, PipeTransform } from '@angular/core';

/**
 * An illustrated can, drawn as an SVG, for any oil that has no real photo yet.
 * It always carries the oil's correct name, so a customer never sees one oil's photo
 * under another oil's name. Upload a real photo in the admin page and it replaces this.
 */
export interface OilArtInput {
  name?: string | null;
  productName?: string | null;
  nameKn?: string | null;
  accent?: string | null;
  slug?: string | null;
}

/** Oil colours, used when the caller (cart line, order line) doesn't know the accent. */
const ACCENT_BY_NAME: [RegExp, string][] = [
  [/groundnut|peanut/i, '#d9a441'],
  [/sunflower/i, '#f2c14e'],
  [/sesame|gingelly/i, '#a8692c'],
  [/safflower|kusube/i, '#e0b84f'],
  [/coconut/i, '#e9e2c9'],
  [/mustard/i, '#c98a1e'],
];

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

function shade(hex: string, amt: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * (amt < 0 ? v : 255 - v))));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => ch(v).toString(16).padStart(2, '0')).join('');
}

const cache = new Map<string, string>();

export function oilArt(o: OilArtInput, size?: string | null): string {
  const name = (o.name || o.productName || 'Edible Oil').trim();
  const kn = (o.nameKn || '').trim();
  const accent = o.accent || ACCENT_BY_NAME.find(([re]) => re.test(name + ' ' + (o.slug || '')))?.[1] || '#d9a441';
  const key = [name, kn, accent, size || ''].join('|');
  const hit = cache.get(key);
  if (hit) return hit;

  const oilTop = shade(accent, .25), oilMid = accent, oilLow = shade(accent, -.28);
  const big = (size || '').toUpperCase().includes('15');
  const enSize = name.length > 16 ? 30 : 36;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800">
<defs>
  <radialGradient id="bg" cx="50%" cy="62%" r="75%"><stop offset="0" stop-color="${shade(accent, .55)}"/><stop offset=".55" stop-color="#f8f1e2"/><stop offset="1" stop-color="#efe5cf"/></radialGradient>
  <linearGradient id="oil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${oilTop}"/><stop offset=".55" stop-color="${oilMid}"/><stop offset="1" stop-color="${oilLow}"/></linearGradient>
  <linearGradient id="gloss" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".18" stop-color="#fff" stop-opacity=".55"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".82" stop-color="#fff" stop-opacity="0"/><stop offset=".9" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="cap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fd1c1"/><stop offset="1" stop-color="#1e9a8b"/></linearGradient>
</defs>
<rect width="600" height="800" fill="url(#bg)"/>
<ellipse cx="300" cy="735" rx="${big ? 230 : 200}" ry="26" fill="#000" opacity=".14"/>
${big
  ? `<rect x="80" y="150" width="440" height="580" rx="26" fill="#d7d9dc"/><rect x="80" y="150" width="440" height="580" rx="26" fill="url(#gloss)"/>
     <rect x="96" y="166" width="408" height="548" rx="18" fill="none" stroke="#b9bcc0" stroke-width="3"/>
     <rect x="250" y="104" width="100" height="56" rx="10" fill="url(#cap)"/>`
  : `<path d="M215 120 C215 70 385 70 385 120" fill="none" stroke="url(#cap)" stroke-width="22" stroke-linecap="round"/>
     <rect x="250" y="96" width="100" height="70" rx="14" fill="url(#cap)"/>
     <path d="M190 190 Q190 160 230 158 H370 Q410 160 410 190 L470 250 Q490 270 490 300 V690 Q490 728 452 728 H148 Q110 728 110 690 V300 Q110 270 130 250 Z" fill="url(#oil)"/>
     <path d="M190 190 Q190 160 230 158 H370 Q410 160 410 190 L470 250 Q490 270 490 300 V690 Q490 728 452 728 H148 Q110 728 110 690 V300 Q110 270 130 250 Z" fill="url(#gloss)"/>
     ${[330, 400, 470, 540, 610, 670].map(y => `<path d="M118 ${y} H482" stroke="#fff" stroke-opacity=".18" stroke-width="3"/>`).join('')}`}
<rect x="150" y="${big ? 250 : 330}" width="300" height="${big ? 380 : 330}" rx="16" fill="#fbf5e6" stroke="${shade(accent, -.35)}" stroke-width="3"/>
<rect x="150" y="${big ? 250 : 330}" width="300" height="58" rx="16" fill="#1f3d2b"/>
<rect x="150" y="${big ? 290 : 370}" width="300" height="18" fill="#1f3d2b"/>
<text x="300" y="${big ? 286 : 366}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="22" font-weight="700" fill="#f0cd7f">Swavalambi Siddaganga</text>
${kn ? `<text x="300" y="${big ? 390 : 452}" text-anchor="middle" font-family="'Noto Sans Kannada','Nirmala UI','Tunga',sans-serif" font-size="40" font-weight="700" fill="#1f3d2b">${esc(kn)}</text>` : ''}
<text x="300" y="${big ? (kn ? 448 : 410) : (kn ? 508 : 470)}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${enSize}" font-weight="700" fill="${shade(accent, -.45)}">${esc(name)}</text>
<path d="M200 ${big ? 476 : 534} H400" stroke="${accent}" stroke-width="3"/>
<text x="300" y="${big ? 516 : 574}" text-anchor="middle" font-family="Arial, sans-serif" font-size="19" font-weight="700" letter-spacing="2" fill="#2f7a4b">100% WOOD PRESSED</text>
<text x="300" y="${big ? 548 : 604}" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" fill="#6b6355">Tumakuru · Karnataka</text>
${size ? `<rect x="250" y="${big ? 572 : 620}" width="100" height="34" rx="17" fill="${accent}"/><text x="300" y="${big ? 596 : 644}" text-anchor="middle" font-family="Arial, sans-serif" font-size="19" font-weight="800" fill="#1f3d2b">${esc(size)}</text>` : ''}
</svg>`;
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  cache.set(key, url);
  return url;
}

/** `product | oilArt: size` → an illustrated can for that oil. */
@Pipe({ name: 'oilArt', standalone: true })
export class OilArtPipe implements PipeTransform {
  transform(o: OilArtInput | null | undefined, size?: string | null): string {
    return oilArt(o ?? {}, size);
  }
}
