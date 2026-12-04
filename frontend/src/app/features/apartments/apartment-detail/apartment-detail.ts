import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeResourceUrl, Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { switchMap } from 'rxjs';
import { SITE_CONFIG } from '../../../core/config/site.config';
import { ApartmentRepository } from '../../../core/data/apartment-repository';
import {
  AMENITY_LABELS,
  PROPERTY_TYPE_LABELS,
  STATUS_LABELS,
} from '../../../core/i18n/listing-labels';
import { Apartment } from '../../../core/models/apartment.model';
import { parseYearMonth } from '../../../core/utils/date.utils';
import { VisitService } from '../../../core/services/visit.service';
import { mediaPath } from '../../../core/utils/media-url';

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
  private readonly visits = inject(VisitService);

  protected readonly amenityLabels = AMENITY_LABELS;
  protected readonly typeLabels = PROPERTY_TYPE_LABELS;
  protected readonly statusLabels = STATUS_LABELS;

  protected readonly apartment = toSignal<Apartment | undefined | null>(
    this.route.paramMap.pipe(
      switchMap((params) => this.repository.getBySlug(params.get('slug') ?? '')),
    ),
    { initialValue: null },
  );

  protected readonly photos = computed(() => (this.apartment()?.images ?? []).map(mediaPath));

  protected readonly completion = computed(() => {
    const date = this.apartment()?.completionDate;
    return date ? parseYearMonth(date) : null;
  });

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
        this.visits.recordApartment(apartment.slug);
      }
    });
  }
}
