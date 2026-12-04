import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { catchError, finalize, of } from 'rxjs';
import { whatsappLink } from '../../../core/config/site.config';
import { ApartmentRepository } from '../../../core/data/apartment-repository';
import { BEDROOM_LABELS, INTEREST_LABELS } from '../../../core/i18n/listing-labels';
import { Apartment } from '../../../core/models/apartment.model';
import {
  INQUIRY_BEDROOMS,
  INQUIRY_INTERESTS,
  InquiryBedrooms,
  InquiryInterest,
  InquiryRequest,
} from '../../../core/models/inquiry.model';
import { InquiryService } from '../../../core/services/inquiry.service';
import { LocaleService } from '../../../core/services/locale.service';
import { todayIso } from '../../../core/utils/date.utils';

/**
 * One form for both flows: with `apartment` set it asks about that offer
 * (interest, preferred date); without it a general contact message.
 */
@Component({
  selector: 'app-inquiry-form',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inquiry-form.html',
})
export class InquiryFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly apartments = inject(ApartmentRepository);
  private readonly inquiries = inject(InquiryService);
  private readonly locale = inject(LocaleService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyRef = inject(DestroyRef);
  private captchaObjectUrl: string | null = null;
  private captchaTicket = 0;

  readonly apartment = input<Apartment>();

  protected readonly interests = INQUIRY_INTERESTS;
  protected readonly interestLabels = INTEREST_LABELS;
  protected readonly bedrooms = INQUIRY_BEDROOMS;
  protected readonly bedroomLabels = BEDROOM_LABELS;
  protected readonly today = todayIso();
  protected readonly sending = signal(false);
  protected readonly submitted = signal(false);
  protected readonly priceLimits = signal<number[]>([]);
  protected readonly captchaId = signal('');
  protected readonly captchaImage = signal<SafeUrl | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    interest: ['info' as InquiryInterest],
    preferredDate: ['', [notInPast]],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(200)]],
    phone: ['', [Validators.maxLength(40)]],
    country: ['', [Validators.maxLength(60)]],
    bedrooms: ['any' as InquiryBedrooms],
    priceLimit: [''],
    message: ['', [Validators.maxLength(2000)]],
    website: [''],
    captchaAnswer: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(8)]],
  });

  protected readonly whatsappUrl = computed(() => {
    const apartment = this.apartment();
    return whatsappLink(apartment ? `${apartment.title} (${apartment.slug})` : undefined);
  });

  ngOnInit(): void {
    if (!this.apartment()) {
      this.form.controls.message.addValidators([Validators.required, Validators.minLength(10)]);
      this.form.controls.message.updateValueAndValidity();
      this.apartments
        .search({ sort: 'price-asc' }, 1, 48)
        .pipe(
          catchError(() => of({ items: [], total: 0, page: 1, limit: 48 })),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe((page) => this.priceLimits.set(priceBands(page.items.map((item) => item.price))));
    }
    this.loadCaptcha();
    this.destroyRef.onDestroy(() => this.revokeCaptcha());
  }

  protected loadCaptcha(): void {
    const ticket = ++this.captchaTicket;
    this.inquiries
      .captcha()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((challenge) => {
        if (ticket !== this.captchaTicket) return;
        this.revokeCaptcha();
        this.captchaObjectUrl = URL.createObjectURL(
          new Blob([challenge.svg], { type: 'image/svg+xml' }),
        );
        this.captchaImage.set(this.sanitizer.bypassSecurityTrustUrl(this.captchaObjectUrl));
        this.captchaId.set(challenge.id);
        this.form.controls.captchaAnswer.setValue('');
      });
  }

  protected showError(control: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[control];
    return ctrl.invalid && (ctrl.touched || this.submitted());
  }

  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.sending() || !this.captchaId()) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const apartment = this.apartment();
    const request: InquiryRequest = {
      type: apartment ? 'offer' : 'contact',
      name: value.name,
      email: value.email,
      phone: value.phone || undefined,
      country: value.country || undefined,
      message: value.message || undefined,
      ...(!apartment && {
        bedrooms: value.bedrooms,
        ...(value.priceLimit ? { priceLimit: Number(value.priceLimit) } : {}),
      }),
      locale: this.locale.current,
      website: value.website || undefined,
      captchaId: this.captchaId(),
      captchaAnswer: value.captchaAnswer,
      ...(apartment && {
        apartmentSlug: apartment.slug,
        interest: value.interest,
        preferredDate: value.interest !== 'info' ? value.preferredDate || undefined : undefined,
      }),
    };

    this.sending.set(true);
    this.inquiries
      .send(request)
      .pipe(
        finalize(() => this.sending.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.submitted.set(false);
          this.form.reset();
          this.loadCaptcha();
        },
        // The shared request dialog already shows the error. The used picture cannot be sent again.
        error: () => this.loadCaptcha(),
      });
  }

  private revokeCaptcha(): void {
    if (this.captchaObjectUrl) URL.revokeObjectURL(this.captchaObjectUrl);
    this.captchaObjectUrl = null;
  }
}

const PRICE_STEP_USD = 10_000;

/** One ceiling per listing price, rounded to the nearest 10 000 USD. */
function priceBands(prices: number[]): number[] {
  const bands = new Set(prices.map((price) => Math.round(price / PRICE_STEP_USD) * PRICE_STEP_USD));
  return [...bands].filter((band) => band > 0).sort((left, right) => left - right);
}

function notInPast(control: AbstractControl<string>): ValidationErrors | null {
  return control.value && control.value < todayIso() ? { dateInPast: true } : null;
}
