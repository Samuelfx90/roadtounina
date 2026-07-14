import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Auth } from '../../services/auth'; 
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.html'
})
export class Register {
  registerForm: FormGroup;
  submitted = false;
  isLoading = false;
  errorMessage: string | null = null;

  private fb = inject(FormBuilder);
  private authService = inject(Auth);
  private router = inject(Router);
  private toastr = inject(ToastrService);
  private cdr = inject(ChangeDetectorRef);

  constructor() {
    this.registerForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required, Validators.minLength(6)]]
    }, { validators: this.passwordMatchValidator });
  }

  get f() { return this.registerForm.controls; }

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;
    if (password !== confirmPassword) {
      control.get('confirmPassword')?.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    return null;
  }

  onSubmit(): void {
    this.submitted = true;
    this.errorMessage = null;

    Object.keys(this.registerForm.controls).forEach(key => {
      const control = this.registerForm.get(key);
      if (control && typeof control.value === 'string') {
        control.setValue(control.value.trim(), { emitEvent: false });
      }
    });
    
    if (this.registerForm.invalid) {
      if (this.f['username'].errors) {
        if (this.f['username'].errors['required']) {
          this.errorMessage = 'USERNAME OBBLIGATORIO';
        } else if (this.f['username'].errors['minlength']) {
          this.errorMessage = `USERNAME TROPPO CORTO (MINIMO ${this.f['username'].errors['minlength'].requiredLength} CARATTERI)`;
        }
      } else if (this.f['password'].errors) {
        if (this.f['password'].errors['required']) {
          this.errorMessage = 'PASSWORD OBBLIGATORIA';
        } else if (this.f['password'].errors['minlength']) {
          this.errorMessage = `PASSWORD TROPPO CORTA (MINIMO ${this.f['password'].errors['minlength'].requiredLength} CARATTERI)`;
        }
      } else if (this.f['confirmPassword'].errors) {
        if (this.f['confirmPassword'].errors['required']) {
          this.errorMessage = 'CONFERMA PASSWORD OBBLIGATORIA';
        } else if (this.f['confirmPassword'].errors['minlength']) {
          this.errorMessage = `CONFERMA PASSWORD TROPPO CORTA (MINIMO ${this.f['confirmPassword'].errors['minlength'].requiredLength} CARATTERI)`;
        } else if (this.f['confirmPassword'].errors['passwordMismatch']) {
          this.errorMessage = 'LE PASSWORD NON COINCIDONO';
        }
      }
      this.cdr.detectChanges();
      return;
    }

    this.isLoading = true;
    const { username, password } = this.registerForm.value;

    this.authService.register({ username, password }).subscribe({
      next: () => {
        this.toastr.success('Registrazione completata!', 'Benvenuto! Ora puoi effettuare il login.');
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err.error?.message || 'Errore durante la registrazione. Riprova.';
        this.cdr.detectChanges();
      }
    });
  }
}