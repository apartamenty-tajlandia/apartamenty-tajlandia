import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared-module';
import { PrivacyComponent } from './privacy';
import { TermsComponent } from './terms';

const privacyRoutes: Routes = [
  {
    path: '',
    component: PrivacyComponent,
    title: $localize`:@@title.privacy:Polityka prywatności · Apartamenty Tajlandia`,
  },
];

const termsRoutes: Routes = [
  {
    path: '',
    component: TermsComponent,
    title: $localize`:@@title.terms:Regulamin · Apartamenty Tajlandia`,
  },
];

@NgModule({
  declarations: [PrivacyComponent],
  imports: [SharedModule, RouterModule.forChild(privacyRoutes)],
})
export class PrivacyModule {}

@NgModule({
  declarations: [TermsComponent],
  imports: [SharedModule, RouterModule.forChild(termsRoutes)],
})
export class TermsModule {}
