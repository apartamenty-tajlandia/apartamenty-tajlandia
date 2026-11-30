import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';
import { RequestDialogView } from '../../../core/services/request-dialog.service';

/**
 * Modal shown for every request sent to the backend: progress while waiting,
 * then the outcome. Uses the native <dialog> for focus trapping and Esc handling.
 */
@Component({
  selector: 'app-status-dialog',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './status-dialog.html',
})
export class StatusDialogComponent {
  readonly view = input.required<RequestDialogView>();
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const element = this.dialog().nativeElement;
      const shouldOpen = this.view().state !== 'idle';
      if (shouldOpen && !element.open) {
        element.showModal();
      } else if (!shouldOpen && element.open) {
        element.close();
      }
    });
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    if (this.view().state !== 'loading') {
      this.closed.emit();
    }
  }

  protected reload(): void {
    location.reload();
  }
}
