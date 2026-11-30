import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { EMPTY, catchError, finalize } from 'rxjs';
import { LOCALE_NAMES } from '../../../core/config/site.config';
import {
  AMENITY_LABELS,
  OWNERSHIP_LABELS,
  PROPERTY_TYPE_LABELS,
  STATUS_LABELS,
} from '../../../core/i18n/listing-labels';
import {
  AMENITY_IDS,
  APP_LOCALES,
  AmenityId,
  AppLocale,
  LISTING_STATUSES,
  LocalizedText,
  OWNERSHIP_TYPES,
  OwnershipType,
  PROPERTY_TYPES,
  PropertyType,
  ListingStatus,
} from '../../../core/models/apartment.model';
import { AdminApiService } from '../admin-api.service';
import { AdminApartment, ApartmentInput } from '../admin.model';

const SLUG_PATTERN = /^[a-z0-9-]{1,80}$/;
const HTTPS_URL = /^https:\/\/\S+$/;
const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
/** The site falls back to English for the other languages. */
const REQUIRED_LOCALES: readonly AppLocale[] = ['pl', 'en'];
const FALLBACK_ORDER: readonly AppLocale[] = ['en', 'pl', 'de', 'ru', 'zh'];

type LocaleTexts = FormGroup<{ headline: FormControl<string>; description: FormControl<string> }>;

@Component({
  selector: 'app-admin-apartment-form',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-apartment-form.html',
})
export class AdminApartmentFormComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** Route param; missing for `/admin/apartamenty/nowy`. */
  readonly id = input<string>();

  protected readonly locales = APP_LOCALES;
  protected readonly localeNames = LOCALE_NAMES;
  protected readonly requiredLocales = REQUIRED_LOCALES;
  protected readonly propertyTypes = PROPERTY_TYPES;
  protected readonly ownershipTypes = OWNERSHIP_TYPES;
  protected readonly statuses = LISTING_STATUSES;
  protected readonly amenityIds = AMENITY_IDS;
  protected readonly amenityLabels = AMENITY_LABELS;
  protected readonly typeLabels = PROPERTY_TYPE_LABELS;
  protected readonly ownershipLabels = OWNERSHIP_LABELS;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly cities = toSignal(this.api.listCities().pipe(catchError(() => EMPTY)), {
    initialValue: [],
  });
  protected readonly loaded = signal<AdminApartment | null>(null);
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly activeLocale = signal<AppLocale>('pl');

  protected readonly form = this.fb.group(
    {
      slug: ['', [Validators.required, Validators.pattern(SLUG_PATTERN)]],
      title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
      city: ['', Validators.required],
      district: ['', [Validators.required, Validators.maxLength(120)]],
      propertyType: ['condo' as PropertyType, Validators.required],
      ownership: ['foreign-freehold' as OwnershipType, Validators.required],
      status: ['ready' as ListingStatus, Validators.required],
      completionDate: ['', Validators.pattern(YEAR_MONTH)],
      developer: ['', Validators.maxLength(120)],
      project: ['', Validators.maxLength(120)],
      floor: [null as number | null, [Validators.min(-5), Validators.max(200)]],
      yearBuilt: [null as number | null, [Validators.min(1950), Validators.max(2100)]],
      texts: this.fb.group(
        Object.fromEntries(
          APP_LOCALES.map((locale) => [locale, this.localeTexts(REQUIRED_LOCALES.includes(locale))]),
        ) as Record<AppLocale, LocaleTexts>,
      ),
      bedrooms: [1, [Validators.required, Validators.min(0), Validators.max(50)]],
      bathrooms: [1, [Validators.required, Validators.min(0), Validators.max(50)]],
      areaM2: [50, [Validators.required, Validators.min(1)]],
      landAreaM2: [null as number | null, Validators.min(1)],
      price: [100_000, [Validators.required, Validators.min(1)]],
      guaranteedReturnPct: [null as number | null, [Validators.min(0), Validators.max(30)]],
      guaranteedReturnYears: [null as number | null, [Validators.min(1), Validators.max(30)]],
      projectedYieldPct: [null as number | null, [Validators.min(0), Validators.max(30)]],
      featured: [false],
      published: [true],
      images: ['', [Validators.required, imageListValidator]],
      amenities: this.fb.group(
        Object.fromEntries(AMENITY_IDS.map((id) => [id, false])) as Record<AmenityId, boolean>,
      ),
      lat: [0, [Validators.required, Validators.min(-90), Validators.max(90)]],
      lng: [0, [Validators.required, Validators.min(-180), Validators.max(180)]],
    },
    { validators: [saleRules] },
  );

  ngOnInit(): void {
    const id = this.id();
    if (!id) {
      this.form.controls.title.valueChanges
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((title) => {
          if (!this.form.controls.slug.dirty) {
            this.form.controls.slug.setValue(slugify(title));
          }
        });
      return;
    }
    this.api
      .getApartment(id)
      .pipe(
        catchError(() => EMPTY),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((apartment) => this.fill(apartment));
  }

  protected showError(control: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[control];
    return ctrl.invalid && (ctrl.touched || this.submitted());
  }

  protected localeInvalid(locale: AppLocale): boolean {
    return this.form.controls.texts.controls[locale].invalid && this.submitted();
  }

  protected save(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      const invalidLocale = REQUIRED_LOCALES.find((locale) => this.localeInvalid(locale));
      if (invalidLocale) this.activeLocale.set(invalidLocale);
      return;
    }
    const existing = this.loaded();
    const input = this.toInput();
    const request = existing
      ? this.api.updateApartment(existing.id, input, existing.version)
      : this.api.createApartment(input);
    this.saving.set(true);
    request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.router.navigate(['/admin/apartamenty']),
        error: () => undefined,
      });
  }

  private localeTexts(required: boolean): LocaleTexts {
    return this.fb.group({
      headline: ['', [...(required ? [Validators.required] : []), Validators.maxLength(200)]],
      description: ['', required ? Validators.required : []],
    });
  }

  private fill(apartment: AdminApartment): void {
    this.loaded.set(apartment);
    this.form.patchValue({
      slug: apartment.slug,
      title: apartment.title,
      city: apartment.city,
      district: apartment.district,
      propertyType: apartment.propertyType,
      ownership: apartment.ownership,
      status: apartment.status,
      completionDate: apartment.completionDate ?? '',
      developer: apartment.developer,
      project: apartment.project,
      floor: apartment.floor,
      yearBuilt: apartment.yearBuilt,
      texts: Object.fromEntries(
        APP_LOCALES.map((locale) => [
          locale,
          {
            headline: apartment.headline[locale],
            description: joinParagraphs(apartment.description, locale),
          },
        ]),
      ),
      bedrooms: apartment.bedrooms,
      bathrooms: apartment.bathrooms,
      areaM2: apartment.areaM2,
      landAreaM2: apartment.landAreaM2,
      price: apartment.price,
      guaranteedReturnPct: apartment.guaranteedReturnPct,
      guaranteedReturnYears: apartment.guaranteedReturnYears,
      projectedYieldPct: apartment.projectedYieldPct,
      featured: apartment.featured,
      published: apartment.published,
      images: apartment.images.join('\n'),
      amenities: Object.fromEntries(
        AMENITY_IDS.map((id) => [id, apartment.amenities.includes(id)]),
      ) as Record<AmenityId, boolean>,
      lat: apartment.location.lat,
      lng: apartment.location.lng,
    });
    this.form.markAsPristine();
  }

  private toInput(): ApartmentInput {
    const value = this.form.getRawValue();
    const paragraphs = Object.fromEntries(
      APP_LOCALES.map((locale) => [locale, splitParagraphs(value.texts[locale].description)]),
    ) as Record<AppLocale, string[]>;
    const count = Math.max(...APP_LOCALES.map((locale) => paragraphs[locale].length));
    const localized = (pick: (locale: AppLocale) => string): LocalizedText =>
      Object.fromEntries(APP_LOCALES.map((locale) => [locale, pick(locale)])) as LocalizedText;
    const guaranteedReturnPct = optionalNumber(value.guaranteedReturnPct);
    return {
      slug: value.slug,
      title: value.title.trim(),
      city: value.city as ApartmentInput['city'],
      district: value.district.trim(),
      propertyType: value.propertyType,
      ownership: value.ownership,
      status: value.status,
      completionDate: value.status === 'off-plan' ? value.completionDate : null,
      developer: value.developer.trim(),
      project: value.project.trim(),
      floor: optionalNumber(value.floor),
      yearBuilt: optionalNumber(value.yearBuilt),
      headline: localized((locale) => value.texts[locale].headline.trim()),
      // Polish and English paragraphs may not be empty, so a missing one is copied from another language.
      description: Array.from({ length: count }, (_, index) =>
        localized(
          (locale) =>
            paragraphs[locale][index] ??
            (REQUIRED_LOCALES.includes(locale)
              ? (FALLBACK_ORDER.map((other) => paragraphs[other][index]).find(Boolean) ?? '')
              : ''),
        ),
      ),
      bedrooms: Number(value.bedrooms),
      bathrooms: Number(value.bathrooms),
      areaM2: Number(value.areaM2),
      landAreaM2: optionalNumber(value.landAreaM2),
      price: Number(value.price),
      guaranteedReturnPct,
      guaranteedReturnYears:
        guaranteedReturnPct === null ? null : optionalNumber(value.guaranteedReturnYears),
      projectedYieldPct: optionalNumber(value.projectedYieldPct),
      featured: value.featured,
      published: value.published,
      images: splitLines(value.images),
      amenities: AMENITY_IDS.filter((id) => value.amenities[id]),
      location: { lat: Number(value.lat), lng: Number(value.lng) },
    };
  }
}

/** Mirrors the backend rules that span several fields. */
function saleRules(group: AbstractControl): ValidationErrors | null {
  const { status, completionDate, guaranteedReturnPct, guaranteedReturnYears } = group.value as {
    status: ListingStatus;
    completionDate: string;
    guaranteedReturnPct: number | null;
    guaranteedReturnYears: number | null;
  };
  const errors: ValidationErrors = {};
  if (status === 'off-plan' && !completionDate) errors['completionRequired'] = true;
  if (optionalNumber(guaranteedReturnPct) !== null && optionalNumber(guaranteedReturnYears) === null)
    errors['guaranteeYearsRequired'] = true;
  return Object.keys(errors).length ? errors : null;
}

/** Empty number inputs give `null` (or '' when cleared by hand). */
function optionalNumber(value: number | string | null): number | null {
  return value === null || value === '' ? null : Number(value);
}

function imageListValidator(control: { value: string }) {
  const urls = splitLines(control.value);
  return urls.length > 20 || urls.some((url) => !HTTPS_URL.test(url)) ? { imageUrls: true } : null;
}

function splitLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Paragraphs are separated by an empty line. */
function splitParagraphs(value: string): string[] {
  return value
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function joinParagraphs(paragraphs: LocalizedText[], locale: AppLocale): string {
  return paragraphs
    .map((paragraph) => paragraph[locale])
    .filter(Boolean)
    .join('\n\n');
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
