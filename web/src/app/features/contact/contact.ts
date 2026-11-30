import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SITE_CONFIG, whatsappLink } from '../../core/config/site.config';

@Component({
  selector: 'app-contact',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contact.html',
})
export class ContactComponent {
  protected readonly site = SITE_CONFIG;
  protected readonly whatsappUrl = whatsappLink();
}
