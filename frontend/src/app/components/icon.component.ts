import { Component, computed, input } from '@angular/core';

/** Hand-drawn line icons for the storefront (replaces emoji so it looks consistent everywhere). */
const PATHS: Record<string, string> = {
  leaf: 'M5 19c0-8 5-13 15-14-1 10-6 15-14 15M5 19l7-7',
  drop: 'M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11Zm-2.5 11.5a2.6 2.6 0 0 0 2.5 2.5',
  noflask: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M3 3l18 18',
  badge: 'M12 3l2.4 1.6 2.9-.1.9 2.7 2.3 1.8-.9 2.7.9 2.8-2.3 1.7-.9 2.8-2.9-.1L12 21l-2.4-1.6-2.9.1-.9-2.8-2.3-1.7.9-2.8-.9-2.7 2.3-1.8.9-2.7 2.9.1L12 3Zm-3 9 2 2 4-4',
  farm: 'M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6',
  truck: 'M3 6h11v10H3zM14 9h4l3 3v4h-7M7.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6l8-3Zm-3.5 9 2.5 2.5 4.5-4.5',
  flame: 'M12 21a6 6 0 0 0 6-6c0-4-3-6-3-9-2 1-3 3-3 5-1-1-2-2-2-4-2 2-4 5-4 8a6 6 0 0 0 6 6Z',
  thermo: 'M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0Zm2 3v-5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4l3 2',
  jar: 'M8 3h8M9 3v3L6 8v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8l-3-2V3M6 12h12',
  lamp: 'M12 3s2 2.2 2 4a2 2 0 0 1-4 0c0-1.8 2-4 2-4ZM4 13h16c0 3.3-3.6 6-8 6s-8-2.7-8-6ZM9 21h6',
  pan: 'M3 11h13v1a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-1Zm13 1h5M7 7c0-1 1-1 1-2M11 7c0-1 1-1 1-2',
  heart: 'M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z',
  palm: 'M12 21v-9M12 12C10 7 6 6 3 7c3 0 6 2 9 5Zm0 0c2-5 6-6 9-5-3 0-6 2-9 5Zm0 0c-1-4 1-7 3-8-1 2-2 5-3 8Z',
  salad: 'M3 12h18a9 9 0 0 1-18 0Zm5-2c0-2 1.5-4 4-4s4 2 4 4M12 6V3',
  check: 'M5 12.5 10 17l9-10',
  x: 'M6 6l12 12M18 6 6 18',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8L12 3.5Z',
  arrow: 'M5 12h14m-5-5 5 5-5 5',
  chat: 'M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5ZM8.5 11.5h.01M12.5 11.5h.01M16.5 11.5h.01',
  mic: 'M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 1 0-7 0v5A3.5 3.5 0 0 0 12 15Zm-7-3.5a7 7 0 0 0 14 0M12 18.5V22M8.5 22h7',
  send: 'M4 12 20.5 4 16 20.5l-4-7L4 12Zm8 1.5L20.5 4',
  speaker: 'M4 9.5v5h3.5L13 19V5L7.5 9.5H4ZM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11',
  mute: 'M4 9.5v5h3.5L13 19V5L7.5 9.5H4ZM17 9.5l5 5M22 9.5l-5 5',
  quote: 'M7 17c-2 0-3-1.5-3-3.5C4 10 6 7 9 6l.5 1C8 8 7 9.5 7 11c2 0 3 1 3 3s-1.4 3-3 3Zm9 0c-2 0-3-1.5-3-3.5 0-3.5 2-6.5 5-7.5l.5 1C17 8 16 9.5 16 11c2 0 3 1 3 3s-1.4 3-3 3Z',
};

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `<svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    [attr.stroke-width]="stroke()" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="d()" /></svg>`,
  styles: [`:host { display: inline-grid; place-items: center; line-height: 0; }`],
})
export class IconComponent {
  name = input.required<string>();
  size = input(22);
  stroke = input(1.7);
  d = computed(() => PATHS[this.name()] ?? '');
}
