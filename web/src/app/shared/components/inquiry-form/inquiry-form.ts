import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { whatsappLink } from '../../../core/config/site.config';
import { Apartment } from '../../../core/models/apartment.model';
import { InquiryRequest } from '../../../core/models/inquiry.model';
import { InquiryService } from '../../../core/services/inquiry.service';
import { LocaleService } from '../../../core/services/locale.service';
import { isRangeAvailable, nightsBetween, todayIso } from '../../../core/utils/date.utils';
import { RequestState } from '../status-dialog/status-dialog';

/**
 * One form for both flows: with `apartment` set it is a booking inquiry
 * (dates, guests, price summary); without it a general contact message.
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
  readonly checkIn = model('');
  readonly checkOut = model('');
  readonly guests = model(2);

  protected readonly today = todayIso();
  protected readonly requestState = signal<RequestState>('idle');
  protected readonly errorDetail = signal('');
  protected readonly submitted = signal(false);

  protected readonly form = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(200)]],
      phone: ['', [Validators.maxLength(40)]],
      message: ['', [Validators.maxLength(2000)]],
      checkIn: [''],
      checkOut: [''],
      guests: [2],
      website: [''],
    },
    { validators: [this.stayValidator()] },
  );

  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  protected readonly nights = computed(() => {
    const { checkIn, checkOut } = this.formValue();
    return checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  });

  protected readonly total = computed(() => {
    const apartment = this.apartment();
    if (!apartment || !this.nights()) {
      return null;
    }
    const stay = apartment.pricePerNight * this.nights();
    return { stay, cleaning: apartment.cleaningFee, total: stay + apartment.cleaningFee };
  });

  protected readonly guestOptions = computed(() =>
    Array.from({ length: this.apartment()?.maxGuests ?? 1 }, (_, index) => index + 1),
  );

  protected readonly whatsappUrl = computed(() => {
    const apartment = this.apartment();
    return whatsappLink(
      apartment ? `${apartment.title}: ${this.checkIn()} – ${this.checkOut()}` : undefined,
    );
  });

  constructor() {
    effect(() => {
      this.form.patchValue(
        { checkIn: this.checkIn(), checkOut: this.checkOut(), guests: this.guests() },
        { emitEvent: true },
      );
    });
  }

  ngOnInit(): void {
    if (!this.apartment()) {
      this.form.controls.message.addValidators([Validators.required, Validators.minLength(10)]);
      this.form.controls.message.updateValueAndValidity();
    }
    this.form.updateValueAndValidity();
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      if (value.checkIn !== undefined && value.checkIn !== this.checkIn())
        this.checkIn.set(value.checkIn);
      if (value.checkOut !== undefined && value.checkOut !== this.checkOut())
        this.checkOut.set(value.checkOut);
      if (value.guests !== undefined && Number(value.guests) !== this.guests())
        this.guests.set(Number(value.guests));
    });
  }

  protected showError(control: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[control];
    return ctrl.invalid && (ctrl.touched || this.submitted());
  }

  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.requestState() === 'loading') {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const apartment = this.apartment();
    const request: InquiryRequest = {
      type: apartment ? 'booking' : 'contact',
      name: value.name,
      email: value.email,
      phone: value.phone || undefined,
      message: value.message || undefined,
      locale: this.locale.current,
      website: value.website || undefined,
      ...(apartment && {
        apartmentSlug: apartment.slug,
        checkIn: value.checkIn,
        checkOut: value.checkOut,
        guests: Number(value.guests),
      }),
    };

    this.errorDetail.set('');
    this.requestState.set('loading');
    this.inquiries
      .send(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.requestState.set('success');
          this.submitted.set(false);
          this.form.reset({
            checkIn: value.checkIn,
            checkOut: value.checkOut,
            guests: value.guests,
          });
        },
        error: (error: unknown) => {
          this.errorDetail.set(describeError(error));
          this.requestState.set('error');
        },
      });
  }

  protected closeDialog(): void {
    this.requestState.set('idle');
  }

  private stayValidator(): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
      const apartment = this.apartment?.();
      if (!apartment) {
        return null;
      }
      const { checkIn, checkOut, guests } = group.value as {
        checkIn: string;
        checkOut: string;
        guests: number;
      };
      if (!checkIn || !checkOut) return { datesRequired: true };
      if (checkIn < todayIso()) return { dateInPast: true };
      if (checkOut <= checkIn) return { checkoutBeforeCheckin: true };
      if (!isRangeAvailable({ from: checkIn, to: checkOut }, apartment.booked))
        return { unavailable: true };
      if (Number(guests) > apartment.maxGuests) return { tooManyGuests: true };
      return null;
    };
  }
}

function describeError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    switch (error.status) {
      case 0:
        return $localize`:@@inquiry.error.network:Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.`;
      case 400:
        return $localize`:@@inquiry.error.validation:Sprawdź poprawność danych w formularzu.`;
      case 409:
        return $localize`:@@inquiry.error.duplicate:To zapytanie zostało już wysłane. Odpowiemy wkrótce.`;
      case 429:
        return $localize`:@@inquiry.error.rateLimit:Wysłano zbyt wiele zapytań. Spróbuj ponownie za kilka minut.`;
    }
  }
  if (error instanceof Error && error.name === 'TimeoutError') {
    return $localize`:@@inquiry.error.timeout:Serwer nie odpowiada. Spróbuj ponownie za chwilę.`;
  }
  return '';
}
