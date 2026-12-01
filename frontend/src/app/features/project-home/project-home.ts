import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { whatsappLink } from '../../core/config/site.config';
import { ApartmentRepository } from '../../core/data/apartment-repository';
import { OWNERSHIP_HINTS, OWNERSHIP_LABELS } from '../../core/i18n/listing-labels';
import { ApartmentSummary } from '../../core/models/apartment.model';
import { parseYearMonth } from '../../core/utils/date.utils';
import { PROJECT } from './project.config';

/** Temporary home page presenting a single development and its unit types. */
@Component({
  selector: 'app-project-home',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './project-home.html',
})
export class ProjectHomeComponent {
  private readonly repository = inject(ApartmentRepository);

  protected readonly project = PROJECT;
  protected readonly completion = parseYearMonth(PROJECT.completionDate);
  protected readonly photoUrls = PROJECT.photos.map((photo) => photo.src);
  protected readonly photoCaptions = PROJECT.photos.map((photo) => photo.caption);
  protected readonly ownershipLabel = OWNERSHIP_LABELS['foreign-freehold'];
  protected readonly ownershipHint = OWNERSHIP_HINTS['foreign-freehold'];
  protected readonly whatsappUrl = whatsappLink();

  /** `null` until the API answers; unit types are regular listings sharing the project name. */
  protected readonly units = toSignal<ApartmentSummary[] | null>(
    this.repository
      .search({ project: PROJECT.name, sort: 'price-asc' }, 1)
      .pipe(map((page) => page.items)),
    { initialValue: null },
  );
}
