import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SITE_CONFIG, whatsappLink } from '../../../core/config/site.config';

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
}
