import { Component, computed, input } from '@angular/core';

/** Read-only stars; 4.5 fills four and a half. */
@Component({
  selector: 'app-stars',
  standalone: true,
  template: `<span class="s" role="img" [attr.aria-label]="value() + ' / 5'" [style.font-size.px]="size()">★★★★★<i [style.width.%]="fill()">★★★★★</i></span>`,
  styles: [`
    :host { display: inline-flex; line-height: 1; }
    .s { position: relative; display: inline-block; color: #e3d9c4; letter-spacing: .06em; white-space: nowrap; line-height: 1; font-family: Arial, sans-serif; }
    i { position: absolute; left: 0; top: 0; overflow: hidden; color: var(--gold-500); font-style: normal; }
  `],
})
export class StarsComponent {
  value = input.required<number>();
  size = input(18);
  fill = computed(() => Math.max(0, Math.min(100, this.value() * 20)));
}
