import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth/auth';

@Component({
  selector: 'app-profile',
  standalone:true,
  imports: [CommonModule, RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class Profile {
  name = '';
  email = '';
  phone = '';

  constructor(private router: Router, private auth: AuthService) {
    this.loadUser();
  }

  private loadUser() {
    const u = this.auth.getUser();
    if (u) {
      this.name = (u.name || u.fullName || u.username || '').toString();
      this.email = (u.email || '').toString();
      this.phone = (u.phone || '').toString();
    }
  }

  signOut() {
    this.auth.signOut();
    this.router.navigate(['/user/home']);
  }
}
