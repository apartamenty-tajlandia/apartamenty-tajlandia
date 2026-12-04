import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SITE_CONFIG } from '../../core/config/site.config';

@Component({
  selector: 'app-terms',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './terms.html',
})
export class TermsComponent {
  protected readonly site = SITE_CONFIG;
}
