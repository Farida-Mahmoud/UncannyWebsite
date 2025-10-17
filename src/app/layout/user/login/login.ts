import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth/auth';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class Login {
  constructor(private router: Router, private auth: AuthService) {}

  onSubmit(form: NgForm) {
    if (!form.valid) return;
    const { email, password } = form.value || {};
    this.auth.login(email, password).subscribe(ok => {
      if (!ok) return;
      const role = this.auth.getRole();
      if (role === 'admin') this.router.navigate(['/admin/dashboard-home']);
      else this.router.navigate(['/user/home']);
    });
  }

  continueAsGuest() {
    this.auth.setGuest(true);
    this.router.navigate(['/user/home']);
  }
}
