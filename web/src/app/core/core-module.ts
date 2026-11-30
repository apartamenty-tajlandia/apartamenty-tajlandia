import { NgModule, Optional, SkipSelf } from '@angular/core';
import { ApartmentRepository } from './data/apartment-repository';
import { StaticApartmentRepository } from './data/static-apartment-repository';

@NgModule({
  providers: [{ provide: ApartmentRepository, useClass: StaticApartmentRepository }],
})
export class CoreModule {
  constructor(@Optional() @SkipSelf() parent: CoreModule | null) {
    if (parent) {
      throw new Error('CoreModule must be imported only once, in AppModule.');
    }
  }
}
