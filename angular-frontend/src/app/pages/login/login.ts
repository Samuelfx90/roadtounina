import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Auth } from '../../services/auth'; 
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html'
})
export class Login {
  loginForm: FormGroup;
  submitted = signal(false);
  isLoading = signal(false);
  errorMessage: string | null = null;

  private fb = inject(FormBuilder);
  private authService = inject(Auth);
  private router = inject(Router);
  private toastr= inject(ToastrService);
  constructor() {
    this.loginForm = this.fb.group({
      username: ['', Validators.required],
      password: ['', Validators.required]
    });
  }

  get f() { return this.loginForm.controls; }

  onSubmit(): void {
    this.submitted.set(true);
    this.errorMessage = null;

    if (this.loginForm.invalid) return;

    this.isLoading.set(true);
    const { username, password } = this.loginForm.value;

    this.authService.login({username, password}).subscribe({
      next: (response) => {
        this.toastr.success('Login avvenuto con successo!',`Ciao ${response.username}!`)
        this.router.navigate(['/dashboard']); 
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage = err.error?.message || 'Errore di connessione al server';
        }
    });
  }
}