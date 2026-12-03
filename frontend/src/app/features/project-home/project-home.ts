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

/** A real slide, or a copy parked outside the strip so the loop can keep moving forward. */
interface LoopSlide extends ProjectSlide {
  source: number;
  clone: boolean;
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
  /**
   * `[last, ...slides, first]`. Position 1 is the first real slide, so going past
   * the last one keeps travelling forward onto the copy, then snaps back.
   */
  protected readonly loop: LoopSlide[] = loopSlides(this.slides);
  /** Index on `loop`, not the project index. Starts on the first real slide. */
  protected readonly position = signal(1);
  /** Off only for the instant snap from a copy back to its real slide. */
  protected readonly animate = signal(true);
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

  private moveToken = 0;

  /** `1` moves to the next project, `-1` to the previous. Both wrap without rewinding. */
  protected step(delta: number): void {
    const count = this.slides.length;
    let current = this.position();
    if (current === 0 || current === count + 1) {
      this.jump(current === 0 ? count : 1);
      current = this.position();
    }
    const next = current + delta;
    if (next < 0 || next > count + 1) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const landed = next === 0 ? count : next === count + 1 ? 1 : next;
    const token = ++this.moveToken;
    if (reduced) {
      this.jump(landed);
      scrollTo({ top: 0 });
      return;
    }
    this.animate.set(true);
    this.position.set(next);
    this.syncFrame();
    scrollTo({ top: 0, behavior: 'smooth' });
    if (landed !== next) {
      window.setTimeout(() => {
        if (token === this.moveToken && this.position() === next) this.jump(landed);
      }, 750);
    }
  }

  /** After the strip arrives on a copy, drop the animation and show the real slide. */
  protected settled(event: TransitionEvent): void {
    if (event.target !== event.currentTarget || event.propertyName !== 'transform') return;
    const count = this.slides.length;
    const pos = this.position();
    if (pos === 0) this.jump(count);
    else if (pos === count + 1) this.jump(1);
  }

  /** `null` while the searches are in flight, then the listings of that slide. */
  protected unitsAt(index: number): ApartmentSummary[] | null {
    return this.units()?.[index] ?? null;
  }

  protected scrollTo(id: string, event: Event): void {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  private jump(index: number): void {
    this.animate.set(false);
    this.position.set(index);
    this.syncFrame();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => this.animate.set(true));
    });
  }

  private syncFrame(): void {
    const height = this.panels().at(this.position())?.nativeElement.offsetHeight ?? 0;
    if (height && height !== this.frameHeight()) this.frameHeight.set(height);
  }
}

function loopSlides(slides: ProjectSlide[]): LoopSlide[] {
  const last = slides.length - 1;
  const wrap = (source: number, clone: boolean): LoopSlide => ({ ...slides[source], source, clone });
  return [wrap(last, true), ...slides.map((_, source) => wrap(source, false)), wrap(0, true)];
}
