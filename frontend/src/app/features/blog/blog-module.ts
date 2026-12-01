import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared-module';
import { ArticleCardComponent } from './article-card/article-card';
import { BlogArticleComponent } from './blog-article/blog-article';
import { BlogListComponent } from './blog-list/blog-list';

const routes: Routes = [
  {
    path: '',
    component: BlogListComponent,
    title: $localize`:@@title.blog:Blog o Tajlandii i Phuket · Apartamenty Tajlandia`,
  },
  { path: ':slug', component: BlogArticleComponent },
];

@NgModule({
  declarations: [BlogListComponent, BlogArticleComponent, ArticleCardComponent],
  imports: [SharedModule, RouterModule.forChild(routes)],
})
export class BlogModule {}
