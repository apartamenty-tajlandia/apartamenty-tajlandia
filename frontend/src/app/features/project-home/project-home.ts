import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  LOCALE_ID,
  signal,
  viewChildren,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { forkJoin, map } from 'rxjs';
import { whatsappLink } from '../../core/config/site.config';
import { ApartmentRepository } from '../../core/data/apartment-repository';
import { ApartmentSummary } from '../../core/models/apartment.model';
import { parseYearMonth } from '../../core/utils/date.utils';
import { ProjectContent, PROJECTS } from './project.config';

interface ProjectSlide {
  project: ProjectContent;
  completion: Date | null;
  galleryTiles: ProjectContent['photos'];
  photoUrls: string[];
  photoCaptions: string[];
  mapUrl: SafeResourceUrl;
}

/** Home page: one full project per slide, moved with the side arrows. */
@Component({
  selector: 'app-project-home',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './project-home.html',
})
export class ProjectHomeComponent {
  private readonly repository = inject(ApartmentRepository);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly locale = inject(LOCALE_ID);
  private readonly panels = viewChildren<ElementRef<HTMLElement>>('panel');

  protected readonly slides: ProjectSlide[] = PROJECTS.map((project) => ({
    project,
    completion: parseYearMonth(project.completionDate),
    galleryTiles: project.photos.slice(1),
    photoUrls: project.photos.map((photo) => photo.src),
    photoCaptions: project.photos.map((photo) => photo.caption),
    mapUrl: this.sanitizer.bypassSecurityTrustResourceUrl(
      `${project.mapEmbedUrl}&hl=${this.locale}`,
    ),
  }));
  protected readonly slide = signal(0);
  /** The track holds every project, so the frame follows only the visible one's height. */
  protected readonly frameHeight = signal<number | null>(null);
  protected readonly minutesLabel = $localize`:@@project.minutes:min`;
  protected readonly whatsappUrl = whatsappLink();

  /** One list per slide, `null` until every search has answered. */
  protected readonly units = toSignal<ApartmentSummary[][] | null>(
    forkJoin(
      PROJECTS.map((project) =>
        this.repository
          .search({ project: project.name, sort: 'price-asc' }, 1)
          .pipe(map((page) => page.items)),
      ),
    ),
    { initialValue: null },
  );

  constructor() {
    const observer = new ResizeObserver(() => this.syncFrame());
    afterNextRender(() => {
      for (const panel of this.panels()) observer.observe(panel.nativeElement);
      this.syncFrame();
    });
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  protected go(next: number): void {
    const count = this.slides.length;
    const index = (next + count) % count;
    if (index === this.slide()) return;
    this.slide.set(index);
    this.syncFrame();
    scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** `null` while the searches are in flight, then the listings of that slide. */
  protected unitsAt(index: number): ApartmentSummary[] | null {
    return this.units()?.[index] ?? null;
  }

  protected scrollTo(id: string, event: Event): void {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  private syncFrame(): void {
    const height = this.panels().at(this.slide())?.nativeElement.offsetHeight ?? 0;
    if (height && height !== this.frameHeight()) this.frameHeight.set(height);
  }
}
