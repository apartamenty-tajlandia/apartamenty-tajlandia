import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-admin-pager',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pages() > 1) {
      <nav
        class="mt-4 flex items-center justify-end gap-2 text-sm"
        i18n-aria-label="@@admin.pagination"
        aria-label="Strony"
      >
        <button
          type="button"
          class="rounded-full p-2 hover:bg-sand-100 disabled:opacity-40"
          [disabled]="page() <= 1"
          (click)="pageChange.emit(page() - 1)"
          i18n-aria-label="@@admin.previousPage"
          aria-label="Poprzednia strona"
        >
          <app-icon name="chevron-left" [size]="16" />
        </button>
        <span i18n="@@admin.pageOf">Strona {{ page() }} z {{ pages() }}</span>
        <button
          type="button"
          class="rounded-full p-2 hover:bg-sand-100 disabled:opacity-40"
          [disabled]="page() >= pages()"
          (click)="pageChange.emit(page() + 1)"
          i18n-aria-label="@@admin.nextPage"
          aria-label="Następna strona"
        >
          <app-icon name="chevron-right" [size]="16" />
        </button>
      </nav>
    }
  `,
})
export class AdminPagerComponent {
  readonly page = input.required<number>();
  readonly total = input.required<number>();
  readonly limit = input.required<number>();
  readonly pageChange = output<number>();

  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.limit())));
}
