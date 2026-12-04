import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { NotFoundComponent } from './features/not-found/not-found';

const routes: Routes = [
  {
    // Portal home is hidden while the site presents a single project; remove `canMatch` to restore it.
    path: '',
    pathMatch: 'full',
    canMatch: [() => false],
    title: $localize`:@@title.home:Apartamenty Tajlandia · Nieruchomości w Tajlandii dla cudzoziemców`,
    loadChildren: () => import('./features/home/home-module').then((m) => m.HomeModule),
  },
  {
    path: '',
    pathMatch: 'full',
    title: $localize`:@@title.projectHome:Apartamenty Tajlandia`,
    loadChildren: () =>
      import('./features/project-home/project-home-module').then((m) => m.ProjectHomeModule),
  },
  {
    path: 'apartamenty',
    loadChildren: () =>
      import('./features/apartments/apartments-module').then((m) => m.ApartmentsModule),
  },
  {
    path: 'blog',
    loadChildren: () => import('./features/blog/blog-module').then((m) => m.BlogModule),
  },
  {
    path: 'kontakt',
    title: $localize`:@@title.contact:Kontakt · Apartamenty Tajlandia`,
    loadChildren: () => import('./features/contact/contact-module').then((m) => m.ContactModule),
  },
  {
    path: 'admin',
    loadChildren: () => import('./features/admin/admin-module').then((m) => m.AdminModule),
  },
  {
    path: 'polityka-prywatnosci',
    loadChildren: () => import('./features/legal/legal-module').then((m) => m.PrivacyModule),
  },
  {
    path: 'regulamin',
    loadChildren: () => import('./features/legal/legal-module').then((m) => m.TermsModule),
  },
  {
    path: '**',
    component: NotFoundComponent,
    title: $localize`:@@title.notFound:Nie znaleziono · Apartamenty Tajlandia`,
  },
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, {
      scrollPositionRestoration: 'enabled',
      anchorScrolling: 'enabled',
      bindToComponentInputs: true,
    }),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {}
