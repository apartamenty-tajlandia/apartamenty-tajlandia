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
import { finalize } from 'rxjs';
import { whatsappLink } from '../../../core/config/site.config';
import { INTEREST_LABELS } from '../../../core/i18n/listing-labels';
import { Apartment } from '../../../core/models/apartment.model';
import {
  INQUIRY_INTERESTS,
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
  private readonly inquiries = inject(InquiryService);
  private readonly locale = inject(LocaleService);
  private readonly destroyRef = inject(DestroyRef);

  readonly apartment = input<Apartment>();

  protected readonly interests = INQUIRY_INTERESTS;
  protected readonly interestLabels = INTEREST_LABELS;
  protected readonly today = todayIso();
  protected readonly sending = signal(false);
  protected readonly submitted = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    interest: ['info' as InquiryInterest],
    preferredDate: ['', [notInPast]],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(200)]],
    phone: ['', [Validators.maxLength(40)]],
    country: ['', [Validators.maxLength(60)]],
    message: ['', [Validators.maxLength(2000)]],
    website: [''],
  });

  protected readonly whatsappUrl = computed(() => {
    const apartment = this.apartment();
    return whatsappLink(apartment ? `${apartment.title} (${apartment.slug})` : undefined);
  });

  ngOnInit(): void {
    if (!this.apartment()) {
      this.form.controls.message.addValidators([Validators.required, Validators.minLength(10)]);
      this.form.controls.message.updateValueAndValidity();
    }
  }

  protected showError(control: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[control];
    return ctrl.invalid && (ctrl.touched || this.submitted());
  }

  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.sending()) {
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
      locale: this.locale.current,
      website: value.website || undefined,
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
        },
        // The shared request dialog already shows the error.
        error: () => undefined,
      });
  }
}

function notInPast(control: AbstractControl<string>): ValidationErrors | null {
  return control.value && control.value < todayIso() ? { dateInPast: true } : null;
}
