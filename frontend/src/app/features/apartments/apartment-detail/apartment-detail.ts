import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeResourceUrl, Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { switchMap, tap } from 'rxjs';
import { SITE_CONFIG } from '../../../core/config/site.config';
import { ApartmentRepository } from '../../../core/data/apartment-repository';
import { AMENITY_LABELS } from '../../../core/i18n/amenity-labels';
import { Apartment } from '../../../core/models/apartment.model';
import { fromListQueryParams } from '../../../core/utils/apartment-query-params';

@Component({
  selector: 'app-apartment-detail',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './apartment-detail.html',
})
export class ApartmentDetailComponent {
  private readonly repository = inject(ApartmentRepository);
  private readonly route = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly title = inject(Title);

  protected readonly amenityLabels = AMENITY_LABELS;
  protected readonly checkIn = signal('');
  protected readonly checkOut = signal('');
  protected readonly guests = signal(2);
  protected readonly activePhoto = signal(0);

  private readonly gallery = viewChild<ElementRef<HTMLDialogElement>>('gallery');

  protected readonly apartment = toSignal<Apartment | undefined | null>(
    this.route.paramMap.pipe(
      switchMap((params) => this.repository.getBySlug(params.get('slug') ?? '')),
      tap((apartment) => this.prefillStay(apartment)),
    ),
    { initialValue: null },
  );

  protected readonly mapUrl = computed<SafeResourceUrl | null>(() => {
    const apartment = this.apartment();
    if (!apartment) return null;
    const { lat, lng } = apartment.location;
    const delta = 0.02;
    const bbox = [lng - delta, lat - delta, lng + delta, lat + delta].join(',');
    // Angular blocks iframe URLs by default; this one is built only from numeric coordinates.
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`,
    );
  });

  constructor() {
    effect(() => {
      const apartment = this.apartment();
      if (apartment) {
        this.title.setTitle(`${apartment.title} · ${SITE_CONFIG.name}`);
      }
    });
  }

  protected openGallery(index = 0): void {
    this.activePhoto.set(index);
    this.gallery()?.nativeElement.showModal();
  }

  protected closeGallery(): void {
    this.gallery()?.nativeElement.close();
  }

  protected stepPhoto(step: number): void {
    const count = this.apartment()?.images.length ?? 1;
    this.activePhoto.update((index) => (index + step + count) % count);
  }

  private prefillStay(apartment: Apartment | undefined): void {
    if (!apartment) return;
    const stay = fromListQueryParams(
      this.route.snapshot.queryParams,
      (value): value is never => false,
    );
    this.checkIn.set(stay.checkIn ?? '');
    this.checkOut.set(stay.checkOut ?? '');
    this.guests.set(Math.min(stay.guests ?? 2, apartment.maxGuests));
  }
}
