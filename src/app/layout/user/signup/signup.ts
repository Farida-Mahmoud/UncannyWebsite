import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth/auth';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './signup.html',
  styleUrls: ['./signup.css']
})
export class Signup {
  constructor(private router: Router, private auth: AuthService) {}

  onSubmit(form: NgForm) {
    if (!form.valid) return;
    const { name, email, password, phone } = form.value || {};
    this.auth.signup(name, email, password, phone).subscribe(ok => {
      if (!ok) return;
      this.router.navigate(['/user/home']);
    });
  }

  continueAsGuest() {
    this.auth.setGuest(true);
    this.router.navigate(['/user/home']);
  }
}
