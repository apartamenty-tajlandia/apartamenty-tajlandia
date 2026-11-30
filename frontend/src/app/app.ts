import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RequestDialogService } from './core/services/request-dialog.service';

@Component({
  selector: 'app-root',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-header />
    <main class="min-h-[60vh]">
      <router-outlet />
    </main>
    <app-footer />
    <app-status-dialog [view]="requestDialog.view()" (closed)="requestDialog.close()" />
  `,
})
export class App {
  protected readonly requestDialog = inject(RequestDialogService);
}
