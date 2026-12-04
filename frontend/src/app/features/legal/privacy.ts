import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SITE_CONFIG } from '../../core/config/site.config';

@Component({
  selector: 'app-privacy',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './privacy.html',
})
export class PrivacyComponent {
  protected readonly site = SITE_CONFIG;
}
