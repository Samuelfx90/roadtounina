import { Component, inject,ChangeDetectorRef } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { Router,RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  private toastr= inject(ToastrService);
  private authService = inject(Auth);
  private router = inject(Router);
  private cdr= inject(ChangeDetectorRef);
  submitted = false;
  errorMessage = ''
  form = new FormGroup({
    username: new FormControl('', [Validators.required, Validators.minLength(3)]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)]),
    confirmPassword: new FormControl('', [Validators.required, Validators.minLength(6)]),
  });

  onSubmit() {
    this.submitted = true;
    this.errorMessage = '';
    if (this.form.valid) {
      const {username, password, confirmPassword} = this.form.value;
      if (password !== confirmPassword) {
        this.errorMessage = 'Le password non corrispondono.';
        return;
      }
      this.authService.register({username: username!, password: password!}).subscribe({
        next: () => {
          this.toastr.success('Registrazione avvenuta con successo!', 'Verrai reindirizzata/o al login ');
          this.router.navigate(['/login']);
        },
        error: (err) => {
          console.error('Registration error:', err);
          this.errorMessage = err.error?.message || 'Errore durante la registrazione. Per favore riprova.';
          this.toastr.error('Campi non validi!', 'Riprova.');
          this.cdr.detectChanges();
        }
      });
    }
  }
}