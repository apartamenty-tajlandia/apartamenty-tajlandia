import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared-module';
import { AdminApiService } from './admin-api.service';
import { adminGuard } from './admin.guard';
import { AdminApartmentFormComponent } from './apartments/admin-apartment-form';
import { AdminApartmentListComponent } from './apartments/admin-apartment-list';
import { AdminArticleFormComponent } from './articles/admin-article-form';
import { AdminArticleListComponent } from './articles/admin-article-list';
import { AdminInquiryListComponent } from './inquiries/admin-inquiry-list';
import { AdminMailComponent } from './mail/admin-mail';
import { AdminLayoutComponent } from './layout/admin-layout';
import { AdminLocaleTabsComponent } from './locale-tabs/admin-locale-tabs';
import { AdminLoginComponent } from './login/admin-login';
import { AdminPagerComponent } from './pager/admin-pager';

const TITLE = $localize`:@@title.admin:Panel · Apartamenty Tajlandia`;

const routes: Routes = [
  { path: 'logowanie', component: AdminLoginComponent, title: TITLE },
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [adminGuard],
    title: TITLE,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'apartamenty' },
      { path: 'apartamenty', component: AdminApartmentListComponent },
      { path: 'apartamenty/nowy', component: AdminApartmentFormComponent },
      { path: 'apartamenty/:id', component: AdminApartmentFormComponent },
      { path: 'blog', component: AdminArticleListComponent },
      { path: 'blog/nowy', component: AdminArticleFormComponent },
      { path: 'blog/:id', component: AdminArticleFormComponent },
      { path: 'zapytania', component: AdminInquiryListComponent },
      { path: 'poczta', component: AdminMailComponent },
    ],
  },
];

@NgModule({
  declarations: [
    AdminLoginComponent,
    AdminLayoutComponent,
    AdminPagerComponent,
    AdminLocaleTabsComponent,
    AdminApartmentListComponent,
    AdminApartmentFormComponent,
    AdminArticleListComponent,
    AdminArticleFormComponent,
    AdminInquiryListComponent,
    AdminMailComponent,
  ],
  imports: [SharedModule, RouterModule.forChild(routes)],
  providers: [AdminApiService],
})
export class AdminModule {}
