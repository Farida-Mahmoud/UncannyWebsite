import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent {
  email = '';
  password = '';
  error = '';

  constructor(private auth: AuthService, private router: Router, private route: ActivatedRoute) {}

  submit() {
    this.error = '';
    if (!this.email || !this.password) { this.error = 'Email and password are required.'; return; }
    this.auth.login(this.email, this.password).subscribe(ok => {
      if (!ok) { this.error = 'Wrong email or password.'; return; }
      const qp = this.route.snapshot.queryParamMap;
      const returnUrl = qp.get('returnUrl');
      if (returnUrl && returnUrl.startsWith('/')) { this.router.navigateByUrl(returnUrl); return; }
      const role = this.auth.getRole();
      if (role === 'admin') this.router.navigate(['/admin/dashboard-home']);
      else this.router.navigate(['/user/home']);
    });
  }
}
