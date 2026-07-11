import { Component,inject,ChangeDetectorRef} from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink], 
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class Login {
  private toastr= inject(ToastrService);
  private authService = inject(Auth);
  private router = inject(Router);
  private cdr= inject(ChangeDetectorRef);
  submitted = false;
  errorMessage = '';
  form = new FormGroup({
    username: new FormControl('', [Validators.required, Validators.minLength(4)]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)])
  });

  onSubmit() {
    this.submitted = true;
    this.errorMessage = '';
    if (this.form.valid) {
      const credentials = {
        username: this.form.value.username!,
        password: this.form.value.password!
      };
      this.authService.login(credentials).subscribe({
        next: (response) => {
          this.toastr.success('Login avvenuto con successo!', `Ciao ${response.username}!`);
          this.router.navigate(['/dashboard']);
        },
        error: (err) => {
          console.error('Errore durante il login:', err);
          this.errorMessage = err.error?.message || 'Si è verificato un errore durante il login.';
          this.toastr.error('Credenziali errate!', 'Ricontrolla e riprova.');
          this.cdr.detectChanges();
        }
      });
    } 
  }
}