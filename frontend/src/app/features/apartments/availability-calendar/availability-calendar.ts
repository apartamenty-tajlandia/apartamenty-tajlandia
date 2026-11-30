import { formatDate } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { DateRange } from '../../../core/models/apartment.model';
import {
  addDays,
  isNightBooked,
  isRangeAvailable,
  parseIsoDate,
  toIsoDate,
  todayIso,
} from '../../../core/utils/date.utils';

interface CalendarDay {
  iso: string;
  day: number;
  past: boolean;
  booked: boolean;
}

interface CalendarMonth {
  key: string;
  title: string;
  leadingBlanks: number[];
  days: CalendarDay[];
}

const MONTHS_VISIBLE = 2;
const MONTHS_AHEAD_LIMIT = 18;

@Component({
  selector: 'app-availability-calendar',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './availability-calendar.html',
})
export class AvailabilityCalendarComponent {
  private readonly localeId = inject(LOCALE_ID);

  readonly booked = input<DateRange[]>([]);
  readonly checkIn = model('');
  readonly checkOut = model('');

  private readonly today = todayIso();
  private readonly firstMonth = parseIsoDate(`${this.today.slice(0, 7)}-01`);
  protected readonly offset = signal(0);
  protected readonly canGoBack = computed(() => this.offset() > 0);
  protected readonly canGoForward = computed(
    () => this.offset() < MONTHS_AHEAD_LIMIT - MONTHS_VISIBLE,
  );

  protected readonly weekdays = Array.from({ length: 7 }, (_, index) =>
    // 2024-01-01 was a Monday; weeks start on Monday in PL and in our EN build.
    formatDate(new Date(2024, 0, 1 + index), 'EEEEEE', this.localeId),
  );

  protected readonly months = computed<CalendarMonth[]>(() =>
    Array.from({ length: MONTHS_VISIBLE }, (_, index) => this.buildMonth(this.offset() + index)),
  );

  protected move(step: number): void {
    this.offset.update((offset) =>
      Math.min(MONTHS_AHEAD_LIMIT - MONTHS_VISIBLE, Math.max(0, offset + step)),
    );
  }

  protected select(day: CalendarDay): void {
    if (day.past) {
      return;
    }
    const checkIn = this.checkIn();
    const choosingCheckOut = checkIn && !this.checkOut() && day.iso > checkIn;
    if (choosingCheckOut && isRangeAvailable({ from: checkIn, to: day.iso }, this.booked())) {
      this.checkOut.set(day.iso);
      return;
    }
    if (!day.booked) {
      this.checkIn.set(day.iso);
      this.checkOut.set('');
    }
  }

  protected isEdge(iso: string): boolean {
    return iso === this.checkIn() || iso === this.checkOut();
  }

  protected isInside(iso: string): boolean {
    const checkIn = this.checkIn();
    const checkOut = this.checkOut();
    return Boolean(checkIn && checkOut && iso > checkIn && iso < checkOut);
  }

  /** A booked night can still be picked as check-out when the stay ends that morning. */
  protected isSelectable(day: CalendarDay): boolean {
    if (day.past) return false;
    if (!day.booked) return true;
    const checkIn = this.checkIn();
    return Boolean(
      checkIn &&
      !this.checkOut() &&
      day.iso > checkIn &&
      isRangeAvailable({ from: checkIn, to: day.iso }, this.booked()),
    );
  }

  private buildMonth(offset: number): CalendarMonth {
    const first = new Date(this.firstMonth.getFullYear(), this.firstMonth.getMonth() + offset, 1);
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const firstIso = toIsoDate(first);
    const booked = this.booked();
    return {
      key: firstIso,
      title: formatDate(first, 'LLLL y', this.localeId),
      leadingBlanks: Array.from({ length: (first.getDay() + 6) % 7 }, (_, index) => index),
      days: Array.from({ length: daysInMonth }, (_, index) => {
        const iso = addDays(firstIso, index);
        return { iso, day: index + 1, past: iso < this.today, booked: isNightBooked(iso, booked) };
      }),
    };
  }
}
