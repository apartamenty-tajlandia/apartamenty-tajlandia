import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { NgModule, provideBrowserGlobalErrorListeners } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing-module';
import { App } from './app';
import { CoreModule } from './core/core-module';
import { adminAuthInterceptor } from './core/interceptors/admin-auth.interceptor';
import { requestDialogInterceptor } from './core/interceptors/request-dialog.interceptor';
import { NotFoundComponent } from './features/not-found/not-found';
import { SharedModule } from './shared/shared-module';

@NgModule({
  declarations: [App, NotFoundComponent],
  imports: [BrowserModule, AppRoutingModule, CoreModule, SharedModule],
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(
      withFetch(),
      withInterceptors([adminAuthInterceptor, requestDialogInterceptor]),
    ),
  ],
  bootstrap: [App],
})
export class AppModule {}
