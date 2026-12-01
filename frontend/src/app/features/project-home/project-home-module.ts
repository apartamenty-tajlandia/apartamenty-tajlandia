import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared-module';
import { ProjectHomeComponent } from './project-home';

const routes: Routes = [{ path: '', component: ProjectHomeComponent }];

@NgModule({
  declarations: [ProjectHomeComponent],
  imports: [SharedModule, RouterModule.forChild(routes)],
})
export class ProjectHomeModule {}
