import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { SITE_CONFIG, whatsappLink } from '../../../core/config/site.config';
import { ApartmentRepository } from '../../../core/data/apartment-repository';

@Component({
  selector: 'app-footer',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './footer.html',
})
export class FooterComponent {
  protected readonly site = SITE_CONFIG;
  protected readonly whatsappUrl = whatsappLink();
  protected readonly year = new Date().getFullYear();
  protected readonly cities = toSignal(inject(ApartmentRepository).getCitySummaries(), {
    initialValue: [],
  });
}
