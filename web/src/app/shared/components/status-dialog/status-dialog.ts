import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';

export type RequestState = 'idle' | 'loading' | 'success' | 'error';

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
  readonly state = input<RequestState>('idle');
  readonly errorDetail = input<string>('');
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const element = this.dialog().nativeElement;
      const shouldOpen = this.state() !== 'idle';
      if (shouldOpen && !element.open) {
        element.showModal();
      } else if (!shouldOpen && element.open) {
        element.close();
      }
    });
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    if (this.state() !== 'loading') {
      this.closed.emit();
    }
  }
}
