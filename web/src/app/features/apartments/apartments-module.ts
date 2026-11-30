import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared-module';
import { ApartmentDetailComponent } from './apartment-detail/apartment-detail';
import { ApartmentListComponent } from './apartment-list/apartment-list';
import { AvailabilityCalendarComponent } from './availability-calendar/availability-calendar';

const routes: Routes = [
  {
    path: '',
    component: ApartmentListComponent,
    title: $localize`:@@title.list:Apartamenty · Apartamenty Tajlandia`,
  },
  { path: ':slug', component: ApartmentDetailComponent },
];

@NgModule({
  declarations: [ApartmentListComponent, ApartmentDetailComponent, AvailabilityCalendarComponent],
  imports: [SharedModule, RouterModule.forChild(routes)],
})
export class ApartmentsModule {}
