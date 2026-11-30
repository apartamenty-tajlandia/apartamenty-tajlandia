import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { NotFoundComponent } from './features/not-found/not-found';

const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: $localize`:@@title.home:Apartamenty Tajlandia · Apartamenty i wille w Tajlandii`,
    loadChildren: () => import('./features/home/home-module').then((m) => m.HomeModule),
  },
  {
    path: 'apartamenty',
    loadChildren: () =>
      import('./features/apartments/apartments-module').then((m) => m.ApartmentsModule),
  },
  {
    path: 'kontakt',
    title: $localize`:@@title.contact:Kontakt · Apartamenty Tajlandia`,
    loadChildren: () => import('./features/contact/contact-module').then((m) => m.ContactModule),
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
