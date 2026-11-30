import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-not-found',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="container-page py-28 text-center">
      <p class="eyebrow">404</p>
      <h1 class="mt-2 text-4xl font-semibold" i18n="@@notFound.title">Ta strona odpłynęła</h1>
      <p class="mt-2 text-muted" i18n="@@notFound.text">
        Nie ma tu niczego. Wróć na stronę główną albo przejrzyj apartamenty.
      </p>
      <div class="mt-6 flex justify-center gap-3">
        <a routerLink="/" class="btn-primary" i18n="@@nav.home">Strona główna</a>
        <a
          routerLink="/apartamenty"
          class="rounded-full px-5 py-2.5 text-sm font-semibold text-lagoon-600 hover:bg-lagoon-500/10"
          i18n="@@nav.apartments"
          >Apartamenty</a
        >
      </div>
    </section>
  `,
})
export class NotFoundComponent {}
