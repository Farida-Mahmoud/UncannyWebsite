import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, Router } from '@angular/router';
import { AuthService } from '../services/auth/auth';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(
    _route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean | UrlTree {
    try {
      if (this.auth.isAuthenticated() || this.auth.isGuest()) {
        return true;
      }
    } catch {}
    return this.router.createUrlTree(['/user/login'], {
      queryParams: { returnUrl: state.url }
    });
  }
}
