import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet, RouterLink, NavigationEnd } from '@angular/router';
import { Header } from '../header/header';
import { Footer } from '../footer/footer';

@Component({
  selector: 'app-user-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, Header, Footer],
  templateUrl: './user-shell.html'
})
export class UserShell {
  hideChrome = false;

  constructor(private router: Router) {
    this.updateHide();
    this.router.events.subscribe(ev => {
      if (ev instanceof NavigationEnd) this.updateHide();
    });
  }

  private updateHide() {
    const url = this.router.url || '';
    // Hide header/footer on login and signup pages
    this.hideChrome = /\/user\/(login|signup)\b/.test(url);
  }
}
