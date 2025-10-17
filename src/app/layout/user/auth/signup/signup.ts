import { Component, AfterViewInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth/auth';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './signup.html',
  styleUrl: './signup.css'
})
export class SignupComponent implements AfterViewInit {
  name = '';
  email = '';
  password = '';
  phoneNumber = '';
  error = '';

  @ViewChild('f') formRef!: NgForm;

  constructor(private auth: AuthService, private router: Router) {}

  ngAfterViewInit(): void {

    setTimeout(() => {
      const f = this.formRef;
      if (!f) return;
      try {
        f.form.markAsDirty();
        Object.values(f.controls || {}).forEach(c => { c.markAsDirty(); c.markAsTouched(); });
      } catch {}
    });
  }

  submit() {
    this.error = '';
    if (!this.name || !this.email || !this.password || !this.phoneNumber) { this.error = 'All fields are required.'; return; }
    this.auth.signup(this.name, this.email, this.password, this.phoneNumber).subscribe({
      next: (ok) => {
        if (ok) this.router.navigate(['/user/checkout']);
        else this.error = 'Signup failed';
      },
      error: (e) => { this.error = e?.error?.message || 'Signup failed'; }
    });
  }
}
