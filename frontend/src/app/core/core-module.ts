import { NgModule, Optional, SkipSelf } from '@angular/core';
import { ApartmentRepository } from './data/apartment-repository';
import { ArticleRepository } from './data/article-repository';
import { HttpApartmentRepository } from './data/http-apartment-repository';
import { HttpArticleRepository } from './data/http-article-repository';

@NgModule({
  providers: [
    { provide: ApartmentRepository, useClass: HttpApartmentRepository },
    { provide: ArticleRepository, useClass: HttpArticleRepository },
  ],
})
export class CoreModule {
  constructor(@Optional() @SkipSelf() parent: CoreModule | null) {
    if (parent) {
      throw new Error('CoreModule must be imported only once, in AppModule.');
    }
  }
}
