import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AdminAuthService } from '../../core/services/admin-auth.service';

export const adminGuard: CanActivateFn = (_route, state) =>
  inject(AdminAuthService).token()
    ? true
    : inject(Router).createUrlTree(['/admin/logowanie'], { queryParams: { powrot: state.url } });
