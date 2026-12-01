import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  signal,
  viewChild,
} from '@angular/core';

/** Full-screen photo viewer; open it through a template reference: `gallery.open(index)`. */
@Component({
  selector: 'app-photo-gallery',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './photo-gallery.html',
})
export class PhotoGalleryComponent {
  readonly images = input.required<readonly string[]>();
  readonly alt = input('');
  /** Optional caption per photo, shown under it and used as its alt text. */
  readonly captions = input<readonly string[]>([]);

  protected readonly active = signal(0);
  protected readonly caption = computed(() => this.captions()[this.active()] ?? '');

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(index = 0): void {
    this.active.set(index);
    this.dialog().nativeElement.showModal();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected step(step: number): void {
    const count = this.images().length || 1;
    this.active.update((index) => (index + step + count) % count);
  }
}
